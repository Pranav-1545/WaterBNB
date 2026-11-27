import frappe


def assign_waterbnb_role(doc, method=None):
    # Only assign the role to website users
    if doc.user_type != "Website User":
        return

    # Ignore Guest
    if doc.name == "Guest":
        return

    role = "WaterBNB User"

    # Make sure the role exists
    if not frappe.db.exists("Role", role):
        frappe.log_error(
            f"Role '{role}' does not exist",
            "WaterBNB Role Assignment"
        )
        return

    # Avoid duplicate role assignments
    existing_roles = [r.role for r in doc.roles]

    if role not in existing_roles:
        doc.add_roles(role)
