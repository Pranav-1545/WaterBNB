import frappe
from frappe import _


def _require_user():
    user = frappe.session.user
    if not user or user == "Guest":
        frappe.throw(_("Authentication required."), frappe.PermissionError)
    return user


def _require_system_manager():
    _require_user()
    if "System Manager" not in frappe.get_roles():
        frappe.throw(_("System Manager permission required."), frappe.PermissionError)


def _require_owned_property(property_name, user):
    if not property_name:
        frappe.throw(_("Property Listing is required."))

    if not frappe.db.exists(
        "Property Listing",
        {"name": property_name, "host_user": user}
    ):
        frappe.throw(_("You do not own this property."), frappe.PermissionError)

    return frappe.get_doc("Property Listing", property_name)


@frappe.whitelist(methods=["GET"])
def get_available_apps():
    """Return enabled integration apps available to the current host."""
    user = _require_user()

    apps = frappe.get_all(
        "External App",
        filters={"enabled": 1},
        fields=[
            "app_id",
            "app_name",
            "description",
            "app_url",
            "icon",
            "category",
            "supports_property_mapping",
        ],
        order_by="app_name asc",
    )

    mappings = frappe.get_all(
        "External Property Mapping",
        filters={"host_user": user},
        fields=["external_app", "mapping_status"],
    )

    counts = {}
    statuses = {}

    for mapping in mappings:
        app = mapping.external_app
        counts[app] = counts.get(app, 0) + 1
        statuses.setdefault(app, set()).add(mapping.mapping_status)

    for app in apps:
        app["connected_property_count"] = counts.get(app["app_id"], 0)
        app["connection_status"] = (
            "Connected" if app["connected_property_count"] else "Not Connected"
        )

    return {"success": True, "data": apps}


@frappe.whitelist(methods=["GET"])
def get_my_properties():
    """Return only Property Listings owned by the logged-in host."""
    user = _require_user()

    rows = frappe.get_all(
        "Property Listing",
        filters={"host_user": user},
        fields=[
            "name",
            "listing_title",
            "cover_image",
            "status",
            "is_published",
            "price_per_night",
            "maximum_capacity",
            "city",
            "state",
            "modified",
        ],
        order_by="modified desc",
    )

    return {"success": True, "count": len(rows), "data": rows}


@frappe.whitelist(methods=["GET"])
def get_my_mappings(external_app=None):
    """Return mappings belonging only to the logged-in host."""
    user = _require_user()

    filters = {"host_user": user}
    if external_app:
        filters["external_app"] = external_app

    rows = frappe.get_all(
        "External Property Mapping",
        filters=filters,
        fields=[
            "name",
            "external_app",
            "property_listing",
            "external_property_id",
            "external_property_name",
            "external_property_url",
            "mapping_status",
            "sync_enabled",
            "last_synced",
            "sync_error",
            "modified",
        ],
        order_by="modified desc",
    )

    return {"success": True, "count": len(rows), "data": rows}


@frappe.whitelist(methods=["POST"])
def create_mapping(
    external_app,
    property_listing,
    external_property_id,
    external_property_name=None,
    external_property_url=None,
):
    """Create or update a host-owned property mapping."""
    user = _require_user()

    _require_owned_property(property_listing, user)

    app = frappe.get_doc("External App", external_app)
    if not app.enabled:
        frappe.throw(_("This integration is disabled."))

    if not app.supports_property_mapping:
        frappe.throw(_("This integration does not support property mapping."))

    if not external_property_id:
        frappe.throw(_("External Property ID is required."))

    existing = frappe.db.get_value(
        "External Property Mapping",
        {
            "host_user": user,
            "external_app": external_app,
            "property_listing": property_listing,
        },
        "name",
    )

    if existing:
        doc = frappe.get_doc("External Property Mapping", existing)
        doc.external_property_id = external_property_id
        doc.external_property_name = external_property_name
        doc.external_property_url = external_property_url
        doc.mapping_status = "Connected"
        doc.sync_enabled = 1
        doc.sync_error = None
        doc.save(ignore_permissions=True)
    else:
        doc = frappe.get_doc({
            "doctype": "External Property Mapping",
            "host_user": user,
            "external_app": external_app,
            "property_listing": property_listing,
            "external_property_id": external_property_id,
            "external_property_name": external_property_name,
            "external_property_url": external_property_url,
            "mapping_status": "Connected",
            "sync_enabled": 1,
        })
        doc.insert(ignore_permissions=True)

    return {
        "success": True,
        "message": _("Property mapping saved."),
        "data": {
            "mapping_id": doc.name,
            "host_user": user,
            "external_app": external_app,
            "property_listing": property_listing,
            "external_property_id": external_property_id,
            "mapping_status": doc.mapping_status,
        },
    }


@frappe.whitelist(methods=["POST"])
def delete_mapping(mapping_id):
    """Delete a mapping only if it belongs to the logged-in host."""
    user = _require_user()

    mapping = frappe.get_doc("External Property Mapping", mapping_id)

    if mapping.host_user != user:
        frappe.throw(_("You cannot delete another host's mapping."), frappe.PermissionError)

    frappe.delete_doc(
        "External Property Mapping",
        mapping_id,
        ignore_permissions=True,
    )

    return {"success": True, "message": _("Mapping removed.")}


@frappe.whitelist(methods=["POST"])
def register_app(
    app_id,
    app_name,
    app_url=None,
    description=None,
    icon=None,
    category="Other",
    supports_property_mapping=1,
):
    """Registry endpoint reserved for System Manager."""
    _require_system_manager()

    if not app_id or not app_name:
        frappe.throw(_("App ID and App Name are required."))

    if frappe.db.exists("External App", app_id):
        doc = frappe.get_doc("External App", app_id)
        doc.app_name = app_name
        doc.app_url = app_url
        doc.description = description
        doc.icon = icon
        doc.category = category
        doc.supports_property_mapping = supports_property_mapping
        doc.enabled = 1
        doc.save(ignore_permissions=True)
    else:
        doc = frappe.get_doc({
            "doctype": "External App",
            "app_id": app_id,
            "app_name": app_name,
            "app_url": app_url,
            "description": description,
            "icon": icon,
            "category": category,
            "supports_property_mapping": supports_property_mapping,
            "enabled": 1,
        })
        doc.insert(ignore_permissions=True)

    return {"success": True, "message": _("Integration registered."), "app_id": app_id}
