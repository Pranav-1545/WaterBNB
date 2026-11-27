
import math
import frappe
from frappe import _
from frappe.utils import cint, flt

from waterbnb.services.geographic_search import (
    get_bounding_box,
    validate_coordinates,
    validate_radius,
)


PUBLIC_FILTERS = """
    pl.status = 'Published'
    AND pl.is_published = 1
    AND pl.approve = 'Approved'
    AND pl.latitude IS NOT NULL
    AND pl.longitude IS NOT NULL
"""


def _validate_number(value, field_name, minimum=None, maximum=None):
    try:
        number = float(value)
    except (TypeError, ValueError):
        frappe.throw(_("{0} must be numeric.").format(field_name))

    if not math.isfinite(number):
        frappe.throw(_("{0} must be a finite number.").format(field_name))

    if minimum is not None and number < minimum:
        frappe.throw(_("{0} must be at least {1}.").format(field_name, minimum))

    if maximum is not None and number > maximum:
        frappe.throw(_("{0} must not exceed {1}.").format(field_name, maximum))

    return number


def _parse_amenities(amenities):
    if not amenities:
        return []

    if isinstance(amenities, str):
        amenities = frappe.parse_json(amenities)

    if not isinstance(amenities, list):
        frappe.throw(_("Amenities must be supplied as a list."))

    cleaned = []

    for amenity in amenities:
        if not isinstance(amenity, str):
            frappe.throw(_("Each amenity must be a string."))

        amenity = amenity.strip()

        if amenity and amenity not in cleaned:
            cleaned.append(amenity)

    if len(cleaned) > 30:
        frappe.throw(_("You can filter by a maximum of 30 amenities."))

    return cleaned


def _build_distance_expression(latitude, longitude):
    """
    SQL Haversine expression.

    Coordinates are validated numeric values, formatted to a fixed
    decimal precision before being included in the SQL expression.
    """
    latitude = f"{latitude:.10f}"
    longitude = f"{longitude:.10f}"

    return f"""
        (
            6371.0088 * 2 * ASIN(
                SQRT(
                    LEAST(
                        1,
                        GREATEST(
                            0,
                            POWER(
                                SIN(RADIANS(pl.latitude - {latitude}) / 2),
                                2
                            )
                            +
                            COS(RADIANS({latitude}))
                            * COS(RADIANS(pl.latitude))
                            * POWER(
                                SIN(RADIANS(pl.longitude - {longitude}) / 2),
                                2
                            )
                        )
                    )
                )
            )
        )
    """


@frappe.whitelist(allow_guest=True)
def search_properties(
    north=None,
    south=None,
    east=None,
    west=None,
    center_lat=None,
    center_lon=None,
    radius_km=None,
    property_type=None,
    booking_arrangement=None,
    minimum_guests=None,
    minimum_price=None,
    maximum_price=None,
    amenities=None,
    search_text=None,
    destination=None,
    locality=None,
    state=None,
    page=1,
    page_size=20,
):
    """
    Search publicly available WaterBNB properties.

    Supports:
    - Geographic bounding boxes
    - Radius-based search
    - Property type
    - Booking arrangement
    - Guest capacity
    - Price range
    - Amenities
    - Text search
    - Pagination
    """

    conditions = [PUBLIC_FILTERS]
    values = {}

    # ---------------------------------------------------------
    # Geographic bounding-box search
    # ---------------------------------------------------------

    bounds_provided = any(
        value is not None
        for value in (north, south, east, west)
    )

    if bounds_provided:
        if any(value is None for value in (north, south, east, west)):
            frappe.throw(
                _("All four geographic bounds are required.")
            )

        north = _validate_number(north, "North", -90, 90)
        south = _validate_number(south, "South", -90, 90)
        east = _validate_number(east, "East", -180, 180)
        west = _validate_number(west, "West", -180, 180)

        if south >= north:
            frappe.throw(_("South must be smaller than North."))

        conditions.append("pl.latitude BETWEEN %(south)s AND %(north)s")
        values["south"] = south
        values["north"] = north

        # Support bounding boxes crossing the international date line.
        if west <= east:
            conditions.append(
                "pl.longitude BETWEEN %(west)s AND %(east)s"
            )
        else:
            conditions.append(
                "(pl.longitude >= %(west)s OR pl.longitude <= %(east)s)"
            )

        values["west"] = west
        values["east"] = east

    # ---------------------------------------------------------
    # Radius search
    # ---------------------------------------------------------

    distance_expression = None

    if radius_km is not None:
        if center_lat is None or center_lon is None:
            frappe.throw(
                _("Center latitude and longitude are required for radius search.")
            )

        try:
            center_lat, center_lon = validate_coordinates(
                center_lat,
                center_lon,
            )
            radius_km = validate_radius(radius_km)
        except ValueError as error:
            frappe.throw(str(error))

        bounding_box = get_bounding_box(
            center_lat,
            center_lon,
            radius_km,
        )

        conditions.append(
            "pl.latitude BETWEEN %(radius_south)s AND %(radius_north)s"
        )
        values["radius_south"] = bounding_box["south"]
        values["radius_north"] = bounding_box["north"]

        if bounding_box["west"] == -180:
            pass
        elif bounding_box["east"] == 180:
            conditions.append(
                "pl.longitude >= %(radius_west)s"
            )
            values["radius_west"] = bounding_box["west"]
        elif bounding_box["west"] <= bounding_box["east"]:
            conditions.append(
                "pl.longitude BETWEEN %(radius_west)s AND %(radius_east)s"
            )
            values["radius_west"] = bounding_box["west"]
            values["radius_east"] = bounding_box["east"]
        else:
            conditions.append(
                "(pl.longitude >= %(radius_west)s OR "
                "pl.longitude <= %(radius_east)s)"
            )
            values["radius_west"] = bounding_box["west"]
            values["radius_east"] = bounding_box["east"]

        distance_expression = _build_distance_expression(
            center_lat,
            center_lon,
        )

        conditions.append(
            f"{distance_expression} <= %(radius_km)s"
        )
        values["radius_km"] = radius_km

    elif center_lat is not None or center_lon is not None:
        frappe.throw(
            _("Provide radius_km when using center coordinates.")
        )

    # ---------------------------------------------------------
    # Property filters
    # ---------------------------------------------------------

    if property_type:
        conditions.append("pl.property_type = %(property_type)s")
        values["property_type"] = property_type.strip()

    if booking_arrangement:
        conditions.append(
            "pl.booking_arrangement = %(booking_arrangement)s"
        )
        values["booking_arrangement"] = booking_arrangement.strip()

    if minimum_guests is not None:
        minimum_guests = cint(minimum_guests)

        if minimum_guests < 1:
            frappe.throw(_("Minimum guests must be at least 1."))

        conditions.append(
            "pl.maximum_capacity >= %(minimum_guests)s"
        )
        values["minimum_guests"] = minimum_guests

    if minimum_price is not None:
        minimum_price = _validate_number(
            minimum_price,
            "Minimum price",
            0,
        )
        conditions.append(
            "pl.price_per_night >= %(minimum_price)s"
        )
        values["minimum_price"] = minimum_price

    if maximum_price is not None:
        maximum_price = _validate_number(
            maximum_price,
            "Maximum price",
            0,
        )
        conditions.append(
            "pl.price_per_night <= %(maximum_price)s"
        )
        values["maximum_price"] = maximum_price

    if (
        minimum_price is not None
        and maximum_price is not None
        and minimum_price > maximum_price
    ):
        frappe.throw(
            _("Minimum price cannot exceed maximum price.")
        )

    # ---------------------------------------------------------
    # ---------------------------------------------------------
    # Structured state filtering
    # ---------------------------------------------------------

    if state:
        state = str(state).strip()

        if len(state) > 140:
            frappe.throw(_("State identifier is too long."))

        state_id = frappe.db.get_value(
            "State",
            {
                "name": state,
                "is_active": 1,
            },
            "name",
        )

        if not state_id:
            frappe.throw(_("State not found or inactive."))

        conditions.append("pl.state = %(state)s")
        values["state"] = state_id

    # ---------------------------------------------------------
    # Structured destination filtering
    # ---------------------------------------------------------

    if destination:
        destination = str(destination).strip()

        if len(destination) > 140:
            frappe.throw(_("Destination identifier is too long."))

        destination_doc = frappe.db.get_value(
            "Destination",
            {
                "name": destination,
                "is_active": 1,
            },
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
            city_placeholders = []

            for index, city_id in enumerate(city_ids):
                key = f"destination_city_{index}"
                city_placeholders.append(f"%({key})s")
                values[key] = city_id

            destination_conditions.append(
                f"pl.city IN ({', '.join(city_placeholders)})"
            )

        values["destination_name"] = (
            destination_doc.destination_name.strip().lower()
        )

        # Compatibility with legacy plain-text listing locations.
        destination_conditions.extend([
            "LOWER(TRIM(COALESCE(pl.city, ''))) = %(destination_name)s",
            "LOWER(TRIM(COALESCE(pl.custom_city, ''))) = %(destination_name)s",
        ])

        conditions.append(
            "(" + " OR ".join(destination_conditions) + ")"
        )

    # ---------------------------------------------------------
    # Structured locality filtering
    # ---------------------------------------------------------

    if locality:
        locality = str(locality).strip()

        if len(locality) > 140:
            frappe.throw(_("Locality identifier is too long."))

        locality_id = frappe.db.get_value(
            "Locality",
            {
                "name": locality,
                "is_active": 1,
            },
            "name",
        )

        if not locality_id:
            frappe.throw(_("Locality not found or inactive."))

        conditions.append("pl.locality = %(locality)s")
        values["locality"] = locality_id

    # Text search
    # ---------------------------------------------------------

    if search_text:
        search_text = search_text.strip()

        if len(search_text) > 100:
            frappe.throw(_("Search text cannot exceed 100 characters."))

        conditions.append(
            """
            (
                pl.listing_title LIKE %(search_text)s
                OR pl.city LIKE %(search_text)s
                OR pl.address LIKE %(search_text)s
            )
            """
        )

        values["search_text"] = f"%{search_text}%"

    # ---------------------------------------------------------
    # Amenity filtering
    # All selected amenities must belong to the property.
    # ---------------------------------------------------------

    selected_amenities = _parse_amenities(amenities)

    if selected_amenities:
        placeholders = []

        for index, amenity in enumerate(selected_amenities):
            key = f"amenity_{index}"
            placeholders.append(f"%({key})s")
            values[key] = amenity

        conditions.append(
            f"""
            (
                SELECT COUNT(DISTINCT pla.amenity)
                FROM `tabProperty Listing Amenity` pla
                WHERE pla.parent = pl.name
                  AND pla.parenttype = 'Property Listing'
                  AND pla.parentfield = 'select_amenities'
                  AND pla.amenity IN ({", ".join(placeholders)})
            ) = %(amenity_count)s
            """
        )

        values["amenity_count"] = len(selected_amenities)

    # ---------------------------------------------------------
    # Pagination
    # ---------------------------------------------------------

    page = cint(page)
    page_size = cint(page_size)

    if page < 1:
        frappe.throw(_("Page must be at least 1."))

    if page_size < 1:
        frappe.throw(_("Page size must be at least 1."))

    page_size = min(page_size, 100)
    offset = (page - 1) * page_size

    where_clause = " AND ".join(conditions)

    # ---------------------------------------------------------
    # Total count
    # ---------------------------------------------------------

    count_query = f"""
        SELECT COUNT(*)
        FROM `tabProperty Listing` pl
        WHERE {where_clause}
    """

    total = frappe.db.sql(
        count_query,
        values,
    )[0][0]

    # ---------------------------------------------------------
    # Property retrieval
    # ---------------------------------------------------------

    fields = """
        pl.name,
        pl.route,
        pl.listing_title,
        pl.description,
        pl.property_type,
        pl.booking_arrangement,
        pl.address,
        pl.city,
        pl.latitude,
        pl.longitude,
        pl.price_per_night,
        pl.maximum_capacity,
        pl.cover_image
    """

    if distance_expression:
        fields += f", {distance_expression} AS distance_km"
        order_by = "distance_km ASC, pl.name ASC"
    else:
        order_by = "pl.creation DESC, pl.name ASC"

    query = f"""
        SELECT {fields}
        FROM `tabProperty Listing` pl
        WHERE {where_clause}
        ORDER BY {order_by}
        LIMIT %(limit)s OFFSET %(offset)s
    """

    query_values = {
        **values,
        "limit": page_size,
        "offset": offset,
    }

    properties = frappe.db.sql(
        query,
        query_values,
        as_dict=True,
    )

    # ---------------------------------------------------------
    # Fetch amenities for returned properties in one query
    # ---------------------------------------------------------

    if properties:
        property_names = [property.name for property in properties]

        amenity_rows = frappe.get_all(
            "Property Listing Amenity",
            filters={
                "parent": ["in", property_names],
                "parenttype": "Property Listing",
                "parentfield": "select_amenities",
            },
            fields=["parent", "amenity"],
        )

        amenities_by_property = {}

        for row in amenity_rows:
            amenities_by_property.setdefault(
                row.parent,
                [],
            ).append(row.amenity)

        for property in properties:
            property["amenities"] = amenities_by_property.get(
                property.name,
                [],
            )

    return {
        "data": properties,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": math.ceil(total / page_size) if total else 0,
            "has_more": offset + len(properties) < total,
        },
    }
