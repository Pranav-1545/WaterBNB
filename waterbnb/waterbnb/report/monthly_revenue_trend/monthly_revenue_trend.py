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
            "label": _("Month"),
            "fieldname": "month",
            "fieldtype": "Data",
            "width": 150,
        },
        {
            "label": _("Total Bookings"),
            "fieldname": "booking_count",
            "fieldtype": "Int",
            "width": 150,
        },
        {
            "label": _("Total Revenue"),
            "fieldname": "total_revenue",
            "fieldtype": "Currency",
            "width": 180,
        },
    ]


def get_data():
    return frappe.db.sql(
        """
        SELECT
            DATE_FORMAT(check_in, '%Y-%m') AS month,
            COUNT(name) AS booking_count,
            SUM(total_amount) AS total_revenue
        FROM `tabBooking`
        WHERE
            check_in IS NOT NULL
            AND status IN ('Approved', 'Completed')
        GROUP BY DATE_FORMAT(check_in, '%Y-%m')
        ORDER BY month ASC
        """,
        as_dict=True,
    )


def get_chart_data(data):
    return {
        "data": {
            "labels": [row["month"] for row in data],
            "datasets": [
                {
                    "name": _("Revenue"),
                    "values": [row["total_revenue"] or 0 for row in data],
                }
            ],
        },
        "type": "line",
        "colors": ["#21A889"],
        "axisOptions": {
            "xAxisMode": "tick",
            "yAxisMode": "tick",
            "xIsSeries": 1,
        },
    }