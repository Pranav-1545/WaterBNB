# Copyright (c) 2026, Prnv and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document
from datetime import datetime, time, timedelta
from frappe.utils import getdate, date_diff, get_time


class Booking(Document):

    def before_insert(self):
        if frappe.session.user == "Guest":
            frappe.throw(
                "Please log in before creating a booking.",
                frappe.PermissionError
            )

    # Always assign the authenticated customer.
    # Never trust the value submitted by the Web Form.
        self.customer = frappe.session.user

        # Derive the host from the selected property.
        # Never trust a host ID supplied by the browser.
        if not self.property:
            frappe.throw("Please select a property before booking.")

        self.host_user = frappe.db.get_value(
            "Property Listing",
            self.property,
            "host_user"
        )

        if not self.host_user:
            frappe.throw(
                "This property does not have a host assigned yet."
            )

        if not self.status:
            self.status = "Pending"
    def before_validate(self):
        
        self.validate_guest_capacity()
        self.validate_dates()
        self.validate_availability()
        self.calculate_total_amount()

    def validate_guest_capacity(self):

        if not self.property:
            return

        if not self.number_of_guests or self.number_of_guests < 1:
            frappe.throw("Please enter at least 1 guest.")

        max_capacity = frappe.db.get_value(
            "Property Listing",
            self.property,
            "maximum_capacity"
        )

        if max_capacity is None:
            frappe.throw("The selected property has no guest capacity configured.")

        if self.number_of_guests > max_capacity:
            frappe.throw(
                f"This property allows a maximum of {max_capacity} guests."
            )

    def validate_dates(self):
        if not self.check_in or not self.check_out:
            frappe.throw("Please select both check-in and check-out dates.")

        # Backward compatibility for bookings created before time fields existed.
        if not self.check_in_time:
            self.check_in_time = "15:00:00"

        if not self.check_out_time:
            self.check_out_time = "11:00:00"

        check_in = getdate(self.check_in)
        check_out = getdate(self.check_out)

        if check_out < check_in:
            frappe.throw("Check-out date cannot be before check-in date.")

        start = datetime.combine(check_in, get_time(self.check_in_time))
        end = datetime.combine(check_out, get_time(self.check_out_time))

        duration_seconds = (end - start).total_seconds()

        if duration_seconds < 3600:
            frappe.throw(
                "Bookings require a minimum duration of 1 hour."
            )

    def validate_availability(self):
        if not self.property or not self.check_in or not self.check_out:
            return

        # Only Approved bookings block availability.
        if self.status != "Approved":
            return

        start = datetime.combine(
            getdate(self.check_in),
            get_time(self.check_in_time)
        )
        end = datetime.combine(
            getdate(self.check_out),
            get_time(self.check_out_time)
        )

        # Include the previous calendar day so bookings ending shortly
        # before midnight are checked against the maintenance buffer.
        previous_day = getdate(self.check_in) - timedelta(days=1)

        existing_bookings = frappe.get_all(
            "Booking",
            filters=[
                ["property", "=", self.property],
                ["status", "=", "Approved"],
                ["check_in", "<=", self.check_out],
                ["check_out", ">=", previous_day],
                ["name", "!=", self.name or ""]
            ],
            fields=[
                "name",
                "check_in",
                "check_out",
                "check_in_time",
                "check_out_time"
            ],
            limit_page_length=0
        )

        maintenance_buffer = timedelta(minutes=30)

        for booking in existing_bookings:
            existing_start_time = (
                get_time(booking.check_in_time)
                if booking.check_in_time else time(15, 0)
            )
            existing_end_time = (
                get_time(booking.check_out_time)
                if booking.check_out_time else time(11, 0)
            )

            existing_start = datetime.combine(
                getdate(booking.check_in),
                existing_start_time
            )
            existing_end = datetime.combine(
                getdate(booking.check_out),
                existing_end_time
            )

            # A new booking must not overlap an existing booking,
            # or begin within 30 minutes after that booking ends.
            if (
                start < existing_end + maintenance_buffer
                and end > existing_start
            ):
                frappe.throw(
                    "This property already has a confirmed booking "
                    "that overlaps with your selected time or falls "
                    "within the 30-minute maintenance buffer."
                )

    def calculate_total_amount(self):
        if not self.property or not self.check_in or not self.check_out:
            return

        price_per_night = frappe.db.get_value(
            "Property Listing",
            self.property,
            "price_per_night"
        )

        if price_per_night is None:
            frappe.throw("Could not retrieve the property's nightly price.")

        start = datetime.combine(
            getdate(self.check_in),
            get_time(self.check_in_time)
        )
        end = datetime.combine(
            getdate(self.check_out),
            get_time(self.check_out_time)
        )

        duration_seconds = (end - start).total_seconds()

        if duration_seconds < 3600:
            frappe.throw("Bookings require a minimum duration of 1 hour.")

        # Same-day bookings use the 12-hour hourly price basis.
        if getdate(self.check_out) == getdate(self.check_in):
            duration_hours = duration_seconds / 3600
            hourly_rate = float(price_per_night) / 12
            self.total_amount = round(hourly_rate * duration_hours, 2)
            return

        # Overnight bookings retain the existing per-night pricing.
        nights = date_diff(self.check_out, self.check_in)

        if nights <= 0:
            frappe.throw("Invalid booking duration.")

        self.total_amount = round(float(price_per_night) * nights, 2)


# --------------------------------------------------
# PUBLIC PROPERTY DETAILS
# Used by the Book a Rental Web Form.
# Accepts either a listing route or document name.
# --------------------------------------------------

@frappe.whitelist(allow_guest=True)
def get_public_property_details(route=None, property=None):

    identifier = route or property

    if not identifier:
        frappe.throw("A property identifier is required.")

    identifier = str(identifier).strip()

    public_filters = {
        "status": "Published",
        "is_published": 1,
        "approve": "Approved"
    }

    # First, resolve the readable URL route.
    property_data = frappe.db.get_value(
        "Property Listing",
        {
            "route": identifier,
            **public_filters
        },
        [
            "name",
            "listing_title",
            "route",
            "price_per_night",
            "maximum_capacity",
            "city",
            "cover_image",
            "latitude",
            "longitude"
        ],
        as_dict=True
    )

    # If no route matched, try the document name.
    if not property_data:
        property_data = frappe.db.get_value(
            "Property Listing",
            {
                "name": identifier,
                **public_filters
            },
            [
                "name",
                "listing_title",
                "route",
                "price_per_night",
                "maximum_capacity",
                "city",
                "cover_image",
            "latitude",
            "longitude"
            ],
            as_dict=True
        )

    if not property_data:
        frappe.throw(
            "This property does not exist or is not currently available."
        )

    return property_data


# --------------------------------------------------

# --------------------------------------------------
# PUBLIC NEARBY PLACES API
# Server-side OpenStreetMap Overpass integration.
# --------------------------------------------------

import hashlib
import json
import math
import re
import urllib.error
import urllib.parse
import urllib.request




@frappe.whitelist(allow_guest=True)
def get_nearby_places(latitude, longitude, radius=3, category=None, search=None):
    try:
        lat = float(latitude)
        lon = float(longitude)
        radius = int(radius)
    except (TypeError, ValueError):
        frappe.throw("Invalid location or search radius.")

    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        frappe.throw("Invalid map coordinates.")

    if radius not in (1, 3, 5, 10):
        frappe.throw("Choose a radius of 1, 3, 5, or 10 km.")

    category = (category or "").strip().lower()
    search = (search or "").strip()

    category_map = {
        "groceries": [
            "commercial.supermarket",
            "commercial.convenience",
        ],
        "transport": [
            "public_transport.bus",
            "public_transport.platform",
            "public_transport.subway",
            "public_transport.subway.entrance",
            "public_transport.train",
            "public_transport.tram",
            "public_transport.light_rail",
        ],
        "restaurants": [
            "catering.restaurant",
            "catering.cafe",
            "catering.fast_food",
        ],
        "pharmacy": [
            "healthcare.pharmacy",
        ],
        "hospitals": [
            "healthcare.hospital",
            "healthcare.clinic_or_praxis",
        ],
        "fuel": [
            "service.vehicle.fuel",
        ],
    }

    if search:
        search = re.sub(r"[^a-zA-Z0-9\s&'-]", "", search)[:60].strip()
        if len(search) < 2:
            frappe.throw("Enter at least two valid search characters.")

        # Only search actual POI categories, not roads or boundaries.
        categories = [
            "commercial",
            "catering",
            "healthcare",
            "public_transport",
            "service",
            "accommodation",
            "entertainment",
            "leisure",
            "education",
            "tourism",
        ]
    else:
        categories = category_map.get(category)

    if not categories:
        frappe.throw("Choose a valid category or enter a place name.")

    api_key = frappe.conf.get("geoapify_api_key")
    if not api_key:
        frappe.log_error(
            title="WaterBNB Geoapify configuration missing",
            message="geoapify_api_key is not configured.",
        )
        frappe.throw("Nearby places search is not configured.")

    cache = frappe.cache()

    cache_material = json.dumps(
        [round(lat, 4), round(lon, 4), radius, category, search],
        separators=(",", ":"),
    )
    cache_key = "waterbnb:nearby:geoapify:" + hashlib.sha256(
        cache_material.encode()
    ).hexdigest()
    stale_cache_key = cache_key + ":stale"

    cached = cache.get_value(cache_key)
    if cached is not None:
        return cached

    params = {
        "categories": ",".join(categories),
        "filter": f"circle:{lon},{lat},{radius * 1000}",
        "bias": f"proximity:{lon},{lat}",
        "limit": 100,
        "lang": "en",
        "apiKey": api_key,
    }

    if search:
        params["name"] = search

    url = (
        "https://api.geoapify.com/v2/places?"
        + urllib.parse.urlencode(params)
    )

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "WaterBNB/1.0",
            "Accept": "application/json",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            data = json.loads(response.read().decode("utf-8"))

    except (
        urllib.error.HTTPError,
        urllib.error.URLError,
        TimeoutError,
        json.JSONDecodeError,
    ) as exc:
        details = str(exc)

        if isinstance(exc, urllib.error.HTTPError):
            try:
                details += "\n" + exc.read().decode("utf-8")[:1500]
            except Exception:
                pass

        stale = cache.get_value(stale_cache_key)
        if stale is not None:
            return stale

        frappe.log_error(
            title="WaterBNB Geoapify request failed",
            message=details,
        )
        return []

    def distance_km(lat1, lon1, lat2, lon2):
        rad = math.radians
        dlat = rad(lat2 - lat1)
        dlon = rad(lon2 - lon1)
        a = (
            math.sin(dlat / 2) ** 2
            + math.cos(rad(lat1))
            * math.cos(rad(lat2))
            * math.sin(dlon / 2) ** 2
        )
        return 6371 * 2 * math.atan2(
            math.sqrt(a), math.sqrt(1 - a)
        )

    def classify(categories):
        """Return a user-facing type only for the requested POI category."""
        cats = set(categories or [])

        if any(c.startswith((
            "commercial.supermarket",
            "commercial.convenience",
        )) for c in cats):
            return "Grocery store"

        if any(c.startswith("catering.restaurant") for c in cats):
            return "Restaurant"
        if any(c.startswith("catering.cafe") for c in cats):
            return "Cafe"
        if any(c.startswith("catering.fast_food") for c in cats):
            return "Fast food"

        if any(c.startswith("healthcare.pharmacy") for c in cats):
            return "Pharmacy"
        if any(c.startswith("healthcare.hospital") for c in cats):
            return "Hospital"
        if any(c.startswith("healthcare.clinic_or_praxis") for c in cats):
            return "Clinic"

        if any(c.startswith("service.vehicle.fuel") for c in cats):
            return "Fuel station"

        if any(c.startswith("public_transport.bus") for c in cats):
            return "Bus stop"
        if any(c.startswith("public_transport.subway.entrance") for c in cats):
            return "Metro entrance"
        if any(c.startswith("public_transport.subway") for c in cats):
            return "Metro station"
        if any(c.startswith("public_transport.train") for c in cats):
            return "Train station"
        if any(c.startswith("public_transport.tram") for c in cats):
            return "Tram stop"
        if any(c.startswith("public_transport.light_rail") for c in cats):
            return "Light rail station"
        if any(c.startswith("public_transport.platform") for c in cats):
            return "Transit platform"

        # Custom search can return other genuine POI categories.
        allowed_roots = (
            "commercial.",
            "catering.",
            "healthcare.",
            "public_transport.",
            "service.",
            "accommodation.",
            "entertainment.",
            "leisure.",
            "education.",
            "tourism.",
        )
        if any(c.startswith(allowed_roots) for c in cats):
            return "Nearby place"

        return None

    def is_transport_route(props, name):
        """Reject route relations and named metro line objects."""
        datasource = props.get("datasource") or {}
        raw = datasource.get("raw") or {}

        if raw.get("route"):
            return True

        if str(raw.get("type", "")).lower() in (
            "route", "route_master", "boundary"
        ):
            return True

        if re.search(
            r"\b(?:metro|subway|railway)\s+line\s+\d+\b",
            name,
            flags=re.IGNORECASE,
        ):
            return True

        return False

    results = []
    seen_ids = set()
    seen_places = set()

    for feature in data.get("features", []):
        props = feature.get("properties") or {}

        place_categories = props.get("categories") or []
        if not isinstance(place_categories, list):
            continue

        place_type = classify(place_categories)
        if not place_type:
            continue

        # Category searches must match their intended category.
        if not search and place_type == "Nearby place":
            continue

        name = str(props.get("name") or "").strip()
        if not name:
            # Avoid treating address lines and road names as POI names.
            continue

        if category == "transport" and is_transport_route(props, name):
            continue

        try:
            place_lat = float(props["lat"])
            place_lon = float(props["lon"])
        except (KeyError, TypeError, ValueError):
            continue

        if not (-90 <= place_lat <= 90 and -180 <= place_lon <= 180):
            continue

        distance = distance_km(lat, lon, place_lat, place_lon)
        if distance > radius:
            continue

        place_id = str(props.get("place_id") or "").strip()

        # First deduplicate by provider ID.
        if place_id and place_id in seen_ids:
            continue

        # Then deduplicate identical names at effectively identical locations.
        dedupe_key = (
            name.casefold(),
            round(place_lat, 5),
            round(place_lon, 5),
        )
        if dedupe_key in seen_places:
            continue

        if place_id:
            seen_ids.add(place_id)
        seen_places.add(dedupe_key)

        results.append({
            "id": place_id or (
                f"{round(place_lat, 6)}-{round(place_lon, 6)}"
            ),
            "name": name,
            "lat": place_lat,
            "lon": place_lon,
            "distance": round(distance, 3),
            "type": place_type,
            "address": (
                props.get("formatted")
                or props.get("address_line2")
                or ""
            ),
        })

    results.sort(key=lambda place: place["distance"])
    results = results[:30]

    cache.set_value(cache_key, results, expires_in_sec=600)
    cache.set_value(stale_cache_key, results, expires_in_sec=3600)

    return results


@frappe.whitelist(allow_guest=True)
def get_nearby_route(
    origin_latitude,
    origin_longitude,
    destination_latitude,
    destination_longitude,
    mode="drive",
):
    """Return a Geoapify route from a property to a nearby place."""

    try:
        origin_lat = float(origin_latitude)
        origin_lon = float(origin_longitude)
        destination_lat = float(destination_latitude)
        destination_lon = float(destination_longitude)
    except (TypeError, ValueError):
        frappe.throw("Invalid route coordinates.")

    coordinates = (
        origin_lat, origin_lon, destination_lat, destination_lon
    )

    if not all(math.isfinite(value) for value in coordinates):
        frappe.throw("Invalid route coordinates.")

    if not (-90 <= origin_lat <= 90 and -180 <= origin_lon <= 180):
        frappe.throw("Invalid starting coordinates.")

    if not (
        -90 <= destination_lat <= 90
        and -180 <= destination_lon <= 180
    ):
        frappe.throw("Invalid destination coordinates.")

    mode = (mode or "").strip().lower()
    if mode not in ("drive", "walk"):
        frappe.throw("Choose driving or walking.")

    api_key = frappe.conf.get("geoapify_api_key")
    if not api_key:
        frappe.log_error(
            title="WaterBNB Geoapify configuration missing",
            message="geoapify_api_key is not configured.",
        )
        frappe.throw("Routing is not configured.")

    cache = frappe.cache()

    cache_material = json.dumps(
        [
            round(origin_lat, 5),
            round(origin_lon, 5),
            round(destination_lat, 5),
            round(destination_lon, 5),
            mode,
        ],
        separators=(",", ":"),
    )

    cache_key = "waterbnb:route:" + hashlib.sha256(
        cache_material.encode()
    ).hexdigest()

    cached = cache.get_value(cache_key)
    if cached is not None:
        return cached

    params = {
        "waypoints": (
            f"{origin_lat},{origin_lon}|"
            f"{destination_lat},{destination_lon}"
        ),
        "mode": mode,
        "format": "geojson",
        "apiKey": api_key,
    }

    url = (
        "https://api.geoapify.com/v1/routing?"
        + urllib.parse.urlencode(params)
    )

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "WaterBNB/1.0",
            "Accept": "application/json",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(request, timeout=12) as response:
            data = json.loads(response.read().decode("utf-8"))

        features = data.get("features") or []
        if not features:
            frappe.throw("No route was found for this destination.")

        feature = features[0]
        geometry = feature.get("geometry") or {}
        properties = feature.get("properties") or {}

        raw_coordinates = geometry.get("coordinates") or []
        geometry_type = geometry.get("type")

        # Geoapify normally returns MultiLineString geometry.
        if geometry_type == "LineString":
            lines = [raw_coordinates]
        elif geometry_type == "MultiLineString":
            lines = raw_coordinates
        else:
            frappe.throw("The routing service returned invalid geometry.")

        # Convert GeoJSON [longitude, latitude] to Leaflet [latitude, longitude].
        route_coordinates = []

        for line in lines:
            for point in line:
                if not isinstance(point, (list, tuple)) or len(point) < 2:
                    continue

                lon = float(point[0])
                lat = float(point[1])

                if (
                    math.isfinite(lat)
                    and math.isfinite(lon)
                    and -90 <= lat <= 90
                    and -180 <= lon <= 180
                ):
                    route_coordinates.append([lat, lon])

        if len(route_coordinates) < 2:
            frappe.throw("The routing service returned an incomplete route.")

        result = {
            "coordinates": route_coordinates,
            "distance_meters": properties.get("distance"),
            "duration_seconds": properties.get("time"),
            "mode": mode,
        }

        cache.set_value(cache_key, result, expires_in_sec=600)
        return result

    except urllib.error.HTTPError as exc:
        details = str(exc)
        try:
            details += "\n" + exc.read().decode("utf-8")[:1000]
        except Exception:
            pass

        frappe.log_error(
            title="WaterBNB Geoapify routing failed",
            message=details,
        )
        frappe.throw("Could not calculate a route. Please try again.")

    except (
        urllib.error.URLError,
        TimeoutError,
        json.JSONDecodeError,
        ValueError,
    ) as exc:
        frappe.log_error(
            title="WaterBNB Geoapify routing error",
            message=str(exc),
        )
        frappe.throw("Routing is temporarily unavailable.")




# --------------------------------------------------
# PUBLIC LOCATION AUTOCOMPLETE API
# Geoapify Geocoding Autocomplete integration.
# Searches landmarks, localities, streets, areas and addresses.
# --------------------------------------------------

@frappe.whitelist(allow_guest=True)
def search_nearby_locations(latitude, longitude, text):
    try:
        lat = float(latitude)
        lon = float(longitude)
    except (TypeError, ValueError):
        frappe.throw("Invalid property coordinates.")

    if not (
        math.isfinite(lat)
        and math.isfinite(lon)
        and -90 <= lat <= 90
        and -180 <= lon <= 180
    ):
        frappe.throw("Invalid property coordinates.")

    text = re.sub(r"[^a-zA-Z0-9\\s&,'./-]", "", str(text or ""))
    text = " ".join(text.split())[:100]

    if len(text) < 2:
        return []

    api_key = frappe.conf.get("geoapify_api_key")
    if not api_key:
        frappe.log_error(
            title="WaterBNB Geoapify configuration missing",
            message="geoapify_api_key is not configured.",
        )
        frappe.throw("Location search is not configured.")

    cache_material = json.dumps(
        [round(lat, 4), round(lon, 4), text.casefold()],
        separators=(",", ":"),
    )

    cache_key = "waterbnb:location-autocomplete:" + hashlib.sha256(
        cache_material.encode()
    ).hexdigest()

    cache = frappe.cache()
    cached = cache.get_value(cache_key)

    if cached is not None:
        return cached

    params = {
        "text": text,
        "format": "json",
        "lang": "en",
        "limit": 8,
        "filter": "countrycode:in",
        "bias": f"proximity:{lon},{lat}",
        "apiKey": api_key,
    }

    url = (
        "https://api.geoapify.com/v1/geocode/autocomplete?"
        + urllib.parse.urlencode(params)
    )

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "WaterBNB/1.0",
            "Accept": "application/json",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(request, timeout=8) as response:
            data = json.loads(response.read().decode("utf-8"))

    except urllib.error.HTTPError as exc:
        details = str(exc)
        try:
            details += "\\n" + exc.read().decode("utf-8")[:1000]
        except Exception:
            pass

        frappe.log_error(
            title="WaterBNB location autocomplete failed",
            message=details,
        )
        return []

    except (
        urllib.error.URLError,
        TimeoutError,
        json.JSONDecodeError,
    ) as exc:
        frappe.log_error(
            title="WaterBNB location autocomplete error",
            message=str(exc),
        )
        return []

    results = []
    seen = set()

    for item in data.get("results", []):
        try:
            place_lat = float(item.get("lat"))
            place_lon = float(item.get("lon"))
        except (TypeError, ValueError):
            continue

        if not (
            math.isfinite(place_lat)
            and math.isfinite(place_lon)
            and -90 <= place_lat <= 90
            and -180 <= place_lon <= 180
        ):
            continue

        name = str(
            item.get("name")
            or item.get("address_line1")
            or item.get("formatted")
            or ""
        ).strip()

        formatted = str(item.get("formatted") or "").strip()

        if not name or not formatted:
            continue

        result_type = str(item.get("result_type") or "location").strip()

        type_labels = {
            "amenity": "Place",
            "building": "Building",
            "street": "Street",
            "suburb": "Neighbourhood",
            "district": "District",
            "postcode": "Postal area",
            "city": "City",
            "county": "Region",
            "state": "State",
            "country": "Country",
        }

        dedupe_key = (
            name.casefold(),
            round(place_lat, 5),
            round(place_lon, 5),
        )

        if dedupe_key in seen:
            continue

        seen.add(dedupe_key)

        results.append({
            "id": str(item.get("place_id") or dedupe_key),
            "name": name,
            "type": type_labels.get(result_type, "Location"),
            "result_type": result_type,
            "address": formatted,
            "lat": place_lat,
            "lon": place_lon,
            "distance": item.get("distance"),
        })

    cache.set_value(cache_key, results, expires_in_sec=120)

    return results


# PUBLIC PROPERTY AVAILABILITY
# Used by the Book a Rental Web Form calendar.
# --------------------------------------------------

@frappe.whitelist(allow_guest=True)
def get_property_availability(property):

    if not property:
        frappe.throw("A property is required.")

    # Verify that this is a publicly available property.
    property_exists = frappe.db.exists(
        "Property Listing",
        {
            "name": property,
            "status": "Published",
            "is_published": 1,
            "approve": "Approved"
        }
    )

    if not property_exists:
        frappe.throw(
            "This property does not exist or is not currently available."
        )

    bookings = frappe.get_all(
        "Booking",
        filters={
            "property": property,
            "status": "Approved"
        },
        fields=[
            "check_in",
            "check_in_time",
            "check_out",
            "check_out_time",
            "status"
        ],
        limit_page_length=0
    )

    return bookings
# --------------------------------------------------
# HOST DASHBOARD
# --------------------------------------------------

def _get_host_property_names(user):
    """Return only properties the current host is allowed to manage."""

    if "System Manager" in frappe.get_roles(user):
        return frappe.get_all(
            "Property Listing",
            pluck="name"
        )

    return frappe.get_all(
        "Property Listing",
        filters={"host_user": user},
        pluck="name"
    )


@frappe.whitelist()
def get_host_dashboard():

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            "Please log in to access the host dashboard.",
            frappe.PermissionError
        )

    property_names = _get_host_property_names(user)

    properties = []

    if property_names:
        properties = frappe.get_all(
            "Property Listing",
            filters={"name": ["in", property_names]},
            fields=[
                "name",
                "listing_title",
                "city",
                "property_type",
                "price_per_night",
                "maximum_capacity",
                "cover_image",
                "status",
                "approve",
                "is_published"
            ],
            order_by="modified desc"
        )

    bookings = []

    if property_names:
        bookings = frappe.get_all(
            "Booking",
            filters={"property": ["in", property_names]},
            fields=[
                "name",
                "property",
                "customer",
                "number_of_guests",
                "check_in",
                "check_in_time",
                "check_out",
                "check_out_time",
                "price_per_night",
                "total_amount",
                "status",
                "creation"
            ],
            order_by="creation desc",
            limit_page_length=100
        )

    property_titles = {
        property_doc.name: property_doc.listing_title
        for property_doc in properties
    }

    for booking in bookings:
        booking["property_title"] = property_titles.get(
            booking.property,
            booking.property
        )

    pending_count = sum(
        1 for booking in bookings
        if booking.status == "Pending"
    )

    approved_count = sum(
        1 for booking in bookings
        if booking.status == "Approved"
    )

    revenue = sum(
        (booking.total_amount or 0)
        for booking in bookings
        if booking.status in ("Approved", "Completed")
    )

    return {
        "user": user,
        "properties": properties,
        "bookings": bookings,
        "stats": {
            "total_properties": len(properties),
            "total_bookings": len(bookings),
            "pending_bookings": pending_count,
            "approved_bookings": approved_count,
            "revenue": revenue
        }
    }


# --------------------------------------------------
# HOST BOOKING ACTIONS
# --------------------------------------------------

@frappe.whitelist()
def respond_to_booking(booking_name, decision):

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            "Please log in before managing bookings.",
            frappe.PermissionError
        )

    allowed_decisions = [
        "Approved",
        "Rejected",
        "Completed",
        "Cancelled"
    ]

    if decision not in allowed_decisions:
        frappe.throw("Invalid booking decision.")

    booking = frappe.get_doc("Booking", booking_name)

    property_owner = frappe.db.get_value(
        "Property Listing",
        booking.property,
        "host_user"
    )

    is_system_manager = (
        "System Manager" in frappe.get_roles(user)
    )

    if not is_system_manager and property_owner != user:
        frappe.throw(
            "You are not authorized to manage this booking.",
            frappe.PermissionError
        )

    # Allowed status transitions
    allowed_transitions = {
        "Pending": ["Approved", "Rejected", "Cancelled"],
        "Approved": ["Completed", "Cancelled"]
    }

    current_status = booking.status

    if decision not in allowed_transitions.get(current_status, []):
        frappe.throw(
            f"Cannot change booking from {current_status} "
            f"to {decision}."
        )

    booking.status = decision

    booking.save(ignore_permissions=True)

    frappe.db.commit()

    return {
        "success": True,
        "booking": booking.name,
        "previous_status": current_status,
        "status": booking.status
    }