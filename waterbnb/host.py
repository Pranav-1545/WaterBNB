
import frappe


def promote_listing_owner_to_host(doc, method=None):
    """
    Automatically promote a user to Host when they submit
    their first Property Listing.
    """

    user_email = doc.owner

    if not user_email or user_email in ("Guest", "Administrator"):
        return

    user_data = frappe.db.get_value(
        "User",
        user_email,
        ["enabled", "is_host"],
        as_dict=True
    )

    if not user_data or not user_data.enabled:
        return

    user = frappe.get_doc("User", user_email)

    # Ensure the baseline customer role exists
    user.add_roles("WaterBNB Customer")

    # Assign Host role only once
    user.add_roles("Host")

    # Update the host status flag
    if not user_data.is_host:
        frappe.db.set_value(
            "User",
            user_email,
            "is_host",
            1,
            update_modified=False
        )
