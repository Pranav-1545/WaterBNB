import frappe
def get_context(context):
    """Load only search metadata; property records are retrieved through the search API."""
    context.title = "Explore Properties"

    # The listing inventory is intentionally not preloaded into the page.
    # The frontend calls waterbnb.api.property_search.search_properties
    # whenever the visitor searches or changes a filter.
    context.properties = []

    context.property_types = [
        "Apartment",
        "House",
        "Villa",
        "Studio Apartment",
        "Farmhouse",
        "Guest House",
        "Cottage",
        "Other",
    ]
    context.booking_arrangements = ["Entire Place", "Private Room", "Shared Room"]
    context.amenities = frappe.get_all(
        "Amenties",
        filters={"is_active": 1},
        fields=["name", "amenity_name", "category"],
        order_by="category asc, amenity_name asc",
    )
