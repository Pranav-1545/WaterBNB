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
            "width": 300,
        },
        {
            "label": _("Total Bookings"),
            "fieldname": "booking_count",
            "fieldtype": "Int",
            "width": 150,
        },
    ]


def get_data():
    return frappe.db.sql(
        """
        SELECT
            property,
            COUNT(name) AS booking_count
        FROM `tabBooking`
        WHERE
            property IS NOT NULL
            AND property != ''
            AND status IN ('Approved', 'Completed')
        GROUP BY property
        ORDER BY booking_count DESC
        """,
        as_dict=True,
    )


def get_chart_data(data):
    return {
        "data": {
            "labels": [row["property"] for row in data],
            "datasets": [
                {
                    "name": _("Bookings"),
                    "values": [row["booking_count"] for row in data],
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