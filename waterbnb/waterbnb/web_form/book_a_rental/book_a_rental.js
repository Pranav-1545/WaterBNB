
frappe.ready(function () {
    console.log("WaterBNB React Booking Page");

    // ==================================================
    // WATERBNB BOOKING INITIALIZATION
    // ==================================================

    if (window.waterbnbBookingInitialized) {
        console.warn("WaterBNB: Booking page already initialized");
        return;
    }

    window.waterbnbBookingInitialized = true;

    const form = frappe.web_form;

    if (!form) {
        console.error("WaterBNB: Frappe Web Form unavailable");
        window.waterbnbBookingInitialized = false;
        return;
    }

    // ==================================================
    // REACT <-> FRAPPE BRIDGE
    // ==================================================

    window.waterbnbBookingBridge = {
        onSuccess: null,
        isSubmitting: false,

        setFields: async function (values) {
            if (!values || typeof values !== "object") {
                console.error("WaterBNB: Invalid field values");
                return false;
            }

            for (const [field, value] of Object.entries(values)) {
                await Promise.resolve(form.set_value(field, value));
            }

            // Verify that Frappe retained the values before allowing submission.
            const criticalFields = [
                "check_in",
                "check_out",
                "check_in_time",
                "check_out_time"
            ];

            for (const field of criticalFields) {
                const expected = String(values[field] ?? "").trim();
                const actual = String(form.get_value(field) ?? "").trim();

                // Frappe may return Time values with or without seconds.
                const normalize = (value) => {
                    if (/^\\d{2}:\\d{2}$/.test(value)) {
                        return value + ":00";
                    }
                    return value;
                };

                if (normalize(actual) !== normalize(expected)) {
                    console.error("WaterBNB field verification failed:", {
                        field,
                        expected,
                        actual
                    });

                    throw new Error(
                        `Booking ${field.replaceAll("_", " ")} was not saved correctly. Please try again.`
                    );
                }
            }

            console.log("WaterBNB verified booking fields:", {
                check_in: form.get_value("check_in"),
                check_out: form.get_value("check_out"),
                check_in_time: form.get_value("check_in_time"),
                check_out_time: form.get_value("check_out_time")
            });

            return true;
        },

        getValue: function (field) {
            return form.get_value(field);
        },

        submit: function () {
            if (this.isSubmitting) {
                console.warn("WaterBNB: Submission already in progress");
                return false;
            }

            const submitButton = document.querySelector(
                'form.web-form button[type="submit"]'
            );

            if (!submitButton) {
                console.error("WaterBNB: Frappe submit button not found");
                return false;
            }

            this.isSubmitting = true;

            submitButton.click();

            // Reset guard if submission fails to trigger a save.
            window.setTimeout(() => {
                if (this.isSubmitting) {
                    this.isSubmitting = false;
                }
            }, 10000);

            return true;
        }
    };

    // Signal that the bridge is ready.
    window.dispatchEvent(
        new CustomEvent("waterbnb:booking-bridge-ready")
    );

    // ==================================================
    // BOOKING SUCCESS EVENT
    // ==================================================

    if (form.events && typeof form.events.once === "function") {
        form.events.once("after_save", function () {
            console.log("WaterBNB: Booking successfully submitted");

            window.waterbnbBookingBridge.isSubmitting = false;

            // Hide Frappe success interface.
            const successPage = document.querySelector(".success-page");

            if (successPage) {
                successPage.style.display = "none";
            }

            // Hide original Frappe form.
            const webFormContainer = document.querySelector(
                ".web-form-container"
            );

            if (webFormContainer) {
                webFormContainer.style.display = "none";
            }

            // Notify React.
            if (
                typeof window.waterbnbBookingBridge.onSuccess === "function"
            ) {
                window.waterbnbBookingBridge.onSuccess();
            }
        });
    } else {
        console.warn(
            "WaterBNB: Web Form after_save event unavailable"
        );
    }

    // ==================================================
    // HIDE ORIGINAL FRAPPE FORM UI
    // ==================================================

    const hideElement = function (selector) {
        document.querySelectorAll(selector).forEach(function (element) {
            element.style.display = "none";
        });
    };

    hideElement("form.web-form");
    hideElement(".web-form-container");
    hideElement(".page-head");

    // ==================================================
    // REACT MOUNT POINT
    // ==================================================

    let root = document.getElementById("waterbnb-booking-react");

    const mountParent =
        document.querySelector(".page_content") ||
        document.querySelector(".main-section") ||
        document.querySelector(".page-content-wrapper") ||
        document.body;

    if (!root) {
        root = document.createElement("div");
        root.id = "waterbnb-booking-react";

        const pageFooter = mountParent.querySelector(".page-footer");

        if (pageFooter && pageFooter.parentNode === mountParent) {
            mountParent.insertBefore(root, pageFooter);
        } else {
            mountParent.appendChild(root);
        }
    }

    root.style.display = "block";

    // ==================================================
    // REMOVE FRAPPE PAGE SPACING
    // ==================================================

    document.body.style.margin = "0";
    document.body.style.padding = "0";

    const mainSection = document.querySelector(".main-section");

    if (mainSection) {
        mainSection.style.padding = "0";
        mainSection.style.margin = "0";
        mainSection.style.maxWidth = "none";
    }

    // ==================================================
    // LOAD BOOKING CSS
    // ==================================================

    function loadStylesheet(id, href) {
        return new Promise(function (resolve, reject) {
            const existing = document.getElementById(id);

            if (existing) {
                if (existing.sheet) {
                    resolve(existing);
                    return;
                }

                existing.addEventListener("load", function () {
                    resolve(existing);
                }, { once: true });

                existing.addEventListener("error", function () {
                    reject(new Error("Stylesheet failed to load: " + href));
                }, { once: true });

                return;
            }

            const link = document.createElement("link");

            link.id = id;
            link.rel = "stylesheet";
            link.href = href;

            link.onload = function () {
                resolve(link);
            };

            link.onerror = function () {
                reject(new Error("Stylesheet failed to load: " + href));
            };

            document.head.appendChild(link);
        });
    }

    // ==================================================
    // LOAD REACT BOOKING APPLICATION
    // ==================================================

    function loadBookingApplication() {
        if (document.getElementById("waterbnb-react-booking-js")) {
            return;
        }

        const script = document.createElement("script");

        script.id = "waterbnb-react-booking-js";
        script.type = "module";
        script.src = "/assets/waterbnb/booking/assets/booking.js";

        script.onerror = function () {
            console.error(
                "WaterBNB: React booking bundle failed to load"
            );
        };

        document.body.appendChild(script);
    }

    // Load React only after its stylesheet is ready.
    loadStylesheet(
        "waterbnb-react-booking-css",
        "/assets/waterbnb/booking/assets/booking.css"
    )
        .then(function () {
            console.log("WaterBNB: Booking stylesheet loaded");
            loadBookingApplication();
        })
        .catch(function (error) {
            console.error("WaterBNB: Booking stylesheet error", error);

            // Attempt to load the React app anyway.
            loadBookingApplication();
        });
});
