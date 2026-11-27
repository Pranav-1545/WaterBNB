// Copyright (c) 2026, Prnv and contributors
// For license information, please see license.txt


frappe.ui.form.on("Amenties", {
    refresh(frm) {

        if (frm.is_new()) return;

        if (frm.doc.is_active) {

            frm.add_custom_button("Close", async () => {
                await frm.set_value("is_active", 0);
                await frm.save();
                frm.reload_doc();
            }).addClass("btn-danger");

        } else {

            frm.add_custom_button("Approve", async () => {
                await frm.set_value("is_active", 1);
                await frm.save();
                frm.reload_doc();
            }).addClass("btn-primary");

        }
    }
});
