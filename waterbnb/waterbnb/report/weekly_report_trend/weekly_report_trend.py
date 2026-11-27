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
            "label": _("Week Starting"),
            "fieldname": "week_start",
            "fieldtype": "Date",
            "width": 160,
        },
        {
            "label": _("Total Bookings"),
            "fieldname": "total_bookings",
            "fieldtype": "Int",
            "width": 140,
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
            DATE_SUB(check_in, INTERVAL WEEKDAY(check_in) DAY) AS week_start,
            COUNT(name) AS total_bookings,
            SUM(total_amount) AS total_revenue
        FROM `tabBooking`
        WHERE
            check_in IS NOT NULL
            AND status IN ('Approved', 'Completed')
        GROUP BY week_start
        ORDER BY week_start ASC
        """,
        as_dict=True,
    )


def get_chart_data(data):
    return {
        "data": {
            "labels": [str(row.get("week_start")) for row in data],
            "datasets": [
                {
                    "name": _("Weekly Revenue"),
                    "values": [row.get("total_revenue") or 0 for row in data],
                }
            ],
        },
        "type": "line",
        "colors": ["#21A889"],
    }