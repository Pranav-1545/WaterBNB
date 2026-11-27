import json

import frappe
from frappe import _
from frappe.utils import flt, cint


@frappe.whitelist(methods=["POST"])
def create_listing(payload):
    """
    Create a Property Listing from the React BecomeHost wizard.

    The listing is always created as a draft, unpublished,
    and pending approval. Host ownership is determined by
    the authenticated Frappe session.
    """

    # --------------------------------------------------
    # 1. Authentication
    # --------------------------------------------------

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(_("You must be logged in to create a listing."))

    # --------------------------------------------------
    # 2. Parse request payload
    # --------------------------------------------------

    if isinstance(payload, str):
        try:
            payload = json.loads(payload)
        except json.JSONDecodeError:
            frappe.throw(_("Invalid listing data."))

    if not isinstance(payload, dict):
        frappe.throw(_("Invalid listing data."))

    # --------------------------------------------------
    # 3. Basic fields
    # --------------------------------------------------

    listing_title = (payload.get("listing_title") or "").strip()
    description = (payload.get("description") or "").strip()
    address = (payload.get("address") or "").strip()

    if not listing_title:
        frappe.throw(_("Listing title is required."))

    if not description:
        frappe.throw(_("Description is required."))

    if not address:
        frappe.throw(_("Address is required."))

    # --------------------------------------------------
    # 4. Property type
    # --------------------------------------------------

    use_custom_property_type = cint(
        payload.get("use_custom_property_type")
    )

    property_type = payload.get("property_type")
    custom_property_type = (
        payload.get("custom_property_type") or ""
    ).strip()

    if use_custom_property_type:
        if not custom_property_type:
            frappe.throw(_("Custom property type is required."))

        property_type = None

    else:
        if not property_type:
            frappe.throw(_("Property type is required."))

        if not frappe.db.exists("Property Type", property_type):
            frappe.throw(_("Invalid property type."))

        custom_property_type = ""

    # --------------------------------------------------
    # 5. Booking arrangement
    # --------------------------------------------------

    use_custom_booking_arrangement = cint(
        payload.get("use_custom_booking_arrangement")
    )

    booking_arrangement = (
        payload.get("booking_arrangement") or ""
    ).strip()

    custom_booking_arrangement = (
        payload.get("custom_booking_arrangement") or ""
    ).strip()

    valid_booking_arrangements = [
        "Entire Place",
        "Shared Room",
        "Private Room",
        "Other",
    ]

    if use_custom_booking_arrangement:
        if not custom_booking_arrangement:
            frappe.throw(_("Custom booking arrangement is required."))

        booking_arrangement = "Other"

    else:
        if booking_arrangement not in valid_booking_arrangements:
            frappe.throw(_("Invalid booking arrangement."))

        custom_booking_arrangement = ""

    # --------------------------------------------------
    # 6. Location
    # --------------------------------------------------

    state = payload.get("state")
    city = payload.get("city")

    use_custom_city = cint(payload.get("use_custom_city"))

    custom_city = (
        payload.get("custom_city") or ""
    ).strip()

    if not state:
        frappe.throw(_("State is required."))

    if not frappe.db.exists("State", state):
        frappe.throw(_("Invalid state."))

    if use_custom_city:
        if not custom_city:
            frappe.throw(_("Custom city is required."))

        city = None

    else:
        if not city:
            frappe.throw(_("City is required."))

        if not frappe.db.exists("City", city):
            frappe.throw(_("Invalid city."))

        custom_city = ""

    # --------------------------------------------------
    # 7. Pricing and capacity
    # --------------------------------------------------

    price_per_night = flt(
        payload.get("price_per_night")
    )

    maximum_capacity = cint(
        payload.get("maximum_capacity")
    )

    if price_per_night <= 0:
        frappe.throw(_("Price per night must be greater than zero."))

    if maximum_capacity < 1:
        frappe.throw(_("Maximum capacity must be at least one."))

    # --------------------------------------------------
    # 8. Amenities
    # --------------------------------------------------

    amenities = payload.get("amenities") or []

    if not isinstance(amenities, list):
        frappe.throw(_("Amenities must be a list."))

    valid_amenities = []
    seen_amenities = set()

    for amenity in amenities:

        if isinstance(amenity, dict):
            amenity = amenity.get("amenity")

        if not amenity:
            continue

        if amenity in seen_amenities:
            continue

        if not frappe.db.exists("Amenties", amenity):
            frappe.throw(
                _("Invalid amenity: {0}").format(amenity)
            )

        seen_amenities.add(amenity)

        valid_amenities.append({
            "amenity": amenity
        })

    # --------------------------------------------------
    # 9. Photos
    # --------------------------------------------------

    photos = payload.get("photos") or []

    if isinstance(photos, str):
        try:
            photos = json.loads(photos)
        except json.JSONDecodeError:
            frappe.throw(_("Invalid photo data."))

    if not isinstance(photos, list):
        frappe.throw(_("Photos must be a list."))

    uploaded_photo_json = json.dumps(photos)

    # --------------------------------------------------
    # 10. Host information
    # --------------------------------------------------

    host_name = frappe.db.get_value(
        "User",
        user,
        "full_name"
    )

    # --------------------------------------------------
    # 11. Create listing
    # --------------------------------------------------

    listing = frappe.get_doc({
        "doctype": "Property Listing",

        # Property information
        "listing_title": listing_title,
        "description": description,

        "property_type": property_type,
        "use_custom_property_type": use_custom_property_type,
        "custom_property_type": custom_property_type,

        "booking_arrangement": booking_arrangement,
        "use_custom_booking_arrangement":
            use_custom_booking_arrangement,
        "custom_booking_arrangement":
            custom_booking_arrangement,

        # Location
        "address": address,
        "state": state,
        "city": city,
        "use_custom_city": use_custom_city,
        "custom_city": custom_city,

        "latitude": payload.get("latitude"),
        "longitude": payload.get("longitude"),

        # Pricing and capacity
        "price_per_night": price_per_night,
        "maximum_capacity": maximum_capacity,

        # Amenities
        "select_amenities": valid_amenities,
        "custom_amenities": (
            payload.get("custom_amenities") or ""
        ),

        # Host
        "host_name": host_name,
        "host_user": user,

        # Images
        "uploaded_photo_json": uploaded_photo_json,

        # Publication control
        "status": "Draft",
        "is_published": 0,
        "approve": "Pending",
    })

    listing.insert(ignore_permissions=True)

    return {
        "success": True,
        "name": listing.name,
        "message": _("Listing created successfully."),
        "status": listing.status,
        "approval": listing.approve,
    }
@frappe.whitelist()
def get_states():
    return frappe.get_all(
        "State",
        filters={"is_active": 1},
        fields=["name", "state_name"],
        order_by="state_name asc"
    )


@frappe.whitelist()
def get_cities(state):
    if not state:
        return []

    return frappe.get_all(
        "City",
        filters={
            "state": state,
            "is_active": 1
        },
        fields=["name", "city_name"],
        order_by="city_name asc"
    )
