# Copyright (c) 2026, Prnv and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document
from datetime import datetime, time, timedelta
from frappe.utils import getdate, date_diff, get_time


class Booking(Document):

    def before_insert(self):
        if frappe.session.user == "Guest":
            frappe.throw(
                "Please log in before creating a booking.",
                frappe.PermissionError
            )

    # Always assign the authenticated customer.
    # Never trust the value submitted by the Web Form.
        self.customer = frappe.session.user

        # Derive the host from the selected property.
        # Never trust a host ID supplied by the browser.
        if not self.property:
            frappe.throw("Please select a property before booking.")

        self.host_user = frappe.db.get_value(
            "Property Listing",
            self.property,
            "host_user"
        )

        if not self.host_user:
            frappe.throw(
                "This property does not have a host assigned yet."
            )

        if not self.status:
            self.status = "Pending"
    def before_validate(self):
        
        self.validate_guest_capacity()
        self.validate_dates()
        self.validate_availability()
        self.calculate_total_amount()

    def validate_guest_capacity(self):

        if not self.property:
            return

        if not self.number_of_guests or self.number_of_guests < 1:
            frappe.throw("Please enter at least 1 guest.")

        max_capacity = frappe.db.get_value(
            "Property Listing",
            self.property,
            "maximum_capacity"
        )

        if max_capacity is None:
            frappe.throw("The selected property has no guest capacity configured.")

        if self.number_of_guests > max_capacity:
            frappe.throw(
                f"This property allows a maximum of {max_capacity} guests."
            )

    def validate_dates(self):
        if not self.check_in or not self.check_out:
            frappe.throw("Please select both check-in and check-out dates.")

        # Backward compatibility for bookings created before time fields existed.
        if not self.check_in_time:
            self.check_in_time = "15:00:00"

        if not self.check_out_time:
            self.check_out_time = "11:00:00"

        check_in = getdate(self.check_in)
        check_out = getdate(self.check_out)

        if check_out < check_in:
            frappe.throw("Check-out date cannot be before check-in date.")

        start = datetime.combine(check_in, get_time(self.check_in_time))
        end = datetime.combine(check_out, get_time(self.check_out_time))

        duration_seconds = (end - start).total_seconds()

        if duration_seconds < 3600:
            frappe.throw(
                "Bookings require a minimum duration of 1 hour."
            )

    def validate_availability(self):
        if not self.property or not self.check_in or not self.check_out:
            return

        # Only Approved bookings block availability.
        if self.status != "Approved":
            return

        start = datetime.combine(
            getdate(self.check_in),
            get_time(self.check_in_time)
        )
        end = datetime.combine(
            getdate(self.check_out),
            get_time(self.check_out_time)
        )

        # Include the previous calendar day so bookings ending shortly
        # before midnight are checked against the maintenance buffer.
        previous_day = getdate(self.check_in) - timedelta(days=1)

        existing_bookings = frappe.get_all(
            "Booking",
            filters=[
                ["property", "=", self.property],
                ["status", "=", "Approved"],
                ["check_in", "<=", self.check_out],
                ["check_out", ">=", previous_day],
                ["name", "!=", self.name or ""]
            ],
            fields=[
                "name",
                "check_in",
                "check_out",
                "check_in_time",
                "check_out_time"
            ],
            limit_page_length=0
        )

        maintenance_buffer = timedelta(minutes=30)

        for booking in existing_bookings:
            existing_start_time = (
                get_time(booking.check_in_time)
                if booking.check_in_time else time(15, 0)
            )
            existing_end_time = (
                get_time(booking.check_out_time)
                if booking.check_out_time else time(11, 0)
            )

            existing_start = datetime.combine(
                getdate(booking.check_in),
                existing_start_time
            )
            existing_end = datetime.combine(
                getdate(booking.check_out),
                existing_end_time
            )

            # A new booking must not overlap an existing booking,
            # or begin within 30 minutes after that booking ends.
            if (
                start < existing_end + maintenance_buffer
                and end > existing_start
            ):
                frappe.throw(
                    "This property already has a confirmed booking "
                    "that overlaps with your selected time or falls "
                    "within the 30-minute maintenance buffer."
                )

    def calculate_total_amount(self):
        if not self.property or not self.check_in or not self.check_out:
            return

        price_per_night = frappe.db.get_value(
            "Property Listing",
            self.property,
            "price_per_night"
        )

        if price_per_night is None:
            frappe.throw("Could not retrieve the property's nightly price.")

        start = datetime.combine(
            getdate(self.check_in),
            get_time(self.check_in_time)
        )
        end = datetime.combine(
            getdate(self.check_out),
            get_time(self.check_out_time)
        )

        duration_seconds = (end - start).total_seconds()

        if duration_seconds < 3600:
            frappe.throw("Bookings require a minimum duration of 1 hour.")

        # Same-day bookings use the 12-hour hourly price basis.
        if getdate(self.check_out) == getdate(self.check_in):
            duration_hours = duration_seconds / 3600
            hourly_rate = float(price_per_night) / 12
            self.total_amount = round(hourly_rate * duration_hours, 2)
            return

        # Overnight bookings retain the existing per-night pricing.
        nights = date_diff(self.check_out, self.check_in)

        if nights <= 0:
            frappe.throw("Invalid booking duration.")

        self.total_amount = round(float(price_per_night) * nights, 2)


# --------------------------------------------------
# PUBLIC PROPERTY DETAILS
# Used by the Book a Rental Web Form.
# Accepts either a listing route or document name.
# --------------------------------------------------

@frappe.whitelist(allow_guest=True)
def get_public_property_details(route=None, property=None):

    identifier = route or property

    if not identifier:
        frappe.throw("A property identifier is required.")

    identifier = str(identifier).strip()

    public_filters = {
        "status": "Published",
        "is_published": 1,
        "approve": "Approved"
    }

    # First, resolve the readable URL route.
    property_data = frappe.db.get_value(
        "Property Listing",
        {
            "route": identifier,
            **public_filters
        },
        [
            "name",
            "listing_title",
            "route",
            "price_per_night",
            "maximum_capacity",
            "city",
            "cover_image"
        ],
        as_dict=True
    )

    # If no route matched, try the document name.
    if not property_data:
        property_data = frappe.db.get_value(
            "Property Listing",
            {
                "name": identifier,
                **public_filters
            },
            [
                "name",
                "listing_title",
                "route",
                "price_per_night",
                "maximum_capacity",
                "city",
                "cover_image"
            ],
            as_dict=True
        )

    if not property_data:
        frappe.throw(
            "This property does not exist or is not currently available."
        )

    return property_data


# --------------------------------------------------
# PUBLIC PROPERTY AVAILABILITY
# Used by the Book a Rental Web Form calendar.
# --------------------------------------------------

@frappe.whitelist(allow_guest=True)
def get_property_availability(property):

    if not property:
        frappe.throw("A property is required.")

    # Verify that this is a publicly available property.
    property_exists = frappe.db.exists(
        "Property Listing",
        {
            "name": property,
            "status": "Published",
            "is_published": 1,
            "approve": "Approved"
        }
    )

    if not property_exists:
        frappe.throw(
            "This property does not exist or is not currently available."
        )

    bookings = frappe.get_all(
        "Booking",
        filters={
            "property": property,
            "status": "Approved"
        },
        fields=[
            "check_in",
            "check_in_time",
            "check_out",
            "check_out_time",
            "status"
        ],
        limit_page_length=0
    )

    return bookings
# --------------------------------------------------
# HOST DASHBOARD
# --------------------------------------------------

def _get_host_property_names(user):
    """Return only properties the current host is allowed to manage."""

    if "System Manager" in frappe.get_roles(user):
        return frappe.get_all(
            "Property Listing",
            pluck="name"
        )

    return frappe.get_all(
        "Property Listing",
        filters={"host_user": user},
        pluck="name"
    )


@frappe.whitelist()
def get_host_dashboard():

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            "Please log in to access the host dashboard.",
            frappe.PermissionError
        )

    property_names = _get_host_property_names(user)

    properties = []

    if property_names:
        properties = frappe.get_all(
            "Property Listing",
            filters={"name": ["in", property_names]},
            fields=[
                "name",
                "listing_title",
                "city",
                "property_type",
                "price_per_night",
                "maximum_capacity",
                "cover_image",
                "status",
                "approve",
                "is_published"
            ],
            order_by="modified desc"
        )

    bookings = []

    if property_names:
        bookings = frappe.get_all(
            "Booking",
            filters={"property": ["in", property_names]},
            fields=[
                "name",
                "property",
                "customer",
                "number_of_guests",
                "check_in",
                "check_in_time",
                "check_out",
                "check_out_time",
                "price_per_night",
                "total_amount",
                "status",
                "creation"
            ],
            order_by="creation desc",
            limit_page_length=100
        )

    property_titles = {
        property_doc.name: property_doc.listing_title
        for property_doc in properties
    }

    for booking in bookings:
        booking["property_title"] = property_titles.get(
            booking.property,
            booking.property
        )

    pending_count = sum(
        1 for booking in bookings
        if booking.status == "Pending"
    )

    approved_count = sum(
        1 for booking in bookings
        if booking.status == "Approved"
    )

    revenue = sum(
        (booking.total_amount or 0)
        for booking in bookings
        if booking.status in ("Approved", "Completed")
    )

    return {
        "user": user,
        "properties": properties,
        "bookings": bookings,
        "stats": {
            "total_properties": len(properties),
            "total_bookings": len(bookings),
            "pending_bookings": pending_count,
            "approved_bookings": approved_count,
            "revenue": revenue
        }
    }


# --------------------------------------------------
# HOST BOOKING ACTIONS
# --------------------------------------------------

@frappe.whitelist()
def respond_to_booking(booking_name, decision):

    user = frappe.session.user

    if user == "Guest":
        frappe.throw(
            "Please log in before managing bookings.",
            frappe.PermissionError
        )

    allowed_decisions = [
        "Approved",
        "Rejected",
        "Completed",
        "Cancelled"
    ]

    if decision not in allowed_decisions:
        frappe.throw("Invalid booking decision.")

    booking = frappe.get_doc("Booking", booking_name)

    property_owner = frappe.db.get_value(
        "Property Listing",
        booking.property,
        "host_user"
    )

    is_system_manager = (
        "System Manager" in frappe.get_roles(user)
    )

    if not is_system_manager and property_owner != user:
        frappe.throw(
            "You are not authorized to manage this booking.",
            frappe.PermissionError
        )

    # Allowed status transitions
    allowed_transitions = {
        "Pending": ["Approved", "Rejected", "Cancelled"],
        "Approved": ["Completed", "Cancelled"]
    }

    current_status = booking.status

    if decision not in allowed_transitions.get(current_status, []):
        frappe.throw(
            f"Cannot change booking from {current_status} "
            f"to {decision}."
        )

    booking.status = decision

    booking.save(ignore_permissions=True)

    frappe.db.commit()

    return {
        "success": True,
        "booking": booking.name,
        "previous_status": current_status,
        "status": booking.status
    }