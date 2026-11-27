app_name = "waterbnb"
app_title = "WaterBNB"
app_publisher = "Prnv"
app_description = "Better Airbnb"
app_email = "waterbnbtest@gmail.com"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "waterbnb",
# 		"logo": "/assets/waterbnb/logo.png",
# 		"title": "WaterBNB",
# 		"route": "/waterbnb",
# 		"has_permission": "waterbnb.api.permission.has_app_permission",
# 	}
# ]

# The dock, the rail down the left of the desk, is a document rather than a hook. Author it in
# Manage Dock on a developer-mode site and press Export to App, and it is written to
# `waterbnb/dock/waterbnb/waterbnb.json` for git to carry. An app that ships none has no
# rail: its sidebar gets a switcher in the header instead.
#
# A companion app, one that extends a host app rather than standing on its own, says so with
# `mount_on` on that same record, and its entries are appended to the host's rail. Mounting keeps
# the companion off the apps screen, so it takes precedence over any add_to_apps_screen above.

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/waterbnb/css/waterbnb.css"
# app_include_js = "/assets/waterbnb/js/waterbnb.js"

# include js, css files in header of web template
# web_include_css = "/assets/waterbnb/css/waterbnb.css"
# web_include_js = "/assets/waterbnb/js/waterbnb.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "waterbnb/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_kanban_js = {"doctype" : "public/js/doctype_kanban.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "waterbnb/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
home_page = "properties"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "waterbnb.utils.jinja_methods",
# 	"filters": "waterbnb.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "waterbnb.install.before_install"
# after_install = "waterbnb.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "waterbnb.uninstall.before_uninstall"
# after_uninstall = "waterbnb.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "waterbnb.utils.before_app_install"
# after_app_install = "waterbnb.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "waterbnb.utils.before_app_uninstall"
# after_app_uninstall = "waterbnb.utils.after_app_uninstall"

# Build
# ------------------
# To hook into the build process

# after_build = "waterbnb.build.after_build"

# To hook into the build process of other apps
# The list of apps being built is passed as an argument

# after_app_build = "waterbnb.build.after_app_build"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "waterbnb.notifications.get_notification_config"

# Awesome Bar
# -----------
# Extra search results: list of dicts with label, description, route, index.
# route: ["List", "ToDo"], "/desk/docs/some/page", or "https://example.com"
# awesomebar_search = ["waterbnb.search.awesomebar_results"]

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"waterbnb.tasks.all"
# 	],
# 	"daily": [
# 		"waterbnb.tasks.daily"
# 	],
# 	"hourly": [
# 		"waterbnb.tasks.hourly"
# 	],
# 	"weekly": [
# 		"waterbnb.tasks.weekly"
# 	],
# 	"monthly": [
# 		"waterbnb.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "waterbnb.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
# extend_doctype_class = {
# 	"Task": "waterbnb.custom.task.CustomTaskMixin"
# }

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "waterbnb.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "waterbnb.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["waterbnb.utils.before_request"]
# after_request = ["waterbnb.utils.after_request"]

# Job Events
# ----------
# before_job = ["waterbnb.utils.before_job"]
# after_job = ["waterbnb.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"waterbnb.auth.validate"
# ]

# on_social_login = "waterbnb.auth.on_social_login"

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []

# =========================================================
# GLOBAL WEBSITE ASSETS
# =========================================================

# WaterBNB global website styling layer
web_include_css = "/assets/waterbnb/css/waterbnb-global.css"


# =========================================================
# DOCUMENT EVENTS
# =========================================================

doc_events = {
    "Property Listing": {
        "after_insert": "waterbnb.host.promote_listing_owner_to_host"
    },
    "User": {
        "after_insert": "waterbnb.user_hooks.assign_waterbnb_role"
    }
}

# WaterBNB post-stay booking completion and review invitations
scheduler_events = {
    "cron": {
        "* * * * *": [
            "waterbnb.tasks.process_completed_bookings"
        ]
    }
}
