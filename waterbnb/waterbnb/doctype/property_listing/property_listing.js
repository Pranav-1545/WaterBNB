// Copyright (c) 2026, Prnv and contributors
// For license information, please see license.txt

frappe.ui.form.on("Property Listing", {
    setup(frm) {
        // Filter City based on selected State
        frm.set_query("city", function () {
            return {
                filters: {
                state: frm.doc.state || "__no_state_selected__",
                is_active: 1
                }
            };
        });
    },

    refresh(frm) {
    toggle_custom_booking_arrangement(frm);

    if (!frm.is_new()) {
        const approval = frm.doc.approve || "Pending";
        const status = frm.doc.status || "Draft";

        frm.add_custom_button("Approved", () => {
            frm.set_value("approve", "Approved");
            frm.save();
        }, `Approval: ${approval}`);

        frm.add_custom_button("Rejected", () => {
            frm.set_value("approve", "Rejected");
            frm.save();
        }, `Approval: ${approval}`);

        frm.add_custom_button("Published", () => {
            frm.set_value("status", "Published");
            frm.set_value("is_published", 1);
            frm.save();
        }, `Status: ${status}`);

        frm.add_custom_button("Unpublished", () => {
            frm.set_value("status", "Unpublished");
            frm.set_value("is_published", 0);
            frm.save();
        }, `Status: ${status}`);
    }
},

    state(frm) {
        // Clear City whenever State changes
        frm.set_value("city", "");
        frm.set_value("custom_city", "");
        frm.set_value("use_custom_city", 0);
    },

    booking_arrangement(frm) {
        // Activate custom input when "Other" is selected
        if (frm.doc.booking_arrangement === "Other") {
            frm.set_value("use_custom_booking_arrangement", 1);
        } else {
            frm.set_value("use_custom_booking_arrangement", 0);
            frm.set_value("custom_booking_arrangement", "");
        }

        // Manually control field visibility
        toggle_custom_booking_arrangement(frm);
    }
});

function toggle_custom_booking_arrangement(frm) {
    const show_custom = frm.doc.booking_arrangement === "Other";

    if (show_custom) {
        frm.fields_dict.custom_booking_arrangement.$wrapper.show();
    } else {
        frm.fields_dict.custom_booking_arrangement.$wrapper.hide();
    }
}