// Copyright (c) 2026, Prnv and contributors
// For license information, please see license.txt


frappe.ui.form.on("Booking", {

    refresh(frm) {
    render_availability_calendar(frm);
    add_booking_actions(frm);
},

    property(frm) {
        frm.set_value("check_in", "");
        frm.set_value("check_out", "");
        render_availability_calendar(frm);
    }

});
function add_booking_actions(frm) {

    if (frm.is_new()) return;

    const status = frm.doc.status;

    async function update_status(new_status) {

        frappe.confirm(
            `Are you sure you want to change this booking status to ${new_status}?`,
            async () => {

                await frm.set_value("status", new_status);
                await frm.save();

                frappe.show_alert({
                    message: `Booking ${new_status}`,
                    indicator: "green"
                });
            }
        );
    }

    if (status === "Pending") {

        frm.add_custom_button("Approve", () => {
            update_status("Approved");
        }, "Actions");

        frm.add_custom_button("Reject", () => {
            update_status("Rejected");
        }, "Actions");

        frm.add_custom_button("Cancel", () => {
            update_status("Cancelled");
        }, "Actions");

    } else if (status === "Approved") {

        frm.add_custom_button("Complete", () => {
            update_status("Completed");
        }, "Actions");

        frm.add_custom_button("Cancel", () => {
            update_status("Cancelled");
        }, "Actions");

    }

}

async function render_availability_calendar(frm) {

    const wrapper = frm.fields_dict.availability_calendar.$wrapper;

    if (!frm.doc.property) {
        wrapper.html(`
            <div style="padding:15px;color:var(--text-muted)">
                Select a property to view availability.
            </div>
        `);
        return;
    }

    wrapper.html("Loading availability...");

    try {

        let filters = {
            property: frm.doc.property,
            status: ["in", ["Pending", "Approved"]]
        };

        if (!frm.doc.__islocal && frm.doc.name) {
            filters.name = ["!=", frm.doc.name];
        }

        const bookings = await frappe.db.get_list("Booking", {
            filters: filters,
            fields: ["name", "check_in", "check_out", "status"],
            limit: 0
        });

        let currentMonth = new Date();
        currentMonth.setDate(1);

        let selectedStart = frm.doc.check_in || null;
        let selectedEnd = frm.doc.check_out || null;

        function dateString(date) {
            return [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");
        }

        function isOccupied(date, status) {
            return bookings.some(b =>
                b.status === status &&
                date >= b.check_in &&
                date < b.check_out
            );
        }

        function hasApprovedConflict(start, end) {
            return bookings.some(b =>
                b.status === "Approved" &&
                start < b.check_out &&
                end > b.check_in
            );
        }

        function hasPendingConflict(start, end) {
            return bookings.some(b =>
                b.status === "Pending" &&
                start < b.check_out &&
                end > b.check_in
            );
        }

        function render() {

            const year = currentMonth.getFullYear();
            const month = currentMonth.getMonth();

            const firstDay = new Date(year, month, 1);
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const offset = (firstDay.getDay() + 6) % 7;

            let html = `
                <style>
                    .wb-calendar {
                        max-width: 600px;
                        padding: 12px;
                        border: 1px solid var(--border-color);
                        border-radius: 10px;
                    }

                    .wb-calendar-grid {
                        display: grid;
                        grid-template-columns: repeat(7, 1fr);
                        gap: 5px;
                    }

                    .wb-calendar-day {
                        min-height: 42px;
                        border: none !important;
                        border-radius: 7px;
                        background: var(--control-bg);
                        color: var(--text-color);
                        cursor: pointer;
                        box-shadow: none !important;
                    }

                    .wb-calendar-day:hover {
                        background: var(--border-color);
                    }

                    .wb-pending {
                        background: #FCE8A6 !important;
                        color: #594719 !important;
                    }

                    .wb-approved {
                        background: #444444 !important;
                        color: #FFFFFF !important;
                        cursor: not-allowed;
                    }

                    .wb-calendar-day:disabled {
                        opacity: 1;
                    }
                </style>

                <div class="wb-calendar">

                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px">

                        <button class="btn btn-default btn-sm wb-prev">
                            ‹
                        </button>

                        <strong>
                            ${firstDay.toLocaleString("en-IN", {
                                month: "long",
                                year: "numeric"
                            })}
                        </strong>

                        <button class="btn btn-default btn-sm wb-next">
                            ›
                        </button>

                    </div>

                    <div class="wb-calendar-grid" style="margin-bottom:8px">
                        ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
                            .map(d => `<strong style="text-align:center">${d}</strong>`)
                            .join("")}
                    </div>

                    <div class="wb-calendar-grid">
            `;

            for (let i = 0; i < offset; i++) {
                html += `<div></div>`;
            }

            for (let day = 1; day <= daysInMonth; day++) {

                const date = dateString(new Date(year, month, day));

                const approved = isOccupied(date, "Approved");
                const pending = isOccupied(date, "Pending");

                let classes = "wb-calendar-day";

                if (approved) {
                    classes += " wb-approved";
                } else if (pending) {
                    classes += " wb-pending";
                }

                const title = approved
                    ? "Booked / Unavailable"
                    : pending
                    ? "Requested — awaiting confirmation"
                    : "Available";

                html += `
                    <button
                        class="${classes}"
                        data-date="${date}"
                        title="${title}"
                        ${approved ? "disabled" : ""}>
                        ${day}
                    </button>
                `;
            }

            html += `
                    </div>

                    <div style="display:flex;gap:15px;flex-wrap:wrap;margin-top:15px;font-size:12px">

                        <span>⬜ Available</span>
                        <span>🟨 Requested — awaiting confirmation</span>
                        <span>⬛ Booked / Unavailable</span>

                    </div>

                </div>
            `;

            wrapper.html(html);
        }

        wrapper.off("click.wbcalendar");

        wrapper.on("click.wbcalendar", ".wb-prev", function () {
            currentMonth.setMonth(currentMonth.getMonth() - 1);
            render();
        });

        wrapper.on("click.wbcalendar", ".wb-next", function () {
            currentMonth.setMonth(currentMonth.getMonth() + 1);
            render();
        });

        wrapper.on("click.wbcalendar", ".wb-calendar-day", async function () {

            const date = $(this).attr("data-date");

            if (!selectedStart || selectedEnd || date <= selectedStart) {

                selectedStart = date;
                selectedEnd = null;

                await frm.set_value("check_in", date);
                await frm.set_value("check_out", "");

            } else {

                if (hasApprovedConflict(selectedStart, date)) {
                    frappe.msgprint(
                        "Your selected dates overlap an approved booking."
                    );
                    return;
                }

                selectedEnd = date;

                await frm.set_value("check_out", date);

                if (hasPendingConflict(selectedStart, selectedEnd)) {
                    frappe.show_alert({
                        message: "Some dates have requests awaiting confirmation.",
                        indicator: "orange"
                    });
                }
            }

            render();
        });

        render();

    } catch (error) {

        console.error(error);

        wrapper.html(`
            <div class="text-danger" style="padding:15px">
                Could not load availability.
            </div>
        `);
    }
}
