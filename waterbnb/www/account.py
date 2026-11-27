import frappe


def _safe_local_redirect(value):
    if not value or not isinstance(value, str):
        return "/properties"
    value = value.strip()
    if not value.startswith("/") or value.startswith("//"):
        return "/properties"
    if any(char in value for char in ("\\\\", "\\r", "\\n")):
        return "/properties"
    return value


def get_context(context):
    context.no_cache = 1
    context.title = "Login | WaterBNB"
    redirect_to = _safe_local_redirect(frappe.form_dict.get("redirect-to"))

    if frappe.session.user != "Guest":
        frappe.local.flags.redirect_location = redirect_to
        raise frappe.Redirect
