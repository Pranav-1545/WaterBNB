import json

import frappe
from frappe import _


def _resolve_link(doctype, name, fields):
    """Resolve a linked document into readable values."""
    if not name:
        return None

    if not frappe.db.exists(doctype, name):
        return {
            "id": name,
            "details": None,
        }

    values = frappe.db.get_value(
        doctype,
        name,
        fields,
        as_dict=True,
    )

    return {
        "id": name,
        **(values or {}),
    }


def _parse_json(value):
    """Safely parse JSON stored in text fields."""
    if not value:
        return []

    if isinstance(value, (list, dict)):
        return value

    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return value


def _get_amenities(property_name):
    """Retrieve property amenities and expand their linked details."""

    rows = frappe.get_all(
        "Property Listing Amenity",
        filters={
            "parent": property_name,
            "parenttype": "Property Listing",
            "parentfield": "select_amenities",
        },
        fields=["amenity"],
    )

    amenities = []

    for row in rows:
        amenity_id = row.get("amenity")

        amenity_details = frappe.db.get_value(
            "Amenties",
            amenity_id,
            ["amenity_name", "category", "is_active"],
            as_dict=True,
        ) if amenity_id else None

        amenities.append({
            "id": amenity_id,
            "name": (
                amenity_details.amenity_name
                if amenity_details
                else amenity_id
            ),
            "category": (
                amenity_details.category
                if amenity_details
                else None
            ),
            "is_active": (
                amenity_details.is_active
                if amenity_details
                else None
            ),
        })

    return amenities


def _get_property(property_doc):
    """Convert a Property Listing document into an integration payload."""

    property_type = _resolve_link(
        "Property Type",
        property_doc.property_type,
        ["property_type_name", "is_active"],
    )

    city = _resolve_link(
        "City",
        property_doc.city,
        ["city_name", "state", "country", "is_active"],
    )

    state = _resolve_link(
        "State",
        property_doc.state,
        ["state_name", "country", "is_active"],
    )

    additional_images = _parse_json(
        property_doc.uploaded_photo_json
    )

    custom_property_type = (
        property_doc.custom_property_type
        if property_doc.use_custom_property_type
        else None
    )

    custom_city = (
        property_doc.custom_city
        if property_doc.use_custom_city
        else None
    )

    custom_booking_arrangement = (
        property_doc.custom_booking_arrangement
        if property_doc.use_custom_booking_arrangement
        else None
    )

    return {
        "id": property_doc.name,
        "title": property_doc.listing_title,
        "description": property_doc.description,

        "property_type": property_type,
        "custom_property_type": custom_property_type,

        "booking_arrangement": property_doc.booking_arrangement,
        "custom_booking_arrangement": custom_booking_arrangement,

        "location": {
            "address": property_doc.address,
            "city": city,
            "custom_city": custom_city,
            "state": state,
            "latitude": property_doc.latitude,
            "longitude": property_doc.longitude,
        },

        "pricing": {
            "price_per_night": property_doc.price_per_night,
        },

        "capacity": {
            "maximum_guests": property_doc.maximum_capacity,
        },

        "amenities": _get_amenities(property_doc.name),
        "custom_amenities": property_doc.custom_amenities,

        "host": {
            "name": property_doc.host_name,
            "user": getattr(property_doc, "host_user", None),
        },

        "images": {
            "cover": property_doc.cover_image,
            "additional": additional_images,
        },

        "publication": {
            "status": property_doc.status,
            "is_published": property_doc.is_published,
            "approval": property_doc.approve,
            "route": property_doc.route,
        },

        "metadata": {
            "owner": property_doc.owner,
            "creation": str(property_doc.creation),
            "modified": str(property_doc.modified),
            "modified_by": property_doc.modified_by,
        },
    }


@frappe.whitelist(methods=["GET"])
def get_properties():
    """
    Export WaterBNB properties for ChannelFlow.

    Read-only endpoint.
    Requires an authenticated Frappe session.
    """

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(_("Authentication required."), frappe.PermissionError)

    # Export all fully published listings across hosts.
    # This endpoint is authenticated and intended for ChannelFlow.
    property_names = frappe.get_all(
        "Property Listing",
        filters={
            "status": "Published",
            "is_published": 1,
            "approve": "Approved",
        },
        fields=["name"],
        order_by="creation desc",
    )

    properties = []

    for row in property_names:
        property_doc = frappe.get_doc(
            "Property Listing",
            row.name,
        )

        properties.append(
            _get_property(property_doc)
        )

    return {
        "success": True,
        "source": "WaterBNB",
        "count": len(properties),
        "data": properties,
    }
