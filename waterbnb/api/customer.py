import frappe
from frappe.utils import today, getdate


def _get_authenticated_customer():
    user = frappe.session.user

    if not user or user == "Guest":
        frappe.throw(
            "Please log in to continue.",
            frappe.PermissionError
        )

    return user


@frappe.whitelist(allow_guest=False)
def get_customer_profile():
    user_id = _get_authenticated_customer()
    user = frappe.get_doc("User", user_id)

    return {
        "email": user.email,
        "full_name": user.full_name,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "mobile_no": user.mobile_no,
        "user_image": user.user_image,
    }


@frappe.whitelist(allow_guest=False)
def get_customer_bookings():
    user = _get_authenticated_customer()
    current_date = getdate(today())

    bookings = frappe.get_all(
        "Booking",
        filters={"customer": user},
        fields=[
            "name",
            "property",
            "number_of_guests",
            "check_in",
            "check_in_time",
            "check_out",
            "check_out_time",
            "price_per_night",
            "total_amount",
            "status",
            "creation",
        ],
        order_by="creation desc",
        limit_page_length=0,
    )

    property_names = list({
        booking.property
        for booking in bookings
        if booking.property
    })

    properties = {}

    if property_names:
        property_rows = frappe.get_all(
            "Property Listing",
            filters={"name": ["in", property_names]},
            fields=[
                "name",
                "listing_title",
                "route",
                "cover_image",
                "city",
            ],
        )

        properties = {
            row.name: row
            for row in property_rows
        }

    for booking in bookings:
        property_data = properties.get(booking.property)

        booking["property_title"] = (
            property_data.listing_title
            if property_data else booking.property
        )
        booking["property_route"] = (
            property_data.route if property_data else None
        )
        booking["cover_image"] = (
            property_data.cover_image if property_data else None
        )
        booking["city"] = (
            property_data.city if property_data else None
        )

    upcoming_count = sum(
        1 for booking in bookings
        if booking.status in ("Pending", "Approved")
        and booking.check_out
        and getdate(booking.check_out) >= current_date
    )

    completed_count = sum(
        1 for booking in bookings
        if booking.status == "Completed"
    )

    return {
        "bookings": bookings,
        "stats": {
            "total_bookings": len(bookings),
            "upcoming_stays": upcoming_count,
            "completed_stays": completed_count,
        },
    }


@frappe.whitelist(allow_guest=False)
def cancel_customer_booking(booking_name):
    user = _get_authenticated_customer()

    if not booking_name:
        frappe.throw("A booking ID is required.")

    booking = frappe.get_doc("Booking", booking_name)

    # Never trust a customer ID supplied by the browser.
    if booking.customer != user:
        frappe.throw(
            "You are not authorized to cancel this booking.",
            frappe.PermissionError
        )

    allowed_transitions = {
        "Pending": ["Cancelled"],
        "Approved": ["Cancelled"],
    }

    if "Cancelled" not in allowed_transitions.get(
        booking.status, []
    ):
        frappe.throw(
            f"A booking with status '{booking.status}' "
            "cannot be cancelled."
        )

    previous_status = booking.status
    booking.status = "Cancelled"
    booking.save(ignore_permissions=True)

    frappe.db.commit()

    return {
        "success": True,
        "booking": booking.name,
        "previous_status": previous_status,
        "status": booking.status,
    }


@frappe.whitelist(allow_guest=False)
def update_customer_profile(first_name, last_name, mobile_no="", email=None):
    user_id = _get_authenticated_customer()
    user = frappe.get_doc("User", user_id)

    first_name = (first_name or "").strip()
    last_name = (last_name or "").strip()
    mobile_no = (mobile_no or "").strip()
    email = (email if email is not None else user.email or "").strip().lower()

    import re

    if not re.fullmatch(r"[^@\\s]+@[^@\\s]+\\.[^@\\s]+", email):
        frappe.throw("Please enter a valid email address.")

    if len(email) > 140:
        frappe.throw("Email address is too long.")

    if email != (user.email or "").strip().lower():
        if user.name == "Administrator" or "System Manager" in frappe.get_roles(user.name):
            frappe.throw(
                "Email changes for administrator accounts must be managed in Frappe Desk."
            )

        if frappe.db.exists("User", {"email": email}):
            frappe.throw("This email address is already in use.")

    if not first_name:
        frappe.throw("First name is required.")

    if len(first_name) > 50 or len(last_name) > 50:
        frappe.throw("Names must be 50 characters or fewer.")

    if len(mobile_no) > 20:
        frappe.throw("Mobile number is too long.")

    user.first_name = first_name
    user.last_name = last_name
    user.mobile_no = mobile_no
    user.email = email
    user.save(ignore_permissions=True)

    return {
        "email": user.email,
        "full_name": user.full_name,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "mobile_no": user.mobile_no,
        "user_image": user.user_image,
    }


@frappe.whitelist(allow_guest=False)
def upload_customer_profile_image(image_data, file_name="profile.png"):
    import base64
    import re

    user_id = _get_authenticated_customer()

    match = re.match(
        r"^data:image/(png|jpeg|jpg|webp);base64,(.+)$",
        image_data or "",
    )

    if not match:
        frappe.throw("Please upload a PNG, JPG or WEBP image.")

    image_bytes = base64.b64decode(match.group(2), validate=True)

    if len(image_bytes) > 2 * 1024 * 1024:
        frappe.throw("Profile images must be smaller than 2 MB.")

    image_type = match.group(1)
    extension = "jpg" if image_type in ("jpeg", "jpg") else image_type

    # Verify actual file signatures instead of trusting the extension.
    signatures = {
        "png": image_bytes.startswith(b"\x89PNG\r\n\x1a\n"),
        "jpg": image_bytes.startswith(b"\xff\xd8\xff"),
        "webp": (
            len(image_bytes) >= 12
            and image_bytes[:4] == b"RIFF"
            and image_bytes[8:12] == b"WEBP"
        ),
    }

    if not signatures.get(extension):
        frappe.throw("The uploaded file is not a valid image.")

    from frappe.utils.file_manager import save_file

    user = frappe.get_doc("User", user_id)

    safe_name = f"profile-{frappe.generate_hash(length=10)}.{extension}"

    saved_file = save_file(
        safe_name,
        image_bytes,
        "User",
        user_id,
        is_private=0,
    )

    user.user_image = saved_file.file_url
    user.save(ignore_permissions=True)

    return {
        "user_image": user.user_image,
        "full_name": user.full_name,
    }



@frappe.whitelist(allow_guest=False)
def remove_customer_profile_image():
    user_id = _get_authenticated_customer()
    user = frappe.get_doc("User", user_id)

    user.user_image = ""
    user.save(ignore_permissions=True)

    return {
        "success": True,
        "user_image": "",
    }
