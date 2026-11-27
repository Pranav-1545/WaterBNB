
import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, CircleMarker, Tooltip, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./BecomeHost.css";


// Fix Leaflet's default marker asset paths for Vite builds.
const propertyMarkerIcon = new L.Icon({
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
});

function MapCenterUpdater({ center, zoom }) {
    const map = useMap();

    useEffect(() => {
        if (center) map.setView(center, zoom, { animate: true });
    }, [center, zoom, map]);

    // Leaflet needs to recalculate its dimensions when a map is revealed
    // inside a previously hidden/conditional section.
    useEffect(() => {
        const frame = window.requestAnimationFrame(() => map.invalidateSize());
        return () => window.cancelAnimationFrame(frame);
    }, [map]);

    return null;
}

function LocationPicker({ position, onPositionChange }) {
    useMapEvents({
        click(event) {
            onPositionChange([event.latlng.lat, event.latlng.lng]);
        },
    });
    return position ? (
        <Marker
            position={position}
            icon={propertyMarkerIcon}
            draggable
            eventHandlers={{
                dragend(event) {
                    const marker = event.target;
                    const point = marker.getLatLng();
                    onPositionChange([point.lat, point.lng]);
                },
            }}
        />
    ) : null;
}

const propertyTypes = [
    { label: "Apartment"},
    { label: "House" },
    { label: "Guesthouse"},
    { label: "Villa" },
    { label: "Other", icon: "＋" },
];

const bookingTypes = [
    "Entire place",
    "Private room",
    "Shared room",
    "Others",
];

const steps = ["Basics", "Location", "Amenities", "Photos"];

const amenitiesList = [
    "Wi-Fi",
    "Air conditioning",
    "Parking",
    "Kitchen",
    "TV",
    "Washing machine",
    "Swimming pool",
    "Workspace",
    "Balcony",
    "Pet friendly",
];

export default function BecomeHost() {
    const [step, setStep] = useState(0);
    const [photoPreviewUrls, setPhotoPreviewUrls] = useState([]);
    

    // Location data
    const [states, setStates] = useState([]);
    const [loadingStates, setLoadingStates] = useState(false);
    const [stateError, setStateError] = useState("");

    const [cities, setCities] = useState([]);
    const [loadingCities, setLoadingCities] = useState(false);
    const [cityError, setCityError] = useState("");

    // Interactive map state. Coordinates are intentionally nullable until a host selects a point.
    const neutralMapCenter = [22.5937, 78.9629];
    // Property coordinates stay separate from the map viewport. Browser location is
    // used only to center the map after an explicit click, never as the property pin.
    const [mapPosition, setMapPosition] = useState(null);
    const [userPosition, setUserPosition] = useState(null);
    const [mapCenter, setMapCenter] = useState(neutralMapCenter);
    const [mapZoom, setMapZoom] = useState(5);
    const [hasMapPosition, setHasMapPosition] = useState(false);
    const [locationSearch, setLocationSearch] = useState("");
    const [searchingLocation, setSearchingLocation] = useState(false);
    const [locationSearchError, setLocationSearchError] = useState("");
    const [locationSuggestions, setLocationSuggestions] = useState([]);
    const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
    const [mapOpen, setMapOpen] = useState(false);

    // Submission state
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");

    // Form data
    const [form, setForm] = useState({
        title: "",
        propertyType: "",
        customPropertyType: "",
        description: "",
        bookingArrangement: "",

        state: "",
        city: "",
        useCustomCity: false,
        customCity: "",
        address: "",

        guests: 1,
        bedrooms: 1,
        bathrooms: 1,

        price: "",
        amenities: [],
        photos: [],
    });
    
    // Generate preview URLs for uploaded photos and clean them up
useEffect(() => {
    const urls = form.photos.map((photo) => URL.createObjectURL(photo));

    setPhotoPreviewUrls(urls);
    console.log("PHOTO PREVIEW URLS:", urls);

    return () => {
        urls.forEach((url) => URL.revokeObjectURL(url));
    };
}, [form.photos]);
    // Generic form update
    const update = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // Fetch states
    useEffect(() => {
        const fetchStates = async () => {
            setLoadingStates(true);
            setStateError("");

            try {
                const response = await frappe.call({
                    method: "waterbnb.api.listing.get_states",
                });

                setStates(response.message || []);
            } catch (error) {
                console.error("Failed to fetch states:", error);
                setStateError(
                    "Unable to load states. Please refresh the page."
                );
            } finally {
                setLoadingStates(false);
            }
        };

        fetchStates();
    }, []);

    // Fetch cities when state changes
    useEffect(() => {
        const fetchCities = async () => {
            setCities([]);
            setCityError("");

            if (!form.state) {
                setLoadingCities(false);
                return;
            }

            setLoadingCities(true);

            try {
                const response = await frappe.call({
                    method: "waterbnb.api.listing.get_cities",
                    args: {
                        state: form.state,
                    },
                });

                setCities(response.message || []);
            } catch (error) {
                console.error("Failed to fetch cities:", error);
                setCityError("Unable to load cities. Please try again.");
            } finally {
                setLoadingCities(false);
            }
        };

        fetchCities();
    }, [form.state]);

    // Normalize location names before comparing geocoder values with Frappe records.
    const normalizeLocationText = (value) =>
        String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .trim();


    // Candidate names are ordered from city-level fields to smaller administrative
    // areas. Business/property names are deliberately never considered city values.
    const getGeocodedCityCandidates = (properties = {}) => [
        properties.city,
        properties.town,
        properties.municipality,
        properties.city_district,
        properties.district,
        properties.county,
        properties.locality,
        properties.village,
        properties.suburb,
        properties.neighbourhood,
        properties.neighborhood,
    ].filter((value, index, values) => value && values.indexOf(value) === index);


    // Match only credible geographic candidates against WaterBNB's City records.
    // If no match is found, leave City unselected rather than putting a property
    // name or random locality into the custom-city field.
    const applyGeocodedLocation = async (properties = {}) => {
        const stateName = properties.state || properties.region || properties.state_name;
        const cityCandidates = getGeocodedCityCandidates(properties);

        const matchedState = stateName && states.find((item) =>
            normalizeLocationText(item.state_name) === normalizeLocationText(stateName)
        );

        if (matchedState) {
            setForm((prev) => ({
                ...prev,
                state: matchedState.name,
                city: "",
                useCustomCity: false,
                customCity: "",
            }));
        }
        if (!matchedState || !cityCandidates.length) return;

        try {
            const cityResponse = await frappe.call({
                method: "waterbnb.api.listing.get_cities",
                args: { state: matchedState.name },
            });
            const matchedCities = cityResponse.message || [];
            setCities(matchedCities);

            const normalizedCandidates = cityCandidates.map(normalizeLocationText).filter(Boolean);
            const matchedCity = normalizedCandidates
                .map((candidate) => matchedCities.find((item) =>
                    normalizeLocationText(item.city_name) === candidate
                ))
                .find(Boolean) || normalizedCandidates
                .map((candidate) => matchedCities.find((item) => {
                    const recordCity = normalizeLocationText(item.city_name);
                    // Avoid overly broad matches on short strings.
                    return recordCity.length >= 5 && candidate.length >= 5 &&
                        (recordCity.includes(candidate) || candidate.includes(recordCity));
                }))
                .find(Boolean);

            if (matchedCity) {
                setForm((prev) => ({
                    ...prev,
                    state: matchedState.name,
                    city: matchedCity.name,
                    useCustomCity: false,
                    customCity: "",
                }));
            } else {
                setForm((prev) => ({
                    ...prev,
                    state: matchedState.name,
                    city: "",
                    useCustomCity: false,
                    customCity: "",
                }));
            }
        } catch (error) {
            console.warn("Could not match geocoded city to WaterBNB records:", error);
        }
    };

    // Reverse geocode coordinates for a complete address hierarchy. Search providers
    // often return a state but omit the city, so coordinates are the reliable input.
    const reverseGeocodeMapPoint = async (point, searchProperties = {}) => {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${point[0]}&lon=${point[1]}`);
            if (!response.ok) throw new Error("Reverse geocoding request failed");
            const data = await response.json();
            const address = data.address || {};
            const addressLine = [
                address.house_number,
                address.road,
                address.neighbourhood || address.neighborhood,
                address.suburb,
            ].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(", ");
            if (addressLine) update("address", addressLine);

            // Prefer reverse-geocoded city/state fields, then supplement with the
            // selected Photon result when reverse geocoding leaves fields blank.
            const resolved = {
                ...searchProperties,
                ...address,
                state: address.state || address.region || searchProperties.state || searchProperties.region || searchProperties.state_name,
                // Keep the full address hierarchy available for matching, with
                // reverse-geocoder fields taking precedence over Photon search data.
                city: address.city || searchProperties.city,
                town: address.town || searchProperties.town,
                municipality: address.municipality || searchProperties.municipality,
                city_district: address.city_district || searchProperties.city_district,
                district: address.district || address.county || searchProperties.district,
                county: address.county || searchProperties.county,
                locality: address.suburb || address.neighbourhood || address.neighborhood || searchProperties.locality,
                suburb: address.suburb || searchProperties.suburb,
                neighbourhood: address.neighbourhood || address.neighborhood || searchProperties.neighbourhood,
            };
            await applyGeocodedLocation(resolved);
            return resolved;
        } catch (error) {
            console.warn("Reverse geocoding failed:", error);
            // Still attempt to use whatever structured data the search result had.
            await applyGeocodedLocation(searchProperties);
            return searchProperties;
        }
    };


    // Autocomplete with Photon (OpenStreetMap data). Search is debounced to avoid
    // sending a request on every keystroke.
    useEffect(() => {
        const query = locationSearch.trim();
        if (query.length < 3) {
            setLocationSuggestions([]);
            setShowLocationSuggestions(false);
            return;
        }

        const timeout = window.setTimeout(async () => {
            try {
                const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6`);
                if (!response.ok) throw new Error("Location suggestions unavailable");
                const data = await response.json();
                setLocationSuggestions(data.features || []);
                setShowLocationSuggestions(true);
            } catch (error) {
                setLocationSuggestions([]);
            }
        }, 450);

        return () => window.clearTimeout(timeout);
    }, [locationSearch]);


    const selectLocationSuggestion = async (feature) => {
        const coordinates = feature?.geometry?.coordinates;
        if (!coordinates || coordinates.length < 2) return;
        const point = [Number(coordinates[1]), Number(coordinates[0])];
        const properties = feature.properties || {};
        setMapPosition(point);
        setMapCenter(point);
        setMapZoom(16);
        setHasMapPosition(true);
        setMapOpen(true);
        setLocationSearch(properties.name || properties.street || properties.city || locationSearch);
        setShowLocationSuggestions(false);
        setLocationSuggestions([]);
        setLocationSearchError("");

        const addressParts = [properties.housenumber, properties.street, properties.name]
            .filter(Boolean)
            .filter((value, index, values) => values.indexOf(value) === index);
        if (addressParts.length) {
            setForm((prev) => ({ ...prev, address: addressParts.join(", ") }));
        }

        // Always reverse-geocode selected results, even when Photon already supplied
        // a state. Photon commonly omits the city for local landmarks.
        await reverseGeocodeMapPoint(point, properties);
    };


    const searchMapLocation = async () => {
        const query = locationSearch.trim();
        if (!query) {
            setLocationSearchError("Enter an address, business, landmark, or locality.");
            return;
        }
        setSearchingLocation(true);
        setLocationSearchError("");
        setShowLocationSuggestions(false);
        try {
            const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=1`);
            if (!response.ok) throw new Error("Location search is temporarily unavailable.");
            const data = await response.json();
            const feature = data.features?.[0];
            if (!feature) throw new Error("No matching location found. Try a more specific search.");
            await selectLocationSuggestion(feature);
        } catch (error) {
            setLocationSearchError(error.message || "Unable to find that location.");
        } finally {
            setSearchingLocation(false);
        }
    };


    const selectMapMode = () => {
        // This permission request is triggered only by the user's explicit click.
        // The returned position centers the map; it is NOT used as the property pin.
        setMapOpen(true);
        setUserPosition(null);
        setLocationSearchError("");

        if (!navigator.geolocation) {
            setMapCenter(neutralMapCenter);
            setMapZoom(5);
            setLocationSearchError("Your browser doesn't support location access. You can still select the property location manually on the map.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const currentLocation = [position.coords.latitude, position.coords.longitude];
                setUserPosition(currentLocation);
                setMapCenter(currentLocation);
                setMapZoom(15);
            },
            (error) => {
                // Permission denied/unavailable: show neutral map and allow manual pinning.
                setUserPosition(null);
                setMapCenter(neutralMapCenter);
                setMapZoom(5);
                const message = error.code === 1
                    ? "Location permission was denied. You can still choose the property location manually on the map."
                    : error.code === 2
                        ? "Your location couldn't be determined. You can still choose the property location manually on the map."
                        : "Location request timed out. You can still choose the property location manually on the map.";
                setLocationSearchError(message);
            },
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
        );
    };

    // Amenities
    const toggleAmenity = (amenity) => {
        setForm((prev) => ({
            ...prev,
            amenities: prev.amenities.includes(amenity)
                ? prev.amenities.filter((item) => item !== amenity)
                : [...prev.amenities, amenity],
        }));
    };

    // Step validation
    const nextStep = () => {
        if (step === 0) {
            if (
                !form.title.trim() ||
                !form.propertyType ||
                (form.propertyType === "Other" && !form.customPropertyType.trim()) ||
                !form.description.trim() ||
                !form.bookingArrangement
            ) {
                alert("Please complete all required fields.");
                return;
            }
        }

        if (step === 1) {
            const validCity = form.useCustomCity
                ? form.customCity.trim().length > 0
                : form.city.length > 0;

            if (!form.state || !validCity || !form.address.trim()) {
                alert("Please complete your property location.");
                return;
            }
        }

        setStep((current) => Math.min(current + 1, 3));
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const previousStep = () => {
        setStep((current) => Math.max(current - 1, 0));
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const uploadPhotos = async (photos) => {
    const uploaded = [];

    for (const photo of photos) {
        const response = await fetch("/api/method/upload_file", {
            method: "POST",
            headers: {
                "X-Frappe-CSRF-Token": frappe.csrf_token,
            },
            body: (() => {
                const data = new FormData();
                data.append("file", photo);
                data.append("is_private", "0");
                return data;
            })(),
        });

        const result = await response.json();

        if (!response.ok || result.exc || !result.message?.file_url) {
            throw new Error(`Failed to upload ${photo.name}`);
        }

        uploaded.push({
            image: result.message.file_url,
            name: photo.name,
        });
    }

    return uploaded;
};

    // Submit listing
    const submitListing = async () => {
        if (!form.price || Number(form.price) <= 0) {
            alert("Please enter a valid price per night.");
            return;
        }

        setSubmitting(true);
        setSubmitError("");

        try {
            const propertyTypeMap = {
                Apartment: "Apartment",
                House: "House",
                Guesthouse: "Guest House",
                Villa: "Villa",
                Other: "Other",
            };

            const bookingMap = {
                "Entire place": "Entire Place",
                "Private room": "Private Room",
                "Shared room": "Shared Room",
                Others: "Other",
            };

            const amenityMap = {
                "Wi-Fi": "Wi-Fi",
                "Air conditioning": "Air Conditioning",
                Parking: "Parking",
                Kitchen: "Kitchen",
                TV: "Television",
                "Washing machine": "Washing Machine",
                "Swimming pool": "Swimming Pool",
                Workspace: "Workspace",
                Balcony: "Balcony",
                "Pet friendly": "Pet Friendly",
            };

            const mappedAmenities = form.amenities
                .map((amenity) => amenityMap[amenity])
                .filter(Boolean);
            
            const uploadedPhotos = await uploadPhotos(form.photos);

            const payload = {
                listing_title: form.title.trim(),
                description: form.description.trim(),

                property_type: propertyTypeMap[form.propertyType],
                use_custom_property_type:
                    form.propertyType === "Other" && form.customPropertyType.trim() ? 1 : 0,
                custom_property_type:
                    form.propertyType === "Other" ? form.customPropertyType.trim() : "",

                booking_arrangement: bookingMap[form.bookingArrangement],

                address: form.address.trim(),

                state: form.state,
                city: form.useCustomCity ? "" : form.city,

                use_custom_city: form.useCustomCity ? 1 : 0,
                custom_city: form.useCustomCity
                    ? form.customCity.trim()
                    : "",

                price_per_night: Number(form.price),
                maximum_capacity: Number(form.guests),

                amenities: mappedAmenities,

                // Photo upload will be handled separately.
                photos: uploadedPhotos,

                latitude: hasMapPosition ? mapPosition[0] : null,
                longitude: hasMapPosition ? mapPosition[1] : null,
            };

            const response = await frappe.call({
                method: "waterbnb.api.listing.create_listing",
                args: {
                    payload: JSON.stringify(payload),
                },
            });

            const result = response.message;

            if (!result || !result.success) {
                throw new Error(
                    result?.message || "The listing could not be created."
                );
            }

            alert(
                `Listing created successfully! Listing ID: ${result.name}`
            );

            window.location.href = "/host";
        } catch (error) {
            console.error("Listing submission failed:", error);

            setSubmitError(
                error?.message ||
                    error?.exc ||
                    "Something went wrong while creating your listing."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="waterbnb-host-page">
            <header className="wh-header">
                <a href="/properties" className="wh-brand">
                    <span className="wh-brand-mark">W</span>
                    <span>WaterBNB</span>
                </a>

                <a href="/properties" className="wh-exit">
                    Exit hosting setup
                </a>
            </header>

            <main className="wh-main">
                <div className="wh-intro">
                    <div className="wh-eyebrow">
                        WATERBNB HOSTING
                    </div>

                    <h1>Let's get your place listed.</h1>

                    <p>
                        Share your space with travelers.
                        We'll help you get everything ready.
                    </p>
                </div>

                {/* Progress */}
                <div className="wh-progress">
                    <div className="wh-progress-top">
                        <span>
                            Step {step + 1} of {steps.length}
                        </span>

                        <span>{steps[step]}</span>
                    </div>

                    <div className="wh-progress-track">
                        <div
                            className="wh-progress-fill"
                            style={{
                                width: `${((step + 1) / steps.length) * 100}%`,
                            }}
                        />
                    </div>

                    <div className="wh-step-labels">
                        {steps.map((name, index) => (
                            <span
                                key={name}
                                className={
                                    index <= step ? "wh-step-active" : ""
                                }
                            >
                                {name}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Form */}
                <section className="wh-card">
                    {/* STEP 1: BASICS */}
                    {step === 0 && (
                        <div className="wh-step-content">
                            <div className="wh-section-heading">
                                <h2>Tell us about your place</h2>
                                <p>
                                    Start with the basic details
                                    of your property.
                                </p>
                            </div>

                            <div className="wh-field">
                                <label>
                                    Listing title <span>*</span>
                                </label>

                                <input
                                    value={form.title}
                                    onChange={(e) =>
                                        update("title", e.target.value)
                                    }
                                    placeholder="Give your property a name"
                                />

                                <small>
                                    A short, memorable title works best.
                                </small>
                            </div>

                            <div className="wh-field">
                                <label>
                                    Property type <span>*</span>
                                </label>

                                <div className="wh-property-grid">
                                    {propertyTypes.map((type) => (
                                        <button
                                            key={type.label}
                                            type="button"
                                            className={
                                                form.propertyType === type.label
                                                    ? "wh-property-option selected"
                                                    : "wh-property-option"
                                            }
                                            onClick={() =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    propertyType: type.label,
                                                    customPropertyType:
                                                        type.label === "Other"
                                                            ? prev.customPropertyType
                                                            : "",
                                                }))
                                            }
                                        >
                                            <span className="wh-type-icon">
                                                {type.icon}
                                            </span>

                                            <span>{type.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>


                            {form.propertyType === "Other" && (
                                <div className="wh-field">
                                    <label>Custom property type <span>*</span></label>
                                    <input
                                        value={form.customPropertyType}
                                        onChange={(e) => update("customPropertyType", e.target.value)}
                                        placeholder="Enter your property type"
                                    />
                                    <small>This will be saved as your listing's custom property type.</small>
                                </div>
                            )}


                            <div className="wh-field">
                                <label>
                                    Description <span>*</span>
                                </label>

                                <textarea
                                    rows={5}
                                    value={form.description}
                                    onChange={(e) =>
                                        update("description", e.target.value)
                                    }
                                    placeholder="Describe what makes your place special..."
                                />
                            </div>

                            <div className="wh-field">
                                <label>
                                    Booking arrangement <span>*</span>
                                </label>

                                <div className="wh-choice-list">
                                    {bookingTypes.map((type) => (
                                        <button
                                            type="button"
                                            key={type}
                                            className={
                                                form.bookingArrangement === type
                                                    ? "wh-choice selected"
                                                    : "wh-choice"
                                            }
                                            onClick={() =>
                                                update(
                                                    "bookingArrangement",
                                                    type
                                                )
                                            }
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: LOCATION */}
                    {step === 1 && (
                        <div className="wh-step-content">
                            <div className="wh-section-heading">
                                <h2>Where is your place located?</h2>
                                <p>
                                    Guests will use this information
                                    to find your property.
                                </p>
                            </div>

                            {/* Location search + map selection */}
                            <div className="wh-location-search-section">
                                <div className="wh-field wh-location-search-field">
                                    <label>Search your property location</label>
                                    <div className="wh-location-search-wrap">
                                        <input
                                            type="text"
                                            value={locationSearch}
                                            onChange={(event) => {
                                                setLocationSearch(event.target.value);
                                                setLocationSearchError("");
                                            }}
                                            onFocus={() => locationSuggestions.length && setShowLocationSuggestions(true)}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    searchMapLocation();
                                                }
                                                if (event.key === "Escape") setShowLocationSuggestions(false);
                                            }}
                                            placeholder="Search address, business, landmark, or locality"
                                            autoComplete="off"
                                        />
                                        <button type="button" onClick={searchMapLocation} disabled={searchingLocation}>
                                            {searchingLocation ? "Searching…" : "Search"}
                                        </button>
                                        {showLocationSuggestions && locationSuggestions.length > 0 && (
                                            <div className="wh-location-suggestions" role="listbox">
                                                {locationSuggestions.map((feature, index) => {
                                                    const props = feature.properties || {};
                                                    const title = props.name || props.street || props.city || "Location";
                                                    const details = [props.street && props.name !== props.street ? props.street : null, props.city || props.city_district || props.town || props.locality || props.district || props.county || props.suburb, props.state, props.country]
                                                        .filter(Boolean)
                                                        .filter((value, i, list) => list.indexOf(value) === i)
                                                        .join(", ");
                                                    return (
                                                        <button
                                                            type="button"
                                                            className="wh-location-suggestion"
                                                            key={`${title}-${index}`}
                                                            onMouseDown={(event) => event.preventDefault()}
                                                            onClick={() => selectLocationSuggestion(feature)}
                                                        >
                                                            <span className="wh-suggestion-icon">⌖</span>
                                                            <span className="wh-suggestion-text">
                                                                <strong>{title}</strong>
                                                                <small>{details || props.country || "OpenStreetMap result"}</small>
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                    <small>Search for the property or nearby landmark. We'll fill in the location details where possible.</small>
                                </div>
                                {locationSearchError && <p className="wh-error wh-map-error">{locationSearchError}</p>}


                                <div className="wh-select-map-action">
                                    <div className="wh-select-map-copy">
                                        <strong>Prefer to choose it on the map?</strong>
                                        <p>Place the pin manually and adjust it to your property's location.</p>
                                    </div>
                                    <button type="button" className="wh-select-map-button" onClick={selectMapMode}>
                                        {mapOpen ? "Map opened" : "Select on map"}
                                    </button>
                                </div>
                                {!hasMapPosition && (
    <div className="wh-map-location-warning">
        <span>ⓘ</span>
        <span>
            Selecting a location on the map helps ensure your property appears
            correctly when guests search for stays.
        </span>
    </div>
)}
                                {mapOpen && (
                                    <div className="wh-map-section">
                                        <div className="wh-map-heading">
                                            <div>
                                                <strong>Pin your property on the map</strong>
                                                <p>Click to place the pin, then drag it to refine the exact location.</p>
                                            </div>
                                            <span className="wh-map-badge">OpenStreetMap</span>
                                        </div>
                                        <div className="wh-leaflet-map">
                                            <MapContainer
                                                center={mapCenter}
                                                zoom={mapZoom}
                                                scrollWheelZoom
                                            >
                                                <TileLayer
                                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
                                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                />
                                                <MapCenterUpdater center={mapCenter} zoom={mapZoom} />
                                                {userPosition && (
                                                    <CircleMarker
                                                        center={userPosition}
                                                        radius={9}
                                                        pathOptions={{
                                                            color: "#ffffff",
                                                            weight: 3,
                                                            fillColor: "#2563eb",
                                                            fillOpacity: 1,
                                                        }}
                                                    >
                                                        <Tooltip permanent direction="top" offset={[0, -8]}>
                                                            Your current location
                                                        </Tooltip>
                                                    </CircleMarker>
                                                )}
                                                <LocationPicker
                                                    position={hasMapPosition ? mapPosition : null}
                                                    onPositionChange={(point) => {
                                                        setMapPosition(point);
                                                        setMapCenter(point);
                                                        setMapZoom(16);
                                                        setHasMapPosition(true);
                                                        reverseGeocodeMapPoint(point);
                                                    }}
                                                />
                                            </MapContainer>
                                        </div>
                                        <div className="wh-map-instructions">
    <span>📍</span>
    <span>{hasMapPosition ? "Pin placed. Drag it to refine the position." : "Click anywhere on the map to place your property pin."}</span>
</div>

{!hasMapPosition && (
    <div className="wh-map-location-warning">
        <span>ⓘ</span>
        <span>
            If you don't select a location on the map, your property may not
            appear correctly on the map when guests search for stays.
        </span>
    </div>
)}
                                        {hasMapPosition && <button type="button" className="wh-remove-pin" onClick={() => { setHasMapPosition(false); setMapPosition(null); }}>Remove pin</button>}
                                    </div>
                                )}
                            </div>

                            {/* State */}
                            <div className="wh-field">
                                <label>State *</label>
                                <select
                                    value={form.state}
                                    disabled={loadingStates}
                                    onChange={(event) => setForm((prev) => ({
                                        ...prev,
                                        state: event.target.value,
                                        city: "",
                                        useCustomCity: false,
                                        customCity: "",
                                    }))}
                                >
                                    <option value="">{loadingStates ? "Loading states..." : "Select state"}</option>
                                    {states.map((state) => (
                                        <option key={state.name} value={state.name}>{state.state_name}</option>
                                    ))}
                                </select>
                                {stateError && <p className="wh-error">{stateError}</p>}
                            </div>


                            {/* City */}
                            <div className="wh-field">
                                <label>City *</label>
                                <select
                                    value={form.useCustomCity ? "__custom__" : form.city}
                                    disabled={!form.state || loadingCities}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        if (value === "__custom__") {
                                            setForm((prev) => ({ ...prev, city: "", useCustomCity: true, customCity: "" }));
                                        } else {
                                            setForm((prev) => ({ ...prev, city: value, useCustomCity: false, customCity: "" }));
                                        }
                                    }}
                                >
                                    <option value="">{!form.state ? "Select a state first" : loadingCities ? "Loading cities..." : "Select city"}</option>
                                    {cities.map((city) => <option key={city.name} value={city.name}>{city.city_name}</option>)}
                                    <option value="__custom__">Other / not listed</option>
                                </select>
                                {cityError && <p className="wh-error">{cityError}</p>}
                            </div>

                            {form.useCustomCity && (
                                <div className="wh-field">
                                    <label>Enter your city *</label>
                                    <input type="text" value={form.customCity} onChange={(event) => update("customCity", event.target.value)} placeholder="Enter your city name" />
                                </div>
                            )}


                            {/* Address */}
                            <div className="wh-field">
                                <label>Street address *</label>
                                <textarea rows={3} value={form.address} onChange={(event) => update("address", event.target.value)} placeholder="Street, area, building..." />
                            </div>
                        </div>
                    )}

                    {/* STEP 3: AMENITIES */}
                    {step === 2 && (
                        <div className="wh-step-content">
                            <div className="wh-section-heading">
                                <h2>What does your place offer?</h2>
                                <p>
                                    Select everything guests can use
                                    during their stay.
                                </p>
                            </div>

                            <div className="wh-amenities-grid">
                                {amenitiesList.map((amenity) => (
                                    <button
                                        type="button"
                                        key={amenity}
                                        className={
                                            form.amenities.includes(amenity)
                                                ? "wh-amenity selected"
                                                : "wh-amenity"
                                        }
                                        onClick={() =>
                                            toggleAmenity(amenity)
                                        }
                                    >
                                        <span>
                                            {form.amenities.includes(amenity)
                                                ? "✓"
                                                : "+"}
                                        </span>

                                        {amenity}
                                    </button>
                                ))}
                            </div>

                            <div className="wh-selected-count">
                                {form.amenities.length} amenities selected
                            </div>
                        </div>
                    )}

                    {/* STEP 4: PHOTOS AND PRICE */}
                    {step === 3 && (
                        <div className="wh-step-content">
                            <div className="wh-section-heading">
                                <h2>Show guests your place</h2>
                                <p>
                                    Photos help guests decide
                                    where they want to stay.
                                </p>
                            </div>

                            <div className="wh-photo-placeholder">
                                <div className="wh-photo-icon">▧</div>

                                <h3>Upload property photos</h3>

                                <p>
                                    Add photos of your rooms,
                                    facilities and surroundings.
                                </p>

                                <button
                                    type="button"
                                    className="wh-upload-button"
                                    onClick={() =>
                                        document
                                            .getElementById("wh-photo-input")
                                            ?.click()
                                    }
                                >
                                    Choose photos
                                </button>

                                <input
                                    id="wh-photo-input"
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    hidden
                                    onChange={(e) => {
                                        const selectedFiles = Array.from(
                                            e.target.files || []
                                        );

                                        setForm((prev) => ({
                                            ...prev,
                                            photos: [
                                                ...prev.photos,
                                                ...selectedFiles,
                                            ],
                                        }));

                                        e.target.value = "";
                                    }}
                                />
                            </div>

                            {/* Selected photo previews */}
{form.photos.length > 0 && (
    <div className="wh-photo-list">
        {form.photos.map((photo, index) => (
            <div className="wh-photo-item" key={`${photo.name}-${index}`}>
                <img
                    src={photoPreviewUrls[index]}
                    alt={photo.name}
                    className="wh-photo-preview"
                />

                <button
                    type="button"
                    className="wh-photo-remove"
                    onClick={() => {
                        setForm((prev) => ({
                            ...prev,
                            photos: prev.photos.filter(
                                (_, photoIndex) => photoIndex !== index
                            ),
                        }));
                    }}
                    aria-label={`Remove ${photo.name}`}
                >
                    ✕
                </button>
            </div>
        ))}
    </div>
)}

                            {/* Price */}
                            <div className="wh-field wh-price-field">
                                <label>Price per night (₹)</label>

                                <input
                                    type="number"
                                    min="1"
                                    value={form.price}
                                    onChange={(e) =>
                                        update("price", e.target.value)
                                    }
                                    placeholder="Enter your nightly price"
                                />
                            </div>

                            {/* Summary */}
                            <div className="wh-summary">
                                <h3>Your listing details</h3>

                                <div>
                                    <span>Title</span>
                                    <strong>{form.title || "—"}</strong>
                                </div>

                                <div>
                                    <span>Property</span>
                                    <strong>{form.propertyType === "Other"
                                        ? (form.customPropertyType.trim() || "Other")
                                        : (form.propertyType || "—")}</strong>
                                </div>

                                <div>
                                    <span>Location</span>

                                    <strong>
                                        {[
                                            form.useCustomCity
                                                ? form.customCity
                                                : cities.find(
                                                    (c) => c.name === form.city
                                                )?.city_name || form.city,

                                            states.find(
                                                (s) => s.name === form.state
                                            )?.state_name || form.state,
                                        ]
                                            .filter(Boolean)
                                            .join(", ") || "—"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Amenities</span>
                                    <strong>{form.amenities.length}</strong>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Submission error */}
                    {submitError && (
                        <div
                            style={{
                                color: "#b42318",
                                background: "#fff1f0",
                                padding: "12px 16px",
                                borderRadius: "8px",
                                marginBottom: "16px",
                            }}
                        >
                            {submitError}
                        </div>
                    )}

                    {/* Navigation */}
                    <div className="wh-footer">
                        {step > 0 ? (
                            <button
                                type="button"
                                className="wh-back-button"
                                onClick={previousStep}
                            >
                                ← Back
                            </button>
                        ) : (
                            <span />
                        )}

                        {step < 3 ? (
                            <button
                                type="button"
                                className="wh-next-button"
                                onClick={nextStep}
                            >
                                Continue
                                <span>→</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="wh-next-button"
                                onClick={submitListing}
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Creating listing..."
                                    : "Submit listing"}

                                <span>{submitting ? "…" : "→"}</span>
                            </button>
                        )}
                    </div>
                </section>

                <div className="wh-bottom-note">
                    Your information is used to create your WaterBNB listing.
                </div>
            </main>
        </div>
    );
    
}
