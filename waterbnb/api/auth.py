
import re

import frappe
from frappe import _
from frappe.utils.password import update_password


@frappe.whitelist(allow_guest=True)
def register(full_name, email, password, confirm_password):
    """
    Register a WaterBNB customer and immediately log them in.
    """

    full_name = (full_name or "").strip()
    email = (email or "").strip().lower()

    # Validate inputs
    if not full_name:
        frappe.throw(_("Please enter your full name."))

    if not email or not re.fullmatch(
        r"[^@\s]+@[^@\s]+\.[^@\s]+", email
    ):
        frappe.throw(_("Please enter a valid email address."))

    password = password or ""
    confirm_password = confirm_password or ""

    if len(password) < 8:
        frappe.throw(_("Password must contain at least 8 characters."))

    if not re.search(r"[a-z]", password):
        frappe.throw(_("Password must contain at least one lowercase letter."))

    if not re.search(r"[A-Z]", password):
        frappe.throw(_("Password must contain at least one uppercase letter."))

    if not re.search(r"[^A-Za-z0-9\s]", password):
        frappe.throw(_("Password must contain at least one special character."))

    if password != confirm_password:
        frappe.throw(_("Passwords do not match."))

    if frappe.db.exists("User", email):
        frappe.throw(_("An account with this email already exists."))

    # Create Website User
    user = frappe.new_doc("User")
    user.email = email
    user.first_name = full_name
    user.user_type = "Website User"
    user.enabled = 1
    user.send_welcome_email = 0
    user.is_host = 0

    user.insert(ignore_permissions=True)

    # Assign baseline WaterBNB customer role
    user.add_roles("WaterBNB User")

    # Set password using Frappe's password utility
    update_password(user.name, password)

    # Establish authenticated session
    frappe.local.login_manager.login_as(user.name)

    return {
        "success": True,
        "message": "Account created successfully.",
        "user": user.name
    }
