import frappe
from frappe.utils import getdate, today, add_days, add_months


def _user():
    user = frappe.session.user
    if not user or user == "Guest":
        frappe.throw("Please log in to continue.", frappe.PermissionError)
    return user


@frappe.whitelist()
def get_pending_reviews():
    user = _user()

    bookings = frappe.get_all(
        "Booking",
        filters={"customer": user, "status": "Completed"},
        fields=["name", "property", "host_user", "check_in", "check_out"],
        order_by="check_out desc",
        limit_page_length=0,
    )

    if not bookings:
        return []

    reviewed = set(
        frappe.get_all(
            "Property Review",
            filters={"booking": ["in", [b.name for b in bookings]]},
            pluck="booking",
            ignore_permissions=True,
        )
    )

    pending = [b for b in bookings if b.name not in reviewed]

    property_ids = list({b.property for b in pending if b.property})
    property_map = {}
    if property_ids:
        rows = frappe.get_all(
            "Property Listing",
            filters={"name": ["in", property_ids]},
            fields=["name", "listing_title", "cover_image", "city"],
        )
        property_map = {r.name: r for r in rows}

    result = []
    for booking in pending:
        p = property_map.get(booking.property)
        result.append({
            **booking,
            "property_title": p.listing_title if p else booking.property,
            "cover_image": p.cover_image if p else None,
            "city": p.city if p else None,
        })
    return result


@frappe.whitelist()
def submit_property_review(booking_name, host_rating,
                           cleanliness_rating, property_condition_rating,
                           review_text=""):
    user = _user()

    booking = frappe.get_doc("Booking", booking_name)

    if booking.customer != user:
        frappe.throw("You cannot review this booking.", frappe.PermissionError)

    if booking.status != "Completed":
        frappe.throw("Only completed stays can be reviewed.")

    if frappe.db.exists("Property Review", {"booking": booking.name}):
        frappe.throw("This booking has already been reviewed.")

    review = frappe.get_doc({
        "doctype": "Property Review",
        "booking": booking.name,
        "host_rating": host_rating,
        "cleanliness_rating": cleanliness_rating,
        "property_condition_rating": property_condition_rating,
        "review_text": (review_text or "").strip()[:2000],
    })
    review.insert(ignore_permissions=True)

    return {
        "success": True,
        "review": review.name,
        "average_rating": review.average_rating,
    }


@frappe.whitelist()
def get_customer_reviews():
    user = _user()
    return frappe.get_all(
        "Property Review",
        filters={"customer": user},
        fields=[
            "name", "booking", "property", "host",
            "host_rating", "cleanliness_rating",
            "property_condition_rating", "average_rating",
            "review_text", "review_date",
        ],
        order_by="review_date desc",
        limit_page_length=0,
        ignore_permissions=True,
    )


def _review_period_dates(period):
    current = getdate(today())

    if period == "week":
        start = add_days(current, -current.weekday())
        end = add_days(start, 6)
    elif period == "month":
        start = current.replace(day=1)
        end = add_days(add_months(start, 1), -1)
    elif period == "year":
        start = current.replace(month=1, day=1)
        end = current.replace(month=12, day=31)
    else:
        frappe.throw("Invalid review period.")

    return start, end


@frappe.whitelist()
def get_host_reviews(period="month"):
    user = _user()
    period = (period or "month").lower()

    start_date, end_date = _review_period_dates(period)

    reviews = frappe.get_all(
        "Property Review",
        filters={
            "host": user,
            "review_date": ["between", [start_date, end_date]],
        },
        fields=[
            "name", "booking", "property", "customer",
            "host_rating", "cleanliness_rating",
            "property_condition_rating", "average_rating",
            "review_text", "review_date",
        ],
        order_by="review_date desc, creation desc",
        limit_page_length=0,
        ignore_permissions=True,
    )

    property_ids = list({r.property for r in reviews if r.property})
    property_map = {}

    if property_ids:
        rows = frappe.get_all(
            "Property Listing",
            filters={"name": ["in", property_ids]},
            fields=["name", "listing_title"],
        )
        property_map = {r.name: r.listing_title for r in rows}

    for review in reviews:
        review["property_title"] = property_map.get(
            review.property, review.property
        )

    count = len(reviews)

    def average(field):
        return round(
            sum(float(r.get(field) or 0) for r in reviews) / count, 2
        ) if count else 0

    return {
        "period": period,
        "start_date": str(start_date),
        "end_date": str(end_date),
        "reviews": reviews,
        "total_reviews": count,
        "average_rating": average("average_rating"),
        "host_average": average("host_rating"),
        "cleanliness_average": average("cleanliness_rating"),
        "property_condition_average": average("property_condition_rating"),
    }
