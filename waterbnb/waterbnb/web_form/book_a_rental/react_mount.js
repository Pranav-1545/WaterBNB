frappe.ready(function () {
    const form = frappe.web_form;
    const page = document.querySelector(".web-form-container");

    if (!page) {
        console.error("WaterBNB: Web Form container not found");
        return;
    }

    // Prevent mounting twice
    if (document.getElementById("waterbnb-booking-react")) {
        return;
    }

    // Hide the original Frappe form UI
    const originalForm = document.querySelector("form.web-form");

    if (originalForm) {
        originalForm.style.display = "none";
    }

    // Hide the original form's surrounding UI
    const formWrapper = document.querySelector(".web-form-wrapper");

    if (formWrapper) {
        formWrapper.style.display = "none";
    }

    // React mount point
    const mount = document.createElement("div");
    mount.id = "waterbnb-booking-react";

    page.appendChild(mount);

    // Load React CSS
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/assets/waterbnb/booking/assets/booking.css";

    document.head.appendChild(css);

    // Load React bundle
    const script = document.createElement("script");
    script.src = "/assets/waterbnb/booking/assets/booking.js";
    script.type = "module";

    script.onerror = function () {
        console.error("WaterBNB: React booking bundle failed to load");
    };

    document.body.appendChild(script);
});
