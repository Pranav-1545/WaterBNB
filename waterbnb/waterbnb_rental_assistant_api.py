import frappe


PUBLIC_LISTING_FILTERS = {
    "is_published": 1,
    "approve": "Approved",
    "status": "Published"
}


@frappe.whitelist(allow_guest=True)
def get_public_listings(start=0, limit=20):
    start = max(int(start), 0)
    limit = min(max(int(limit), 1), 100)

    listings = frappe.get_all(
        "Property Listing",
        filters=PUBLIC_LISTING_FILTERS,
        fields=[
            "name",
            "listing_title",
            "description",
            "property_type",
            "booking_arrangement",
            "city",
            "state",
            "address",
            "price_per_night",
            "maximum_capacity",
            "latitude",
            "longitude",
            "cover_image"
        ],
        order_by="modified desc",
        limit_start=start,
        limit_page_length=limit + 1
    )

    has_more = len(listings) > limit
    listings = listings[:limit]

    return {
        "listings": listings,
        "start": start,
        "limit": limit,
        "returned": len(listings),
        "has_more": has_more
    }


@frappe.whitelist(allow_guest=True)
def get_active_amenities():
    return frappe.get_all(
        "Amenties",
        filters={
            "is_active": 1
        },
        fields=[
            "name",
            "amenity_name",
            "category",
            "is_active"
        ],
        order_by="amenity_name asc",
        limit_page_length=100
    )


@frappe.whitelist(allow_guest=True)
def get_public_property_amenities(property_name):
    if not property_name:
        frappe.throw("Property name is required.")

    # Verify the property is publicly accessible
    property_record = frappe.db.get_value(
        "Property Listing",
        property_name,
        [
            "is_published",
            "approve",
            "status"
        ],
        as_dict=True
    )

    if not property_record:
        return []

    if (
        property_record.is_published != 1
        or property_record.approve != "Approved"
        or property_record.status != "Published"
    ):
        return []

    # Only return the amenities attached to this public property
    amenities = frappe.get_all(
        "Property Listing Amenity",
        filters={
            "parent": property_name,
            "parenttype": "Property Listing",
            "parentfield": "select_amenities"
        },
        fields=[
            "amenity"
        ],
        limit_page_length=100
    )

    return [
        row.amenity
        for row in amenities
        if row.amenity
    ]
