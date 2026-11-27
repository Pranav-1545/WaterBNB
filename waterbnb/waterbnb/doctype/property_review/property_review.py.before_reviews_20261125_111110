import frappe
from frappe.model.document import Document
from frappe.utils import today


class PropertyReview(Document):
    def before_insert(self):
        user = frappe.session.user
        if not user or user == "Guest":
            frappe.throw("Please log in to submit a review.", frappe.PermissionError)

        if not self.booking:
            frappe.throw("A booking is required.")

        booking = frappe.get_doc("Booking", self.booking)

        if booking.customer != user:
            frappe.throw("You can only review your own bookings.", frappe.PermissionError)

        if booking.status != "Completed":
            frappe.throw("Only completed stays can be reviewed.")

        if frappe.db.exists("Property Review", {"booking": booking.name}):
            frappe.throw("This booking has already been reviewed.")

        self.customer = booking.customer
        self.host = booking.host_user
        self.property = booking.property
        self.review_date = today()

    def validate(self):
        if self.is_new():
            pass
        else:
            frappe.throw("Submitted reviews cannot be edited.")

        fields = (
            "host_rating",
            "cleanliness_rating",
            "property_condition_rating",
        )

        ratings = []
        for field in fields:
            value = self.get(field)
            if isinstance(value, bool) or not str(value).isdigit():
                frappe.throw("Ratings must be whole numbers from 0 to 5.")
            value = int(value)
            if value < 0 or value > 5:
                frappe.throw("Ratings must be between 0 and 5.")
            self.set(field, value)
            ratings.append(value)

        self.average_rating = round(sum(ratings) / len(ratings), 2)
