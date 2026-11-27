
import math


def validate_coordinates(latitude, longitude):
    """Validate geographic coordinates and return normalized floats."""
    try:
        latitude = float(latitude)
        longitude = float(longitude)
    except (TypeError, ValueError):
        raise ValueError("Latitude and longitude must be numeric.")

    if not math.isfinite(latitude) or not math.isfinite(longitude):
        raise ValueError("Coordinates must be finite numbers.")

    if not -90 <= latitude <= 90:
        raise ValueError("Latitude must be between -90 and 90.")

    if not -180 <= longitude <= 180:
        raise ValueError("Longitude must be between -180 and 180.")

    return latitude, longitude


def validate_radius(radius_km):
    try:
        radius_km = float(radius_km)
    except (TypeError, ValueError):
        raise ValueError("Radius must be numeric.")

    if not math.isfinite(radius_km) or not 0 < radius_km <= 500:
        raise ValueError("Radius must be greater than 0 and at most 500 km.")

    return radius_km


def get_bounding_box(latitude, longitude, radius_km):
    """
    Calculate a bounding box around a geographic point.

    The bounding box is a fast preliminary filter.
    Exact distance filtering happens separately.
    """
    latitude, longitude = validate_coordinates(latitude, longitude)
    radius_km = validate_radius(radius_km)

    earth_radius_km = 6371.0088

    latitude_delta = math.degrees(radius_km / earth_radius_km)

    min_latitude = max(-90, latitude - latitude_delta)
    max_latitude = min(90, latitude + latitude_delta)

    if min_latitude <= -90 or max_latitude >= 90:
        longitude_delta = 180
    else:
        longitude_delta = math.degrees(
            radius_km /
            (earth_radius_km * math.cos(math.radians(latitude)))
        )

    min_longitude = max(-180, longitude - longitude_delta)
    max_longitude = min(180, longitude + longitude_delta)

    return {
        "south": min_latitude,
        "north": max_latitude,
        "west": min_longitude,
        "east": max_longitude,
    }


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate the great-circle distance between two coordinates."""
    lat1, lon1 = validate_coordinates(lat1, lon1)
    lat2, lon2 = validate_coordinates(lat2, lon2)

    earth_radius_km = 6371.0088

    lat1 = math.radians(lat1)
    lat2 = math.radians(lat2)

    delta_lat = lat2 - lat1
    delta_lon = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(delta_lon / 2) ** 2
    )

    return 2 * earth_radius_km * math.asin(math.sqrt(min(1, a)))
