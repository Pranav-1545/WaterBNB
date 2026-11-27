import frappe
from frappe.utils import getdate, get_time, now_datetime
from datetime import datetime
from pathlib import Path
from urllib.parse import urlencode


def process_completed_bookings(booking_names=None, dry_run=False):
    now = now_datetime()
    results = []

    template_path = Path(
        frappe.get_app_path(
            "waterbnb", "templates", "emails", "post_stay_review.html"
        )
    )

    if not template_path.exists():
        frappe.throw("Post-stay review email template is missing.")

    template = template_path.read_text(encoding="utf-8")

    filters = {"status": ["in", ["Approved", "Completed"]]}

    if booking_names:
        filters["name"] = ["in", booking_names]

    bookings = frappe.get_all(
        "Booking",
        filters=filters,
        fields=[
            "name", "customer", "status", "property",
            "check_out", "check_out_time",
            "review_invitation_sent",
        ],
        limit_page_length=0,
    )

    for booking in bookings:
        try:
            if not booking.check_out:
                continue

            checkout_datetime = datetime.combine(
                getdate(booking.check_out),
                get_time(booking.check_out_time or "11:00:00"),
            )

            if now < checkout_datetime:
                continue

            if dry_run:
                results.append({
                    "booking": booking.name,
                    "action": "would_process",
                })
                continue

            # Complete the stay independently of email delivery.
            frappe.db.sql(
                "SELECT name FROM `tabBooking` WHERE name=%s FOR UPDATE",
                booking.name,
            )

            current_status = frappe.db.get_value(
                "Booking", booking.name, "status"
            )

            if current_status == "Approved":
                frappe.db.set_value(
                    "Booking", booking.name, "status", "Completed"
                )
                frappe.db.commit()

            elif current_status != "Completed":
                frappe.db.commit()
                continue

            # Reacquire the row lock before checking/sending the invitation.
            frappe.db.sql(
                "SELECT name FROM `tabBooking` WHERE name=%s FOR UPDATE",
                booking.name,
            )

            if frappe.db.get_value(
                "Booking", booking.name, "review_invitation_sent"
            ):
                frappe.db.commit()
                results.append({
                    "booking": booking.name,
                    "action": "already_sent",
                })
                continue

            if frappe.db.exists(
                "Property Review", {"booking": booking.name}
            ):
                frappe.db.commit()
                results.append({
                    "booking": booking.name,
                    "action": "already_reviewed",
                })
                continue

            customer = frappe.db.get_value(
                "Booking", booking.name, "customer"
            )

            if not customer or customer == "Guest":
                frappe.db.commit()
                continue

            user = frappe.db.get_value(
                "User",
                customer,
                ["full_name", "enabled"],
                as_dict=True,
            )

            if not user or not user.enabled:
                frappe.db.commit()
                continue

            property_title = frappe.db.get_value(
                "Property Listing",
                booking.property,
                "listing_title",
            ) or booking.property

            query = urlencode({
                "section": "reviews",
                "booking": booking.name,
            })

            context = {
                "guest_name": user.full_name or customer,
                "property_title": property_title,
                "booking_name": booking.name,
                "review_url": frappe.utils.get_url(
                    "/user?" + query
                ),
            }

            message = frappe.render_template(template, context)

            # Default sendmail behaviour queues the email.
            frappe.sendmail(
                recipients=[customer],
                subject="Hope you enjoyed your WaterBNB stay!",
                message=message,
            )

            # Mark only after sendmail returns successfully.
            frappe.db.set_value(
                "Booking",
                booking.name,
                {
                    "review_invitation_sent": 1,
                    "review_invitation_sent_on": now,
                },
                update_modified=False,
            )

            frappe.db.commit()

            results.append({
                "booking": booking.name,
                "action": "completed_and_invitation_queued",
                "recipient": customer,
            })

        except Exception:
            frappe.db.rollback()
            frappe.log_error(
                frappe.get_traceback(),
                f"Post-stay invitation failed: {booking.name}",
            )
            results.append({
                "booking": booking.name,
                "action": "failed",
            })

    return results
