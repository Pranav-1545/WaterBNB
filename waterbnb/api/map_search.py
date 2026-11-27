import math
import frappe
from frappe import _
from frappe.utils import cint


PUBLIC_FILTERS = """
    pl.status = 'Published'
    AND pl.is_published = 1
    AND pl.approve = 'Approved'
    AND pl.latitude IS NOT NULL
    AND pl.longitude IS NOT NULL
    AND pl.latitude BETWEEN -90 AND 90
    AND pl.longitude BETWEEN -180 AND 180
"""


def _number(value, label, minimum, maximum):
    try:
        result = float(value)
    except (TypeError, ValueError):
        frappe.throw(_("{0} must be numeric.").format(label))

    if not math.isfinite(result) or not minimum <= result <= maximum:
        frappe.throw(_("{0} is outside the permitted range.").format(label))

    return result


def _booking_join():
    """
    Popularity is derived from real bookings.

    Approved bookings count as confirmed demand.
    Completed bookings count as historical demand.
    Recent bookings contribute more to the weighted score.
    """
    return """
        LEFT JOIN (
            SELECT
                b.property,
                COUNT(*) AS booking_count,
                SUM(
                    CASE
                        WHEN b.check_in >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
                            THEN 1.0
                        WHEN b.check_in >= DATE_SUB(CURDATE(), INTERVAL 365 DAY)
                            THEN 0.5
                        ELSE 0.2
                    END
                ) AS popularity_score
            FROM `tabBooking` b
            WHERE b.status IN ('Approved', 'Completed')
              AND b.property IS NOT NULL
            GROUP BY b.property
        ) booking_stats ON booking_stats.property = pl.name
    """


@frappe.whitelist(allow_guest=True)
def get_map_data(
    north,
    south,
    east,
    west,
    zoom=5,
    property_type=None,
    booking_arrangement=None,
    minimum_price=None,
    maximum_price=None,
    minimum_guests=None,
    amenities=None,
    search_text=None,
    destination=None,
    locality=None,
    state=None,
):
    """
    Independent geographic data source for the WaterBNB map.

    Low zoom:
        Returns aggregated geographic clusters.

    High zoom:
        Returns individual published properties.

    Does not use property-card pagination.
    """

    north = _number(north, "North", -90, 90)
    south = _number(south, "South", -90, 90)
    east = _number(east, "East", -180, 180)
    west = _number(west, "West", -180, 180)

    if south >= north:
        frappe.throw(_("South must be smaller than North."))

    zoom = cint(zoom)
    if zoom < 0 or zoom > 19:
        frappe.throw(_("Zoom must be between 0 and 19."))

    conditions = [PUBLIC_FILTERS]
    values = {
        "north": north,
        "south": south,
        "east": east,
        "west": west,
    }

    conditions.append("pl.latitude BETWEEN %(south)s AND %(north)s")

    if west <= east:
        conditions.append("pl.longitude BETWEEN %(west)s AND %(east)s")
    else:
        conditions.append(
            "(pl.longitude >= %(west)s OR pl.longitude <= %(east)s)"
        )

    if property_type:
        conditions.append("pl.property_type = %(property_type)s")
        values["property_type"] = property_type

    if booking_arrangement:
        conditions.append(
            "pl.booking_arrangement = %(booking_arrangement)s"
        )
        values["booking_arrangement"] = booking_arrangement

    if minimum_price not in (None, ""):
        minimum_price = _number(
            minimum_price, "Minimum price", 0, 100000000
        )
        conditions.append("pl.price_per_night >= %(minimum_price)s")
        values["minimum_price"] = minimum_price

    if maximum_price not in (None, ""):
        maximum_price = _number(
            maximum_price, "Maximum price", 0, 100000000
        )
        conditions.append("pl.price_per_night <= %(maximum_price)s")
        values["maximum_price"] = maximum_price

    if (
        minimum_price is not None
        and maximum_price is not None
        and minimum_price > maximum_price
    ):
        frappe.throw(_("Minimum price cannot exceed maximum price."))

    # Guest capacity
    if minimum_guests not in (None, ""):
        minimum_guests = cint(minimum_guests)
        if minimum_guests < 1:
            frappe.throw(_("Minimum guests must be at least 1."))
        conditions.append("pl.maximum_capacity >= %(minimum_guests)s")
        values["minimum_guests"] = minimum_guests

    # Text search
    if search_text:
        search_text = str(search_text).strip()
        if len(search_text) > 100:
            frappe.throw(_("Search text cannot exceed 100 characters."))
        conditions.append("""
            (
                pl.listing_title LIKE %(search_text)s
                OR pl.city LIKE %(search_text)s
                OR pl.address LIKE %(search_text)s
            )
        """)
        values["search_text"] = f"%{search_text}%"

    # Structured state filter.
    if state:
        state = str(state).strip()

        if len(state) > 140:
            frappe.throw(_("State identifier is too long."))

        state_id = frappe.db.get_value(
            "State",
            {"name": state, "is_active": 1},
            "name",
        )

        if not state_id:
            frappe.throw(_("State not found or inactive."))

        state_city_ids = frappe.get_all(
            "City",
            filters={"state": state_id, "is_active": 1},
            pluck="name",
        )

        state_conditions = ["pl.state = %(state)s"]
        values["state"] = state_id

        if state_city_ids:
            placeholders = []
            for index, city_id in enumerate(state_city_ids):
                key = f"state_city_{index}"
                placeholders.append(f"%({key})s")
                values[key] = city_id

            state_conditions.append(
                f"pl.city IN ({', '.join(placeholders)})"
            )

        conditions.append("(" + " OR ".join(state_conditions) + ")")

    # Exact locality filter, matching property_search.py.
    if locality:
        locality = str(locality).strip()

        if len(locality) > 140:
            frappe.throw(_("Locality identifier is too long."))

        locality_id = frappe.db.get_value(
            "Locality",
            {"name": locality, "is_active": 1},
            "name",
        )

        if not locality_id:
            frappe.throw(_("Locality not found or inactive."))

        conditions.append("pl.locality = %(locality)s")
        values["locality"] = locality_id

    # Structured destination filter, including legacy city text.
    if destination:
        destination = str(destination).strip()
        if len(destination) > 140:
            frappe.throw(_("Destination identifier is too long."))

        destination_doc = frappe.db.get_value(
            "Destination",
            {"name": destination, "is_active": 1},
            ["name", "destination_name"],
            as_dict=True,
        )

        if not destination_doc:
            frappe.throw(_("Destination not found or inactive."))

        city_ids = frappe.get_all(
            "Destination City",
            filters={
                "parent": destination_doc.name,
                "parenttype": "Destination",
                "parentfield": "cities",
            },
            pluck="city",
        )

        destination_conditions = []

        if city_ids:
            placeholders = []
            for index, city_id in enumerate(city_ids):
                key = f"destination_city_{index}"
                placeholders.append(f"%({key})s")
                values[key] = city_id

            destination_conditions.append(
                f"pl.city IN ({', '.join(placeholders)})"
            )

        values["destination_name"] = (
            destination_doc.destination_name.strip().lower()
        )
        destination_conditions.extend([
            "LOWER(TRIM(COALESCE(pl.city, ''))) = %(destination_name)s",
            "LOWER(TRIM(COALESCE(pl.custom_city, ''))) = %(destination_name)s",
        ])

        conditions.append("(" + " OR ".join(destination_conditions) + ")")

    # All selected amenities must match.
    if amenities:
        selected_amenities = frappe.parse_json(amenities)
        if not isinstance(selected_amenities, list):
            frappe.throw(_("Amenities must be a list."))

        selected_amenities = [
            str(item).strip()
            for item in selected_amenities
            if str(item).strip()
        ]

        if selected_amenities:
            placeholders = []
            for index, amenity in enumerate(selected_amenities):
                key = f"amenity_{index}"
                placeholders.append(f"%({key})s")
                values[key] = amenity

            conditions.append(f"""
                (
                    SELECT COUNT(DISTINCT pla.amenity)
                    FROM `tabProperty Listing Amenity` pla
                    WHERE pla.parent = pl.name
                      AND pla.parenttype = 'Property Listing'
                      AND pla.parentfield = 'select_amenities'
                      AND pla.amenity IN ({', '.join(placeholders)})
                ) = %(amenity_count)s
            """)
            values["amenity_count"] = len(selected_amenities)

    where_clause = " AND ".join(conditions)
    booking_join = _booking_join()

    # At low zoom, aggregate properties into larger geographic cells.
    # Cell sizes shrink as the user zooms in.
    cell_sizes = {
        0: 8.0,
        1: 8.0,
        2: 4.0,
        3: 2.0,
        4: 1.0,
        5: 0.75,
        6: 0.5,
        7: 0.25,
        8: 0.15,
        9: 0.08,
        10: 0.04,
    }

    if zoom <= 10:
        cell_size = cell_sizes[zoom]

        query = f"""
            SELECT
                FLOOR(pl.latitude / %(cell_size)s) AS cell_lat,
                FLOOR(pl.longitude / %(cell_size)s) AS cell_lon,
                AVG(pl.latitude) AS latitude,
                AVG(pl.longitude) AS longitude,
                COUNT(*) AS property_count,
                COALESCE(SUM(booking_stats.booking_count), 0)
                    AS booking_count,
                COALESCE(SUM(booking_stats.popularity_score), 0)
                    AS popularity_score,
                AVG(pl.price_per_night) AS average_price,
                MIN(pl.price_per_night) AS minimum_price,
                MAX(pl.price_per_night) AS maximum_price
            FROM `tabProperty Listing` pl
            {booking_join}
            WHERE {where_clause}
            GROUP BY cell_lat, cell_lon
            ORDER BY
                popularity_score DESC,
                property_count DESC
            LIMIT 1500
        """

        values["cell_size"] = cell_size

        clusters = frappe.db.sql(
            query,
            values,
            as_dict=True,
        )

        for cluster in clusters:
            cluster["type"] = "cluster"
            cluster["property_count"] = int(
                cluster["property_count"] or 0
            )
            cluster["booking_count"] = int(
                cluster["booking_count"] or 0
            )
            cluster["popularity_score"] = float(
                cluster["popularity_score"] or 0
            )

        return {
            "mode": "clusters",
            "zoom": zoom,
            "cell_size": cell_size,
            "count": len(clusters),
            "clusters": clusters,
        }

    # High zoom: individual properties with booking popularity.
    query = f"""
        SELECT
            pl.name,
            pl.route,
            pl.listing_title,
            pl.property_type,
            pl.booking_arrangement,
            pl.address,
            pl.city,
            pl.latitude,
            pl.longitude,
            pl.price_per_night,
            pl.cover_image,
            pl.maximum_capacity,
            pl.description,
            COALESCE(booking_stats.booking_count, 0)
                AS booking_count,
            COALESCE(booking_stats.popularity_score, 0)
                AS popularity_score
        FROM `tabProperty Listing` pl
        {booking_join}
        WHERE {where_clause}
        ORDER BY
            popularity_score DESC,
            pl.creation DESC
        LIMIT 3000
    """

    properties = frappe.db.sql(
        query,
        values,
        as_dict=True,
    )

    for property in properties:
        property["type"] = "property"
        property["booking_count"] = int(
            property["booking_count"] or 0
        )
        property["popularity_score"] = float(
            property["popularity_score"] or 0
        )

    return {
        "mode": "properties",
        "zoom": zoom,
        "count": len(properties),
        "properties": properties,
    }
