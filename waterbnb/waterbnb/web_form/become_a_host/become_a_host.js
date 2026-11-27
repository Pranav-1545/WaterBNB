frappe.ready(function () {
    // ============================================================
// WATERBNB — BECOME A HOST PAGE THEME
// Clean white + forest green
// ============================================================

if (!document.getElementById("waterbnb-host-form-theme")) {

    const hostTheme = document.createElement("style");

    hostTheme.id = "waterbnb-host-form-theme";

    hostTheme.textContent = `

        /* ===============================
           PAGE BACKGROUND
        =============================== */

        body {
            background: #f7faf8 !important;
            color: #26332b !important;
        }

        .web-form {
            max-width: 950px !important;
            margin: 35px auto !important;
            padding: 35px !important;
            background: #ffffff !important;
            border: 1px solid #e5ece7 !important;
            border-radius: 14px !important;
            box-shadow: 0 3px 18px rgba(25, 60, 40, 0.04) !important;
        }

        .web-form-container,
        .web-form-wrapper {
            background: #f7faf8 !important;
        }

        /* ===============================
           HEADINGS
        =============================== */

        .web-form h1 {
            font-size: 30px !important;
            font-weight: 700 !important;
            color: #174f35 !important;
            letter-spacing: -0.6px !important;
            margin-bottom: 12px !important;
        }

        .web-form h2 {
            color: #174f35 !important;
            font-size: 22px !important;
            font-weight: 650 !important;
        }

        .web-form h3,
        .web-form h4 {
            color: #245d3d !important;
            font-weight: 600 !important;
        }

        .web-form p {
            color: #718078;
            line-height: 1.65;
        }

        /* ===============================
           SECTION HEADERS
        =============================== */

        .web-form .section-head,
        .web-form .form-section-heading {
            padding-bottom: 12px !important;
            margin-top: 30px !important;
            margin-bottom: 20px !important;
            border-bottom: 1px solid #e6eee8 !important;
            color: #205b3a !important;
            font-weight: 600 !important;
        }

        /* ===============================
           FIELD SPACING
        =============================== */

        .web-form .form-group,
        .web-form .field-container,
        .web-form .frappe-control {
            margin-bottom: 22px !important;
        }

        /* ===============================
           LABELS
        =============================== */

        .web-form label,
        .web-form .control-label {
            color: #39483e !important;
            font-weight: 600 !important;
            font-size: 13px !important;
            margin-bottom: 8px !important;
        }

        /* ===============================
           INPUTS
        =============================== */

        .web-form .form-control,
        .web-form input[type="text"],
        .web-form input[type="number"],
        .web-form input[type="email"],
        .web-form textarea,
        .web-form select {
            background: #ffffff !important;
            border: 1px solid #dfe8e2 !important;
            border-radius: 9px !important;
            min-height: 43px !important;
            padding: 10px 12px !important;
            color: #29372e !important;
            font-size: 13px !important;
            box-shadow: none !important;
            transition: border-color 0.15s ease !important;
        }

        .web-form textarea {
            min-height: 110px !important;
        }

        .web-form .form-control:hover,
        .web-form input:hover,
        .web-form textarea:hover,
        .web-form select:hover {
            border-color: #b8d2c1 !important;
        }

        .web-form .form-control:focus,
        .web-form input:focus,
        .web-form textarea:focus,
        .web-form select:focus {
            border-color: #31845a !important;
            outline: none !important;
            box-shadow: 0 0 0 3px rgba(49, 132, 90, 0.08) !important;
        }

        .web-form input::placeholder,
        .web-form textarea::placeholder {
            color: #a0aaa3 !important;
        }

        /* ===============================
           BUTTONS
        =============================== */

        .web-form .btn-primary,
        .web-form button.btn-primary {
            background: #176b45 !important;
            border-color: #176b45 !important;
            color: white !important;
            border-radius: 9px !important;
            padding: 10px 17px !important;
            font-weight: 600 !important;
            transition: background 0.15s ease !important;
            box-shadow: none !important;
        }

        .web-form .btn-primary:hover,
        .web-form button.btn-primary:hover {
            background: #115438 !important;
            border-color: #115438 !important;
        }

        .web-form .btn-default,
        .web-form .btn-secondary {
            background: #ffffff !important;
            border: 1px solid #dce7df !important;
            color: #315d43 !important;
            border-radius: 9px !important;
        }

        .web-form .btn-default:hover {
            background: #f2f8f4 !important;
            border-color: #b9d3c1 !important;
        }

        /* ===============================
           DROPDOWN / AUTOCOMPLETE
        =============================== */

        .awesomplete ul,
        .dropdown-menu {
            background: white !important;
            border: 1px solid #e0e9e3 !important;
            border-radius: 9px !important;
            box-shadow: 0 5px 18px rgba(20, 50, 30, 0.08) !important;
        }

        .awesomplete li:hover,
        .dropdown-menu li:hover {
            background: #f1f8f3 !important;
        }

        /* ===============================
           AMENITY SELECTOR
        =============================== */

        #waterbnb-amenity-selector {
            margin-top: 30px !important;
            padding: 22px !important;
            background: #ffffff !important;
            border: 1px solid #e5ece7 !important;
            border-radius: 12px !important;
        }

        #waterbnb-amenity-selector h4 {
            color: #205b3a !important;
            font-size: 17px !important;
            margin-bottom: 8px !important;
        }

        #waterbnb-amenity-groups h5 {
            color: #34473a !important;
            font-size: 13px !important;
        }

        #waterbnb-amenity-groups button {
            font-size: 12px !important;
        }

        #waterbnb-selected-amenities {
            color: #176b45 !important;
        }

        /* ===============================
           PHOTO UPLOADER
        =============================== */

        #waterbnb-photo-uploader {
            padding: 22px !important;
            background: #ffffff !important;
            border: 1px solid #e5ece7 !important;
            border-radius: 12px !important;
        }

        #waterbnb-photo-uploader h4 {
            color: #205b3a !important;
            font-size: 17px !important;
        }

        #waterbnb-photo-previews > div {
            background: #fafcfb !important;
            border: 1px solid #e4ece6 !important;
            border-radius: 10px !important;
        }

        #waterbnb-photo-previews button {
            border-radius: 7px !important;
        }

        /* ===============================
           LOCATION MAP
        =============================== */

        #waterbnb-location-picker {
            background: #ffffff !important;
            border: 1px solid #e2ebe5 !important;
            border-radius: 12px !important;
            padding: 20px !important;
        }

        #waterbnb-location-picker h4 {
            color: #205b3a !important;
            font-size: 17px !important;
        }

        #waterbnb-location-map {
            border: 1px solid #e1e9e3 !important;
            border-radius: 10px !important;
        }

        /* ===============================
           CUSTOM CITY
        =============================== */

        #waterbnb-city-autocomplete {
            margin-bottom: 18px !important;
        }

        #waterbnb-city-results {
            border: 1px solid #dfe8e2 !important;
            border-radius: 9px !important;
            box-shadow: 0 5px 15px rgba(25, 60, 40, 0.07) !important;
            overflow: hidden !important;
        }

        .waterbnb-city-option:hover {
            background: #f1f8f3 !important;
        }

        /* ===============================
           FORM FOOTER
        =============================== */

        .web-form-footer {
            margin-top: 30px !important;
            padding-top: 20px !important;
            border-top: 1px solid #e7eee9 !important;
        }

        /* ===============================
           MOBILE
        =============================== */

        @media (max-width: 768px) {

            .web-form {
                margin: 12px !important;
                padding: 20px !important;
                border-radius: 12px !important;
            }

            .web-form h1 {
                font-size: 24px !important;
            }

            #waterbnb-amenity-selector,
            #waterbnb-photo-uploader,
            #waterbnb-location-picker {
                padding: 16px !important;
            }
        }

    `;

    document.head.appendChild(hostTheme);
}

    console.log("WaterBNB photo uploader initialized");

    let selectedPhotos = [];
    let uploading = false;

    const webForm = frappe.web_form;

        // --------------------------------------------------
    // STATE -> CITY FUZZY AUTOCOMPLETE
    // --------------------------------------------------

    const stateField = webForm.fields_dict.state;
    const cityField = webForm.fields_dict.city;

    if (stateField && cityField) {

        const cityWrapper = cityField.$wrapper;

        // Hide the original City Link control visually.
        // It remains active in the Web Form and stores the selected City document.
        cityWrapper.hide();

        // Create our custom city autocomplete UI.
        const cityAutocomplete = $(`
            <div id="waterbnb-city-autocomplete"
                 style="position:relative; margin-bottom:15px;">

                <label class="control-label">
                    City
                </label>

                <input type="text"
                       id="waterbnb-city-search"
                       class="form-control"
                       placeholder="Select a state first"
                       autocomplete="off"
                       disabled>

                <div id="waterbnb-city-results"
                     style="
                        position:absolute;
                        top:100%;
                        left:0;
                        right:0;
                        z-index:1000;
                        background:white;
                        border:1px solid #d1d8dd;
                        border-radius:6px;
                        max-height:250px;
                        overflow-y:auto;
                        display:none;
                        box-shadow:0 4px 12px rgba(0,0,0,0.12);
                     ">
                </div>

                <small class="text-muted"
                       id="waterbnb-city-status">
                </small>

            </div>
        `);

        // Insert our custom control where the original City field was.
        cityWrapper.before(cityAutocomplete);

        const cityInput = cityAutocomplete.find("#waterbnb-city-search");
        const cityResults = cityAutocomplete.find("#waterbnb-city-results");
        const cityStatus = cityAutocomplete.find("#waterbnb-city-status");
        // --------------------------------------------------
// MANUAL CITY FALLBACK
// --------------------------------------------------

const customCityField = webForm.fields_dict.custom_city;

let usingCustomCity = false;

// Hide the custom City field initially.
if (customCityField && customCityField.$wrapper) {
    customCityField.$wrapper.hide();
}

// Add the fallback link beneath the City search.
const cityFallbackLink = $(`
    <div style="margin-top:5px;margin-bottom:10px;">
        <a href="#" id="waterbnb-add-city-manually"
           style="font-size:13px;">
            Can't find your city? Add it manually
        </a>
    </div>
`);

cityAutocomplete.append(cityFallbackLink);

const cityFallbackAnchor = cityFallbackLink.find("a");

function switchToCustomCity() {
    usingCustomCity = true;

    // Clear any selected master City.
    selectedCity = null;
    webForm.set_value("city", "");

    // Enable backend custom-city mode.
    webForm.set_value("use_custom_city", 1);

    // Hide autocomplete controls.
    cityInput.hide();
    cityResults.hide().empty();
    cityStatus.hide();

    // Show manual City field.
    if (customCityField && customCityField.$wrapper) {
    customCityField.$wrapper
        .removeClass("hide-control")
        .css("display", "block");
}

    cityFallbackAnchor.text("Use city search instead");
}

function switchToCitySearch() {
    usingCustomCity = false;

    // Disable backend custom-city mode.
    webForm.set_value("use_custom_city", 0);
    webForm.set_value("custom_city", "");

    if (customCityField && customCityField.$wrapper) {
    customCityField.$wrapper
        .addClass("hide-control")
        .hide();
}

    cityInput.show();
    cityStatus.show();

    // Restore the correct state-dependent behavior.
    const selectedState = webForm.get_value("state");

    cityInput.prop("disabled", !selectedState);
    cityInput.attr(
        "placeholder",
        selectedState
            ? "Search for your city..."
            : "Select a state first"
    );

    cityFallbackAnchor.text("Can't find your city? Add it manually");
}

cityFallbackAnchor.on("click", function (event) {
    event.preventDefault();

    if (usingCustomCity) {
        switchToCitySearch();
    } else {
        switchToCustomCity();
    }
});

        let debounceTimer = null;
        let requestId = 0;
        let selectedCity = null;

        function closeResults() {
            cityResults.hide().empty();
        }

        function resetCity() {
            selectedCity = null;

            cityInput.val("");

            webForm.set_value("city", "");

            closeResults();
            cityStatus.text("");
        }

        function createResult(city) {

            const item = $(`
                <div class="waterbnb-city-option"
                     style="
                        padding:10px 12px;
                        cursor:pointer;
                        border-bottom:1px solid #f0f0f0;
                     ">
                    ${frappe.utils.escape_html(city.city_name)}
                </div>
            `);

            item.on("mouseenter", function () {
                $(this).css("background", "#f5f5f5");
            });

            item.on("mouseleave", function () {
                $(this).css("background", "white");
            });

            item.on("mousedown", function (event) {
                event.preventDefault();

                selectedCity = city;

                cityInput.val(city.city_name);

                // Store the actual City document name in the Link field.
                webForm.set_value("city", city.name);

                cityStatus.text("");
                closeResults();
            });

            return item;
        }

        function searchCities(searchText) {

            const selectedState = webForm.get_value("state");

            if (!selectedState || !searchText) {
                closeResults();
                return;
            }

            const currentRequest = ++requestId;

            cityStatus.text("Searching...");
            closeResults();

            frappe.call({
                method: "waterbnb.api.city_search.search_cities",
                args: {
                    state: selectedState,
                    search_text: searchText,
                    limit: 10
                },

                callback: function (response) {

                    // Ignore stale responses from older requests.
                    if (currentRequest !== requestId) {
                        return;
                    }

                    const cities = response.message || [];

                    cityStatus.text("");

                    if (!cities.length) {
                        cityStatus.text("No matching cities found.");
                        closeResults();
                        return;
                    }

                    cityResults.empty();

                    cities.forEach(function (city) {
                        cityResults.append(createResult(city));
                    });

                    cityResults.show();
                },

                error: function () {

                    if (currentRequest !== requestId) {
                        return;
                    }

                    cityStatus.text("Unable to search cities.");
                    closeResults();
                }
            });
        }

        // Enable City only after selecting a State.
function updateCityState() {

    const selectedState = webForm.get_value("state");

    clearTimeout(debounceTimer);

    requestId++;

    // If the State changes, reset manual City mode too.
    if (usingCustomCity) {
        switchToCitySearch();
    }

    resetCity();

    if (selectedState) {
        cityInput.prop("disabled", false);
        cityInput.attr("placeholder", "Search for your city...");
    } else {
        cityInput.prop("disabled", true);
        cityInput.attr("placeholder", "Select a state first");
    }
}

        // Search only after the user types.
        cityInput.on("input", function () {

            const searchText = $(this).val().trim();

            selectedCity = null;

            // Clear the underlying Link field until a result is selected.
            webForm.set_value("city", "");

            closeResults();

            clearTimeout(debounceTimer);

            if (searchText.length < 2) {
                cityStatus.text(
                    searchText.length === 1
                        ? "Type at least 2 characters."
                        : ""
                );
                return;
            }

            debounceTimer = setTimeout(function () {
                searchCities(searchText);
            }, 350);
        });

        // Reset City whenever State changes.
        webForm.on("state", updateCityState);

        // Close dropdown when clicking outside.
        $(document).on(
            "click.waterbnb_city_autocomplete",
            function (event) {

                if (!cityAutocomplete.is(event.target) &&
                    cityAutocomplete.has(event.target).length === 0) {

                    closeResults();
                }
            }
        );

        // Initial state.
        updateCityState();

        console.log(
            "WaterBNB: Custom State -> City fuzzy autocomplete initialized."
        );
    }
    // --------------------------------------------------
// CUSTOM BOOKING ARRANGEMENT - "OTHERS" OPTION
// --------------------------------------------------

const bookingField = webForm.fields_dict.booking_arrangement;
const customBookingField = webForm.fields_dict.custom_booking_arrangement;

function toggleCustomBookingArrangement() {

    const selectedArrangement =
        webForm.get_value("booking_arrangement");

    const isOthers = selectedArrangement === "Others";

    // Update backend flag.
    webForm.set_value(
        "use_custom_booking_arrangement",
        isOthers ? 1 : 0
    );

    if (customBookingField && customBookingField.$wrapper) {

        if (isOthers) {

            // Reveal custom Data field.
            customBookingField.$wrapper
                .removeClass("hide-control")
                .css("display", "block");

        } else {

            // Hide and clear custom Data field.
            customBookingField.$wrapper
                .addClass("hide-control")
                .hide();

            webForm.set_value(
                "custom_booking_arrangement",
                ""
            );
        }
    }
}

// Listen for Booking Arrangement changes.
webForm.on(
    "booking_arrangement",
    toggleCustomBookingArrangement
);

// Initialize on page load.
toggleCustomBookingArrangement();


    // --------------------------------------------------
    // AUTHENTICATION GATE
    // --------------------------------------------------
    // Browsing is public, but submitting a host listing requires an account.
    // Preserve the exact form URL so login/signup resumes this action.
    if (frappe.session && frappe.session.user === "Guest") {
        const intendedUrl = window.location.pathname +
            window.location.search + window.location.hash;
        window.location.replace(
            "/account?redirect-to=" + encodeURIComponent(intendedUrl)
        );
        return;
    }

    // --------------------------------------------------
    // SUCCESSFUL HOST LISTING SUBMISSION
    // --------------------------------------------------
    // Route to the host portal only after Frappe confirms the save succeeded.
    webForm.after_save = function () {
        frappe.show_alert({
            message: "Your property has been submitted successfully.",
            indicator: "green"
        }, 5);

        window.setTimeout(function () {
            window.location.assign("/host");
        }, 900);
    };


    // =========================================================
    // EXISTING PROPERTY PHOTO UPLOADER (PRESERVED)
    // =========================================================

    const uploader = $(`
        <div id="waterbnb-photo-uploader" style="margin:25px 0;">

            <h4>Property Photos</h4>

            <p class="text-muted">
                Select multiple photos. The first image will be the cover.
                Maximum size: 5 MB per image.
            </p>

            <input type="file"
                   id="waterbnb-photo-input"
                   accept="image/jpeg,image/png,image/webp"
                   multiple
                   hidden>

            <button type="button"
                    class="btn btn-primary"
                    id="waterbnb-attach-images">
                <i class="fa fa-image"></i> Attach Images
            </button>

            <div id="waterbnb-photo-previews"
                 style="margin-top:20px;"></div>

            <p id="waterbnb-upload-status"
               class="text-muted"
               style="margin-top:10px;">
                No images selected.
            </p>

        </div>
    `);

    const footer = $(".web-form-footer");

    if (footer.length) {
        footer.before(uploader);
    } else {
        $(".web-form").append(uploader);
    }

    const fileInput = uploader.find("#waterbnb-photo-input");

    // OPEN FILE PICKER
    uploader.find("#waterbnb-attach-images").on("click", function () {
        if (!uploading) fileInput.trigger("click");
    });

    // UPLOAD ONE IMAGE
    async function uploadImage(file) {

        const formData = new FormData();

        formData.append("file", file, file.name);
        formData.append("is_private", "0");

        const response = await fetch("/api/method/upload_file", {
            method: "POST",
            headers: {
                "X-Frappe-CSRF-Token": frappe.csrf_token
            },
            body: formData,
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || result.exc || !result.message?.file_url) {
            throw new Error(
                result.message || "Upload failed for " + file.name
            );
        }

        return result.message.file_url;
    }

    // UPDATE HIDDEN WEB FORM FIELD
    async function updateHiddenField() {

        const photos = selectedPhotos.map((photo, index) => ({
            image: photo.file_url,
            caption: "",
            is_cover: index === 0 ? 1 : 0,
            display_order: index + 1
        }));

        await webForm.set_value(
            "uploaded_photo_json",
            JSON.stringify(photos)
        );

        console.log("Uploaded photos saved to hidden field:", photos);
    }

    // RENDER PREVIEWS
    function renderPreviews() {

        const container = uploader.find("#waterbnb-photo-previews");
        container.empty();

        selectedPhotos.forEach(function (photo, index) {

            const card = $(`
                <div style="
                    display:flex;
                    align-items:center;
                    gap:15px;
                    padding:12px;
                    margin-bottom:10px;
                    border:1px solid #ddd;
                    border-radius:8px;
                ">

                    <img style="
                        width:100px;
                        height:80px;
                        object-fit:cover;
                        border-radius:6px;
                    ">

                    <div style="flex:1;">
                        <strong class="photo-name"></strong>
                        <div class="photo-status text-muted"
                             style="font-size:12px;"></div>
                    </div>

                    <button type="button"
                            class="btn btn-default btn-sm remove-photo">
                        Remove
                    </button>

                </div>
            `);

            card.find("img").attr("src", photo.preview);
            card.find(".photo-name").text(photo.file.name);

            card.find(".photo-status").text(
                photo.file_url
                    ? (index === 0 ? "Uploaded · Cover photo" : "Uploaded")
                    : "Uploading..."
            );

            card.find(".remove-photo").on("click", async function () {

                if (uploading) return;

                URL.revokeObjectURL(photo.preview);

                selectedPhotos.splice(index, 1);

                await updateHiddenField();
                renderPreviews();
            });

            container.append(card);
        });

        const uploadedCount = selectedPhotos.filter(
            photo => photo.file_url
        ).length;

        uploader.find("#waterbnb-upload-status").text(
            uploadedCount + " of " + selectedPhotos.length +
            " image(s) uploaded."
        );
    }

    // SELECT AND UPLOAD IMAGES IMMEDIATELY
    fileInput.on("change", async function () {

        const files = Array.from(this.files);
        this.value = "";

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        const newPhotos = [];

        files.forEach(function (file) {

            if (!allowedTypes.includes(file.type)) {
                frappe.msgprint(file.name + " is not a supported image.");
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                frappe.msgprint(file.name + " exceeds 5 MB.");
                return;
            }

            if (selectedPhotos.some(
                photo => photo.file.name === file.name &&
                         photo.file.size === file.size
            )) {
                return;
            }

            if (selectedPhotos.length + newPhotos.length >= 20) {
                frappe.msgprint("Maximum 20 images allowed.");
                return;
            }

            newPhotos.push({
                file: file,
                preview: URL.createObjectURL(file),
                file_url: null
            });
        });

        selectedPhotos.push(...newPhotos);

        if (!newPhotos.length) return;

        uploading = true;
        uploader.find("#waterbnb-attach-images").prop("disabled", true);

        try {

            for (const photo of newPhotos) {

                uploader.find("#waterbnb-upload-status").text(
                    "Uploading " + photo.file.name + "..."
                );

                photo.file_url = await uploadImage(photo.file);
            }

            await updateHiddenField();

            frappe.show_alert({
                message: newPhotos.length + " image(s) uploaded successfully.",
                indicator: "green"
            });

        } catch (error) {

            console.error("WaterBNB upload error:", error);

            frappe.msgprint("Image upload failed: " + error.message);

        } finally {

            uploading = false;
            uploader.find("#waterbnb-attach-images").prop("disabled", false);

            renderPreviews();
        }
    });

    // =========================================================
// WATERBNB PROPERTY LOCATION PICKER
// =========================================================

if (!document.querySelector('link[data-waterbnb-leaflet="1"]')) {
    const leafletCSS = document.createElement("link");
    leafletCSS.rel = "stylesheet";
    leafletCSS.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    leafletCSS.dataset.waterbnbLeaflet = "1";
    document.head.appendChild(leafletCSS);
}

function loadLeaflet() {
    return new Promise((resolve, reject) => {
        if (window.L) {
            resolve();
            return;
        }

        const existingScript = document.querySelector(
            'script[data-waterbnb-leaflet="1"]'
        );

        if (existingScript) {
            existingScript.addEventListener("load", resolve, { once: true });
            existingScript.addEventListener("error", reject, { once: true });
            return;
        }

        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.dataset.waterbnbLeaflet = "1";
        script.onload = resolve;
        script.onerror = () => reject(new Error("Leaflet failed to load."));
        document.head.appendChild(script);
    });
}

// ---------------------------------------------------------
// MAP UI
// ---------------------------------------------------------

const locationMapUI = $(`
    <div id="waterbnb-location-picker" style="
        margin:20px 0;
        padding:18px;
        border:1px solid #e5e7eb;
        border-radius:12px;
        background:#fff;
        display:none;
    ">

        <div style="margin-bottom:14px;">
            <h4 style="margin:0 0 5px;">Choose your property's location</h4>
            <p class="text-muted" style="margin:0;">
                Search for an address or click the map to place your property marker.
                You can drag the marker to fine-tune its position.
            </p>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
            <input type="text"
                   id="waterbnb-location-search"
                   class="form-control"
                   placeholder="Search address, area or landmark..."
                   style="flex:1;min-width:200px;">

            <button type="button"
                    id="waterbnb-location-search-btn"
                    class="btn btn-primary">
                <i class="fa fa-search"></i> Search
            </button>
        </div>

        <div id="waterbnb-location-map"
             style="
                width:100%;
                height:400px;
                border-radius:9px;
                overflow:hidden;
                background:#e5e7eb;
             ">
        </div>

        <div id="waterbnb-location-status"
             class="text-muted"
             style="margin-top:12px;font-size:13px;">
        </div>

    </div>
`);

const addressField = webForm.fields_dict.address;

if (addressField && addressField.$wrapper) {
    addressField.$wrapper.before(locationMapUI);
}

const locationStatus =
    locationMapUI.find("#waterbnb-location-status");

let propertyMap = null;
let propertyMarker = null;
let mapInitialized = false;
let reverseGeocodeTimer = null;

function setLocationStatus(message, isError = false) {
    locationStatus
        .text(message)
        .css("color", isError ? "#dc3545" : "#6c757d");
}

// ---------------------------------------------------------
// LOCATION FIELDS
// ---------------------------------------------------------

function saveCoordinates(lat, lng) {
    if (webForm.fields_dict.latitude) {
        webForm.set_value("latitude", Number(lat.toFixed(7)));
    }

    if (webForm.fields_dict.longitude) {
        webForm.set_value("longitude", Number(lng.toFixed(7)));
    }
}

async function fillLocationFields(lat, lng, data) {

    const addr = data.address || {};

    const cityName =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.county ||
        addr.state_district ||
        "";

    const stateName =
        addr.state ||
        "";

    const locality =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.residential ||
        addr.city_district ||
        "";

    const updates = {
        latitude: Number(lat.toFixed(7)),
        longitude: Number(lng.toFixed(7)),
        address: data.display_name || "",
        locality: locality
    };

    // Set regular editable fields if they exist.
    for (const [fieldname, value] of Object.entries(updates)) {
        if (webForm.fields_dict[fieldname]) {
            await webForm.set_value(fieldname, value);
        }
    }

    // City Link field handling:
    // Match the fetched city against the selected state's city records.
    if (webForm.fields_dict.city && cityName) {

        const selectedState = webForm.get_value("state");

        if (selectedState) {

            try {

                const cityResponse = await frappe.call({
                    method: "waterbnb.api.city_search.search_cities",
                    args: {
                        state: selectedState,
                        search_text: cityName,
                        limit: 10
                    }
                });

                const cityList = cityResponse.message || [];

                const exactCity = cityList.find(city =>
                    city.city_name.toLowerCase() === cityName.toLowerCase()
                );

                if (exactCity) {
                    await webForm.set_value("city", exactCity.name);
                } else {
                    // If no exact city match, allow manual city entry.
                    if (webForm.fields_dict.custom_city) {
                        await webForm.set_value("use_custom_city", 1);
                        await webForm.set_value("custom_city", cityName);

                        webForm.fields_dict.custom_city.$wrapper
                            .removeClass("hide-control")
                            .show();
                    }
                }

            } catch (error) {
                console.warn("City matching failed:", error);
            }
        }
    }

    // Match state by its name if a State Link field exists.
    if (webForm.fields_dict.state && stateName) {

        try {

            const stateResponse = await frappe.call({
                method: "frappe.client.get_list",
                args: {
                    doctype: "State",
                    fields: ["name", "state_name"],
                    filters: {
                        state_name: stateName
                    },
                    limit_page_length: 10
                }
            });

            const states = stateResponse.message || [];

            if (states.length) {
                await webForm.set_value("state", states[0].name);
            }

        } catch (error) {
            console.warn("State matching failed:", error);
        }
    }

    setLocationStatus(
        "Location selected successfully. You can move the pin or edit the address manually."
    );
}

// ---------------------------------------------------------
// REVERSE GEOCODING
// ---------------------------------------------------------

async function reverseGeocode(lat, lng) {

    setLocationStatus("Finding address...");

    try {

        const url =
            "https://nominatim.openstreetmap.org/reverse" +
            "?format=jsonv2&addressdetails=1" +
            "&lat=" + encodeURIComponent(lat) +
            "&lon=" + encodeURIComponent(lng);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Reverse geocoding failed.");
        }

        const data = await response.json();

        if (!data || !data.address) {
            throw new Error("No address information returned.");
        }

        await fillLocationFields(lat, lng, data);

    } catch (error) {

        console.error("WaterBNB reverse geocoding error:", error);

        setLocationStatus(
            "Coordinates saved, but the address could not be retrieved. Please fill the address manually.",
            true
        );
    }
}

// ---------------------------------------------------------
// SELECT LOCATION / MARKER
// ---------------------------------------------------------

function selectPropertyLocation(lat, lng) {

    const position = [lat, lng];

    if (!propertyMarker) {

        propertyMarker = L.marker(position, {
            draggable: true
        }).addTo(propertyMap);

        propertyMarker.on("dragend", function () {

            const point = propertyMarker.getLatLng();

            saveCoordinates(point.lat, point.lng);

            clearTimeout(reverseGeocodeTimer);

            reverseGeocodeTimer = setTimeout(() => {
                reverseGeocode(point.lat, point.lng);
            }, 800);
        });

    } else {

        propertyMarker.setLatLng(position);
    }

    propertyMap.setView(position, 16);

    saveCoordinates(lat, lng);

    clearTimeout(reverseGeocodeTimer);

    reverseGeocodeTimer = setTimeout(() => {
        reverseGeocode(lat, lng);
    }, 700);
}

// ---------------------------------------------------------
// INITIALIZE MAP
// ---------------------------------------------------------

async function initializePropertyMap() {

    if (mapInitialized) {
        propertyMap.invalidateSize();
        return;
    }

    await loadLeaflet();

    propertyMap = L.map("waterbnb-location-map")
        .setView([20.5937, 78.9629], 5);

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap contributors"
        }
    ).addTo(propertyMap);

    propertyMap.on("click", function (event) {
        selectPropertyLocation(
            event.latlng.lat,
            event.latlng.lng
        );
    });

    mapInitialized = true;
}

// ---------------------------------------------------------
// GELOCATION REQUEST
// ---------------------------------------------------------

function requestLocationAndShowMap() {

    if (!navigator.geolocation) {

        setLocationStatus(
            "Location services are not supported by this browser.",
            true
        );

        frappe.msgprint(
            "Location services are not supported. Please enter your address manually."
        );

        return;
    }

    setLocationStatus("Requesting location permission...");

    navigator.geolocation.getCurrentPosition(

        async function (position) {

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            try {

                await initializePropertyMap();

                locationMapUI.show();

                // Leaflet must recalculate after the map becomes visible.
                setTimeout(() => {
                    propertyMap.invalidateSize();
                }, 150);

                selectPropertyLocation(lat, lng);

                setLocationStatus(
                    "Location found. Drag the pin or click anywhere on the map to adjust your property's location."
                );

            } catch (error) {

                console.error("WaterBNB map error:", error);

                locationMapUI.hide();

                setLocationStatus(
                    "The map could not be loaded. Please enter your location manually.",
                    true
                );
            }
        },

        function (error) {

            locationMapUI.hide();

            const errorMessages = {
                1: "Location access was denied. You can still enter your address manually. To use the map, enable location access in your browser settings.",
                2: "Your location could not be determined. Please enter your address manually.",
                3: "The location request timed out. Please try again or enter your address manually."
            };

            setLocationStatus(
                errorMessages[error.code] ||
                "Could not access your location. Please enter your address manually.",
                true
            );
        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}

// ---------------------------------------------------------
// CHOOSE ON MAP BUTTON
// ---------------------------------------------------------

const locationChooseButton = $(`
    <button type="button"
            id="waterbnb-choose-on-map"
            class="btn btn-default"
            style="
                margin-left:12px;
                border-radius:8px;
            ">
        <i class="fa fa-map-marker"></i>
        Choose on map
    </button>
`);

const locationHeading = $(".web-form")
    .find("h1, h2, h3, h4, .section-head")
    .filter(function () {
        return $(this).text().trim() === "Location";
    })
    .first();

if (locationHeading.length) {
    locationHeading.append(locationChooseButton);
} else if (addressField && addressField.$wrapper) {
    addressField.$wrapper.before(locationChooseButton);
}

locationChooseButton.on("click", function () {
    requestLocationAndShowMap();
});

// ---------------------------------------------------------
// SEARCH LOCATION
// ---------------------------------------------------------

async function searchPropertyLocation() {

    const query = locationMapUI
        .find("#waterbnb-location-search")
        .val()
        .trim();

    if (!query) {
        setLocationStatus("Enter an address, area or landmark first.", true);
        return;
    }

    setLocationStatus("Searching...");

    try {

        const url =
            "https://nominatim.openstreetmap.org/search" +
            "?format=jsonv2&addressdetails=1&limit=5&q=" +
            encodeURIComponent(query);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Location search failed.");
        }

        const results = await response.json();

        if (!results.length) {
            setLocationStatus(
                "No matching locations found. Try a more specific search.",
                true
            );
            return;
        }

        const result = results[0];

        selectPropertyLocation(
            Number(result.lat),
            Number(result.lon)
        );

    } catch (error) {

        console.error("WaterBNB location search error:", error);

        setLocationStatus(
            "Location search failed. Please try again.",
            true
        );
    }
}

locationMapUI
    .find("#waterbnb-location-search-btn")
    .on("click", searchPropertyLocation);

locationMapUI
    .find("#waterbnb-location-search")
    .on("keydown", function (event) {

        if (event.key === "Enter") {
            event.preventDefault();
            searchPropertyLocation();
        }
    });

    // =========================================================
    // WATERBNB AMENITY SELECTOR
    // =========================================================
    // Parent table: Property Listing.select_amenities
    // Child DocType: Property Listing Amenity
    // Child Link field: amenity -> Amenties

    
async function initializeAmenitySelector() {

    const amenityField = webForm.fields_dict.select_amenities;

    if (!amenityField) {
        console.error(
            "WaterBNB: select_amenities is missing from the Web Form."
        );
        return;
    }

    if (amenityField.$wrapper) {
        amenityField.$wrapper.hide();
    }

    // Prevent duplicate UI when the form initializes again.
    $("#waterbnb-amenity-selector").remove();

    const amenityUI = $(`
        <div id="waterbnb-amenity-selector"
             style="margin:25px 0;">

            <h4>Property Amenities</h4>

            <p class="text-muted">
                Select all amenities available at your property.
            </p>

            <div id="waterbnb-amenity-loading"
                 class="text-muted">
                Loading available amenities...
            </div>

            <div id="waterbnb-amenity-groups"></div>

            <div style="
                margin-top:20px;
                padding:15px;
                border:1px solid var(--border-color, #ddd);
                border-radius:10px;
            ">
                <strong>Selected amenities:</strong>

                <div id="waterbnb-selected-amenities"
                     class="text-muted"
                     style="margin-top:8px;">
                    None selected
                </div>
            </div>
        </div>
    `);

    amenityField.$wrapper.before(amenityUI);

    const groupsContainer =
        amenityUI.find("#waterbnb-amenity-groups");

    const selectedContainer =
        amenityUI.find("#waterbnb-selected-amenities");
    // --------------------------------------------------
// CUSTOM AMENITIES
// --------------------------------------------------

let customAmenities = [];
try {
    const existingCustomAmenities =
        webForm.get_value("custom_amenities");

    if (existingCustomAmenities) {
        customAmenities = JSON.parse(existingCustomAmenities);
    }
} catch (error) {
    console.warn("Could not restore custom amenities:", error);
}

const customAmenityUI = $(`
    <div id="waterbnb-custom-amenity-entry"
         style="display:none;margin-top:12px;">

        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">

            <input type="text"
                   id="waterbnb-custom-amenity-input"
                   class="form-control"
                   placeholder="Enter a custom amenity..."
                   style="max-width:280px;">

            <button type="button"
                    id="waterbnb-add-custom-amenity"
                    class="btn btn-success btn-sm">
                Add
            </button>

            <button type="button"
                    id="waterbnb-cancel-custom-amenity"
                    class="btn btn-default btn-sm">
                Cancel
            </button>

        </div>

    </div>
`);

groupsContainer.after(customAmenityUI);

const customAmenityInput =
    customAmenityUI.find("#waterbnb-custom-amenity-input");

    let amenities = [];
    let selected = new Set();

    function readCurrentRows() {

        const rows =
            webForm.get_value("select_amenities") || [];

        return rows
            .map(row => row.amenity)
            .filter(Boolean);
    }

    function renderSelected() {

    const standardNames = amenities
        .filter(item => selected.has(item.name))
        .map(item => item.amenity_name);

    const allNames = [
        ...standardNames,
        ...customAmenities
    ];

    selectedContainer.text(
        allNames.length ? allNames.join(", ") : "None selected"
    );
}

    async function syncChildTable() {

        const rows = amenities
            .filter(item => selected.has(item.name))
            .map(item => ({
                amenity: item.name
            }));

        await webForm.set_value(
            "select_amenities",
            rows
        );

        console.log("Selected amenity rows:", rows);

        renderSelected();
    }

    function renderButtons() {

        groupsContainer.empty();

        const grouped = {};

        amenities.forEach(item => {

            const category = item.category || "Other";

            if (!grouped[category]) {
                grouped[category] = [];
            }

            grouped[category].push(item);
        });

        Object.entries(grouped).forEach(([category, items]) => {

            const group = $(`
                <div style="margin:18px 0;">

                    <h5 style="
                        font-weight:600;
                        margin-bottom:10px;
                    "></h5>

                    <div style="
                        display:flex;
                        flex-wrap:wrap;
                        gap:10px;
                    "></div>

                </div>
            `);

            group.find("h5").text(category);

            const buttons = group.children("div");

            items.forEach(item => {

                const button = $(`
                    <button type="button"
                        class="btn btn-default"
                        style="
                            border:1px solid #198754;
                            border-radius:24px;
                            padding:8px 16px;
                            transition:all .18s ease;
                        ">
                    </button>
                `);

                function paintButton() {

                    const active = selected.has(item.name);

                    button.css({
                        background: active
                            ? "#198754"
                            : "transparent",

                        color: active
                            ? "#fff"
                            : "var(--text-color)",

                        borderColor: "#198754"
                    });

                    button.text(
                        (active ? "✓ " : "+ ") +
                        item.amenity_name
                    );
                }

                paintButton();

                button.on("click", async function () {

                    if (selected.has(item.name)) {
                        selected.delete(item.name);
                    } else {
                        selected.add(item.name);
                    }

                    paintButton();

                    try {

                        await syncChildTable();

                    } catch (error) {

                        console.error(
                            "Amenity table update failed:",
                            error
                        );

                        frappe.msgprint(
                            "Could not update the selected amenities."
                        );
                    }
                });

                buttons.append(button);
            });

            // Add a circular custom amenity button beside the Other amenities.
if (category === "Other") {

    const customAmenityButton = $(`
        <button type="button"
                id="waterbnb-custom-amenity-toggle"
                title="Add a custom amenity"
                style="
                    width:48px;
                    height:48px;
                    border-radius:50%;
                    border:1px solid #198754;
                    background:transparent;
                    color:var(--text-color);
                    display:inline-flex;
                    align-items:center;
                    justify-content:center;
                    vertical-align:middle;
                    flex-shrink:0;
                    margin:0;
                    font-size:22px;
                    cursor:pointer;
                    transition:all .18s ease;
                    position:relative;
                    top:0;
                ">
            +
        </button>
    `);

    customAmenityButton.on("mouseenter", function () {
        $(this).css({
            background: "#198754",
            color: "#fff"
        });
    });

    customAmenityButton.on("mouseleave", function () {
        $(this).css({
            background: "transparent",
            color: "var(--text-color)"
        });
    });

    customAmenityButton.on("click", function () {

        customAmenityUI.toggle();

        if (customAmenityUI.is(":visible")) {
            customAmenityInput.trigger("focus");
        }
    });

    // Keep the custom + button inside the same chip row
    buttons.append(customAmenityButton);
}

groupsContainer.append(group);
        });
    }
    // --------------------------------------------------
// CUSTOM AMENITY ADD / CANCEL
// --------------------------------------------------

function saveCustomAmenities() {

    webForm.set_value(
        "custom_amenities",
        JSON.stringify(customAmenities)
    );

    renderSelected();
}

customAmenityUI.find("#waterbnb-add-custom-amenity")
    .on("click", function () {

        const value = customAmenityInput.val().trim();

        if (!value) {
            frappe.msgprint("Please enter an amenity.");
            return;
        }

        // Prevent duplicate custom amenities.
        const exists = customAmenities.some(function (item) {
            return item.toLowerCase() === value.toLowerCase();
        });

        if (exists) {
            frappe.msgprint("This amenity has already been added.");
            return;
        }

        customAmenities.push(value);

        saveCustomAmenities();

        customAmenityInput.val("");

        customAmenityUI.hide();

        frappe.show_alert({
            message: "Custom amenity added: " + value,
            indicator: "green"
        });
    });

customAmenityUI.find("#waterbnb-cancel-custom-amenity")
    .on("click", function () {

        customAmenityInput.val("");
        customAmenityUI.hide();
    });

// Allow Enter to add the amenity.
customAmenityInput.on("keydown", function (event) {

    if (event.key === "Enter") {
        event.preventDefault();

        customAmenityUI
            .find("#waterbnb-add-custom-amenity")
            .trigger("click");
    }
});

    try {

        const response = await frappe.call({

            method: "frappe.client.get_list",

            args: {
                doctype: "Amenties",

                fields: [
                    "name",
                    "amenity_name",
                    "category"
                ],

                filters: {
                    is_active: 1
                },

                order_by: "category asc, amenity_name asc",

                limit_page_length: 200
            }
        });

        amenities = response.message || [];

        console.log("WaterBNB amenities fetched:", amenities);

        amenityUI
            .find("#waterbnb-amenity-loading")
            .remove();

        if (!amenities.length) {

            groupsContainer.html(`
                <p class="text-muted">
                    No active amenities are available yet.
                    Please contact the administrator.
                </p>
            `);

            return;
        }

        readCurrentRows().forEach(name => {
            selected.add(name);
        });

        renderButtons();
        renderSelected();

    } catch (error) {

        console.error(
            "WaterBNB amenity loading error:",
            error
        );

        amenityUI
            .find("#waterbnb-amenity-loading")
            .text(
                "Could not load amenities. Check permissions and try again."
            );
    }
}


    initializeAmenitySelector();

    initializePropertyMap();

});
