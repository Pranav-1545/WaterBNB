# Copyright (c) 2026, Prnv and contributors
# For license information, please see license.txt

import frappe
from frappe import _


def execute(filters=None):
    columns = get_columns()
    data = get_data()

    chart = get_chart_data(data)

    return columns, data, None, chart


def get_columns():
    return [
        {
            "label": _("Property"),
            "fieldname": "property",
            "fieldtype": "Link",
            "options": "Property Listing",
            "width": 250,
        },
        {
            "label": _("Bookings"),
            "fieldname": "booking_count",
            "fieldtype": "Int",
            "width": 120,
        },
        {
            "label": _("Total Revenue"),
            "fieldname": "total_revenue",
            "fieldtype": "Currency",
            "width": 180,
        },
        {
            "label": _("Average Booking Value"),
            "fieldname": "average_booking_value",
            "fieldtype": "Currency",
            "width": 180,
        },
    ]


def get_data():
    bookings = frappe.db.sql(
        """
        SELECT
            property,
            COUNT(name) AS booking_count,
            SUM(total_amount) AS total_revenue,
            AVG(total_amount) AS average_booking_value
        FROM `tabBooking`
        WHERE
            property IS NOT NULL
            AND property != ''
            AND status IN ('Approved', 'Completed')
        GROUP BY property
        ORDER BY total_revenue DESC
        """,
        as_dict=True,
    )

    return bookings


def get_chart_data(data):
    labels = [row.get("property") for row in data]
    values = [row.get("total_revenue") or 0 for row in data]

    return {
        "data": {
            "labels": labels,
            "datasets": [
                {
                    "name": _("Total Revenue"),
                    "values": values,
                }
            ],
        },
        "type": "bar",
        "colors": ["#21A889"],
        "axisOptions": {
            "xAxisMode": "tick",
            "yAxisMode": "tick",
            "xIsSeries": 0,
        },
        "barOptions": {
            "horizontal": True,
        },
    }