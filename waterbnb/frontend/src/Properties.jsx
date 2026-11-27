import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AquaAssistant from "./components/aqua/AquaAssistant";

const PROPERTY_TYPES = [
    "Apartment",
    "House",
    "Villa",
    "Studio Apartment",
    "Farmhouse",
    "Guest House",
    "Cottage",
    "Other"
];

const ARRANGEMENTS = [
    "Entire Place",
    "Private Room",
    "Shared Room"
];

const AMENITIES = [
    "Wi-Fi",
    "Air Conditioning",
    "Kitchen",
    "Parking",
    "Swimming Pool",
    "TV",
    "Washing Machine",
    "Pet Friendly",
    "Balcony",
    "Power Backup"
];

const DESTINATIONS = [
    {
        name: "Hyderabad",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Charminar_%40_Old_city..jpg"
    },
{
    name: "Goa",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Beaches_Goa.jpg"
},
    {
        name: "Jaipur",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Jaipur-Hawa-Mahal.jpg"
    },
{
    name: "Manali",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Hidimba_Devi_Temple_Manali.jpg"
},
{
    name: "Mumbai",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/%28Mumbai%29_Gateway_of_India.jpg"
},
{
    name: "Kochi",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Kochi_waterfront.jpg"
},
{
    name: "Bengaluru",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Lalbagh_Bengaluru.jpg"
},
{
    name: "Udaipur",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Lakepalace-udaipur.jpg"
},
{
   name: "Pune",
    image: "https://commons.wikimedia.org/wiki/Special:FilePath/Shaniwar_Wada_Pune.jpg"
    },
    {
        name: "Ahmedabad",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Sabarmati_Riverfront_Ahmedabad.jpg"
    },
    {
        name: "Patna",
        image: "https://commons.wikimedia.org/wiki/Special:FilePath/Golghar_Patna.jpg"
    }
];

function money(value) {
    return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}
function propertyHref(property) {
    const route = String(property.route || "").replace(/^\/+/, "");
    return route ? `/${route}` : "#";
}

function propertyCoordinates(property) {
    const lat = Number(property.latitude ?? property.lat ?? property.property_latitude ?? property.location_latitude);
    const lng = Number(property.longitude ?? property.lng ?? property.lon ?? property.property_longitude ?? property.location_longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return [lat, lng];
    const geo = property.geo_location ?? property.coordinates ?? property.location;
    if (geo && typeof geo === "object") {
        const nestedLat = Number(geo.latitude ?? geo.lat ?? geo.coordinates?.[1]);
        const nestedLng = Number(geo.longitude ?? geo.lng ?? geo.lon ?? geo.coordinates?.[0]);
        if (Number.isFinite(nestedLat) && Number.isFinite(nestedLng) && nestedLat >= -90 && nestedLat <= 90 && nestedLng >= -180 && nestedLng <= 180) return [nestedLat, nestedLng];
    }
    return null;
}


function escapeMapText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character]));
}


function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    return new Promise((resolve, reject) => {
        if (!document.getElementById("wb-leaflet-css")) {
            const link = document.createElement("link");
            link.id = "wb-leaflet-css";
            link.rel = "stylesheet";
            link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
            document.head.appendChild(link);
        }
        const existing = document.getElementById("wb-leaflet-js");
        if (existing) {
            existing.addEventListener("load", () => resolve(window.L), { once: true });
            existing.addEventListener("error", reject, { once: true });
            if (window.L) resolve(window.L);
            return;
        }
        const script = document.createElement("script");
        script.id = "wb-leaflet-js";
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.onload = () => resolve(window.L);
        script.onerror = reject;
        document.head.appendChild(script);
    });
}



function PropertiesMap({
    userLocation,
    locationStatus,
    focusUserLocation,
    onRetryLocation,
    onClose,
    onViewportDataChange,
    propertyType,
    arrangement,
    guests,
    amenities,
    priceMin,
    priceMax,
    searchText,
    selectedDestination,
    selectedLocality,
    selectedState
}) {
    const mapElementRef = useRef(null);
    const mapRef = useRef(null);
    const markerLayerRef = useRef(null);
    const requestSequenceRef = useRef(0);
    const debounceRef = useRef(null);
    const previewTimerRef = useRef(null);
    const hasFocusedUserRef = useRef(false);

    const [leafletReady, setLeafletReady] = useState(false);
    const [mapData, setMapData] = useState(null);
    const [mapLoading, setMapLoading] = useState(false);
    const [mapError, setMapError] = useState("");
    const [hoveredProperty, setHoveredProperty] = useState(null);
    const [shouldFocusUserLocation, setShouldFocusUserLocation] = useState(false);

    // Initialize Leaflet once. Map position is controlled by the user,
    // not by incoming property data.
    useEffect(() => {
        let cancelled = false;

        loadLeaflet().then(L => {
            if (cancelled || !mapElementRef.current || mapRef.current) return;

            const map = L.map(mapElementRef.current, {
                zoomControl: true
            });

            mapRef.current = map;
            markerLayerRef.current = L.layerGroup().addTo(map);

            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            }).addTo(map);

            map.setView([22.5, 79.0], 5);
            setLeafletReady(true);
        }).catch(error => {
            console.error("WaterBNB map failed to load Leaflet.", error);
            if (!cancelled) setMapError("The map could not be loaded.");
        });

        return () => {
            cancelled = true;

            if (debounceRef.current) {
                window.clearTimeout(debounceRef.current);
            }

            requestSequenceRef.current += 1;

            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    // Build and fetch data for the current visible geographic bounds.
    const fetchMapData = useCallback(async () => {
        const map = mapRef.current;
        if (!map) return;

        const bounds = map.getBounds();
        const requestId = ++requestSequenceRef.current;
        const currentZoom = map.getZoom();

onViewportDataChange?.({
    zoom: currentZoom,
    loading: true,
    properties: null
});

        const params = new URLSearchParams({
            north: String(bounds.getNorth()),
            south: String(bounds.getSouth()),
            east: String(bounds.getEast()),
            west: String(bounds.getWest()),
            zoom: String(map.getZoom())
        });

        if (propertyType) {
            params.set("property_type", propertyType);
        }

        if (arrangement) {
            params.set("booking_arrangement", arrangement);
        }

        if (priceMin !== "") {
            params.set("minimum_price", String(priceMin));
        }

        if (priceMax !== "") {
            params.set("maximum_price", String(priceMax));
        }

        const minimumGuests =
            (Number(guests?.adults) || 0) +
            (Number(guests?.children) || 0) +
            (Number(guests?.pets) || 0);

        if (minimumGuests > 1) {
            params.set("minimum_guests", String(minimumGuests));
        }

        if (amenities?.length) {
            params.set("amenities", JSON.stringify(amenities));
        }

        // The selected destination controls the initial map position only.
        // The current geographic bounds determine results while exploring.

        setMapLoading(true);
        setMapError("");

        try {
            const response = await fetch(
                `/api/method/waterbnb.api.map_search.get_map_data?${params}`,
                {
                    method: "GET",
                    credentials: "same-origin",
                    headers: { Accept: "application/json" }
                }
            );

            const payload = await response.json();

            if (!response.ok || payload.exc || !payload.message) {
                throw new Error("Map data request failed.");
            }

            if (requestId !== requestSequenceRef.current) return;

            const result = payload.message;

            if (
                result.mode !== "clusters" &&
                result.mode !== "properties"
            ) {
                throw new Error("Unexpected map response.");
            }

            setMapData(result);

onViewportDataChange?.({
    zoom: currentZoom,
    loading: false,
    properties:
        currentZoom > 10 && result.mode === "properties"
            ? result.properties || []
            : null
});
        } catch (error) {
            if (requestId !== requestSequenceRef.current) return;

            console.error("WaterBNB map data error:", error);
            onViewportDataChange?.({
    zoom: currentZoom,
    loading: false,
    properties: null
});
            setMapError("Couldn't load map data. Move the map or try again.");
        } finally {
            if (requestId === requestSequenceRef.current) {
                setMapLoading(false);
            }
        }
    }, [
        propertyType,
        arrangement,
        guests,
        amenities,
        priceMin,
        priceMax,
        onViewportDataChange
    ]);

    // Fetch once after initialization and after every completed pan/zoom.
    useEffect(() => {
        if (!leafletReady) return;

        const map = mapRef.current;
        if (!map) return;

        const scheduleFetch = () => {
            if (debounceRef.current) {
                window.clearTimeout(debounceRef.current);
            }

            debounceRef.current = window.setTimeout(() => {
                fetchMapData();
            }, 300);
        };

        map.on("moveend", scheduleFetch);

        // Initial viewport.
        fetchMapData();

        const resize = window.setTimeout(() => {
            map.invalidateSize();
        }, 150);

        return () => {
            map.off("moveend", scheduleFetch);
            window.clearTimeout(resize);

            if (debounceRef.current) {
                window.clearTimeout(debounceRef.current);
            }
        };
    }, [leafletReady, fetchMapData]);

    // Centre on the user's location for Nearby or an explicit location-button request.
    // Wait for the latest geolocation request to succeed so we never jump to stale coordinates.
    useEffect(() => {
        const map = mapRef.current;
        const shouldFocus = focusUserLocation || shouldFocusUserLocation;

        if (
            !leafletReady ||
            !map ||
            !shouldFocus ||
            locationStatus !== "success" ||
            !userLocation ||
            hasFocusedUserRef.current
        ) {
            return;
        }

        hasFocusedUserRef.current = true;

        map.setView(
            [userLocation.latitude, userLocation.longitude],
            13,
            { animate: true }
        );

        setShouldFocusUserLocation(false);
    }, [
        leafletReady,
        focusUserLocation,
        shouldFocusUserLocation,
        locationStatus,
        userLocation
    ]);

    // Centre on a searched locality or destination independently of geolocation.
    useEffect(() => {
        const map = mapRef.current;
        if (!leafletReady || !map) return;

        const latitude = Number(
            selectedLocality?.latitude ?? selectedDestination?.latitude
        );
        const longitude = Number(
            selectedLocality?.longitude ?? selectedDestination?.longitude
        );

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

        const zoom = selectedLocality?.locality_id ? 14 : 11;
        map.setView([latitude, longitude], zoom, { animate: true });
    }, [leafletReady, selectedLocality, selectedDestination]);

    // Draw map data and the user's location without changing map bounds.
    useEffect(() => {
        const map = mapRef.current;
        const L = window.L;
        const layer = markerLayerRef.current;

        if (!leafletReady || !map || !L || !layer) return;

        layer.clearLayers();

        if (mapData?.mode === "clusters") {
            (mapData.clusters || []).forEach(cluster => {
                const latitude = Number(cluster.latitude);
                const longitude = Number(cluster.longitude);

                if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                    return;
                }

                const propertyCount = Number(cluster.property_count) || 0;
                const bookingCount = Number(cluster.booking_count) || 0;
                const popularity = Number(cluster.popularity_score) || 0;

                const size = Math.min(
                    68,
                    Math.max(42, 38 + Math.log2(propertyCount + 1) * 5 + Math.min(popularity, 5))
                );

                const clusterIcon = L.divIcon({
                    className: "wb-map-cluster-wrap",
                    html: `
                        <div class="wb-map-cluster" style="width:${size}px;height:${size}px">
                            <strong>${propertyCount}</strong>
                            <span>stays</span>
                        </div>
                    `,
                    iconSize: [size, size],
                    iconAnchor: [size / 2, size / 2]
                });

                const marker = L.marker(
                    [latitude, longitude],
                    { icon: clusterIcon, keyboard: true }
                ).addTo(layer);

                marker.bindTooltip(
                    `${propertyCount} stays · ${bookingCount} bookings`,
                    { direction: "top" }
                );

                marker.on("click", () => {
                    const nextZoom = Math.min(
                        19,
                        Math.max(map.getZoom() + 2, 11)
                    );

                    map.setView(
                        [latitude, longitude],
                        nextZoom,
                        { animate: true }
                    );
                });
            });
        }

        if (mapData?.mode === "properties") {
            (mapData.properties || []).forEach(property => {
                const coords = propertyCoordinates(property);
                if (!coords) return;

                const priceIcon = L.divIcon({
                    className: "wb-map-price-icon-wrap",
                    html: `
                        <span class="wb-map-price-icon">
                            ${escapeMapText(money(property.price_per_night))}
                        </span>
                    `,
                    iconSize: [90, 32],
                    iconAnchor: [45, 16]
                });

                const marker = L.marker(coords, {
                    icon: priceIcon,
                    keyboard: true
                }).addTo(layer);

                marker.on("click", () => {
                    const href = propertyHref(property);

                    if (href && href !== "#") {
                        window.location.href = href;
                    }
                });

                marker.on("mouseover", () => {
                    if (previewTimerRef.current) {
                        window.clearTimeout(previewTimerRef.current);
                    }

                    previewTimerRef.current = null;
                    setHoveredProperty(property);
                });

                marker.on("mouseout", () => {
                    if (previewTimerRef.current) {
                        window.clearTimeout(previewTimerRef.current);
                    }

                    previewTimerRef.current = window.setTimeout(() => {
                        setHoveredProperty(null);
                        previewTimerRef.current = null;
                    }, 250);
                });
            });
        }

        if (userLocation) {
            const userIcon = L.divIcon({
                className: "wb-user-location-icon",
                html: "<span></span>",
                iconSize: [18, 18],
                iconAnchor: [9, 9]
            });

            L.marker(
                [userLocation.latitude, userLocation.longitude],
                { icon: userIcon }
            ).addTo(layer).bindPopup("You are here");

            L.circle(
                [userLocation.latitude, userLocation.longitude],
                {
                    radius: 350,
                    color: "#2563eb",
                    fillColor: "#2563eb",
                    fillOpacity: 0.08,
                    weight: 1
                }
            ).addTo(layer);
        }

        return () => {
            if (previewTimerRef.current) {
                window.clearTimeout(previewTimerRef.current);
                previewTimerRef.current = null;
            }
        };
    }, [leafletReady, mapData, userLocation]);

    const displayedCount = mapData?.count ?? 0;
    const displayedMode = mapData?.mode;

    return (
        <aside className="wb-map-panel" aria-label="Map of properties">
            <div className="wb-map-header">
                <div>
                    <h2>Explore stays on the map</h2>
                    <p>
                        {mapLoading
                            ? "Updating map…"
                            : displayedMode === "clusters"
                                ? `${displayedCount} popular areas`
                                : displayedMode === "properties"
                                    ? `${displayedCount} stays in this area`
                                    : "Explore available stays"}
                    </p>
                </div>

                <div className="wb-map-header-actions">
                    <button
                        type="button"
                        className="wb-map-location-button"
                        onClick={() => {
                            hasFocusedUserRef.current = false;
                            setShouldFocusUserLocation(true);
                            onRetryLocation();
                        }}
                        title="Go to my location"
                        aria-label="Go to my location"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="20"
                            height="20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 2v3" />
                            <path d="M12 19v3" />
                            <path d="M2 12h3" />
                            <path d="M19 12h3" />
                            <circle cx="12" cy="12" r="7" />
                            <circle cx="12" cy="12" r="2" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className="wb-map-close"
                        onClick={onClose}
                        aria-label="Close map"
                    >
                        ×
                    </button>
                </div>
            </div>

            <div className="wb-map-location-status" aria-live="polite">
                {locationStatus === "loading" && (
                    <span>Requesting your location…</span>
                )}
                {locationStatus === "success" && (
                    <span className="success">Your location is shown on the map.</span>
                )}
                {locationStatus === "denied" && (
                    <span className="error">
                        Couldn't access your location. You can still explore using the map.
                    </span>
                )}
                {locationStatus === "unavailable" && (
                    <span className="error">
                        Location is unavailable. You can still explore using the map.
                    </span>
                )}
                {locationStatus === "timeout" && (
                    <span className="error">
                        Location request timed out. You can still explore using the map.
                    </span>
                )}
                {locationStatus === "unsupported" && (
                    <span className="error">
                        Your browser doesn't support location access.
                    </span>
                )}
                {locationStatus === "idle" && (
                    <span>Search a destination above or explore the map.</span>
                )}
                {!["idle", "loading", "success"].includes(locationStatus) && (
                    <button type="button" onClick={onRetryLocation}>
                        Try again
                    </button>
                )}
            </div>

            {mapError && (
                <div className="wb-map-error" role="status">
                    {mapError}
                    <button type="button" onClick={fetchMapData}>
                        Retry
                    </button>
                </div>
            )}

            <div className="wb-map-canvas" ref={mapElementRef} />

            {hoveredProperty && (
                <div
                    className="wb-map-hover-preview"
                    onMouseEnter={() => {
                        if (previewTimerRef.current) {
                            window.clearTimeout(previewTimerRef.current);
                        }
                        previewTimerRef.current = null;
                    }}
                    onMouseLeave={() => setHoveredProperty(null)}
                >
                    {hoveredProperty.cover_image && (
                        <img
                            className="wb-map-hover-preview-image"
                            src={hoveredProperty.cover_image}
                            alt={hoveredProperty.listing_title || "Property"}
                        />
                    )}

                    <div className="wb-map-hover-preview-content">
                        <strong>
                            {hoveredProperty.listing_title || "WaterBNB stay"}
                        </strong>

                        <span className="wb-map-hover-preview-location">
                            {hoveredProperty.city || hoveredProperty.address || ""}
                        </span>

                        <div className="wb-map-hover-preview-details">
                            <b>{money(hoveredProperty.price_per_night)} / night</b>
                            <span>{hoveredProperty.maximum_capacity || 1} guests</span>
                        </div>

                        <small>
                            {Number(hoveredProperty.booking_count) || 0} bookings
                        </small>
                    </div>
                </div>
            )}

            <div className="wb-map-footer">
                <span><i className="wb-map-legend-property" /> Properties</span>
                {userLocation && (
                    <span><i className="wb-map-legend-user" /> Your location</span>
                )}
                <small>Popularity reflects confirmed and completed bookings</small>
            </div>
        </aside>
    );
}


function PropertyCard({ property }) {
    return (
        <a href={propertyHref(property)} className="wb-property-card">
            <div className="wb-property-image-wrap">
                {property.cover_image ? (
                    <img
                        src={property.cover_image}
                        alt={property.listing_title || "Property"}
                        loading="lazy"
                    />
                ) : (
                    <div className="wb-image-placeholder">⌂</div>
                )}
            </div>

            <div className="wb-property-info">
                <div className="wb-property-heading">
                    <h3>{property.listing_title || "Beautiful stay"}</h3>
                </div>

                <p className="wb-property-location">
                    {property.city || property.address || "India"}
                </p>

                <p className="wb-property-meta">
                    {property.property_type || "Property"} ·{" "}
                    {property.maximum_capacity || 1} guests
                </p>

                {property.booking_arrangement && (
                    <p className="wb-property-meta">
                        {property.booking_arrangement}
                    </p>
                )}

                <div className="wb-property-price">
                    <strong>{money(property.price_per_night)}</strong>
                    <span> / night</span>
                </div>
            </div>
        </a>
    );
}

function PropertyRail({ title, properties, loading = false }) {
    return (
        <section className="wb-city-rail-section">
            <div className="wb-listings-heading">
                <div>
                    <span className="wb-eyebrow">EXPLORE BY CITY</span>
                    <h2>{title}</h2>
                    <p>
                        {loading
                            ? "Finding stays..."
                            : `${properties.length} stays to discover`}
                    </p>
                </div>
            </div>

            {loading ? (
                <div className="wb-property-rail">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div className="wb-skeleton-card" key={index}>
                            <div className="wb-skeleton-image" />
                            <div className="wb-skeleton-line" />
                            <div className="wb-skeleton-line short" />
                        </div>
                    ))}
                </div>
            ) : properties.length ? (
                <div className="wb-property-rail">
                    {properties.map((property, index) => (
                        <PropertyCard
                            key={property.name || `${title}-${index}`}
                            property={property}
                        />
                    ))}
                </div>
            ) : (
                <p className="wb-city-rail-empty">
                    No stays available here yet.
                </p>
            )}
        </section>
    );
}

function FilterPopover({ label, active, children, onClear }) {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        function handleOutsideClick(e) {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
            }
        }

        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    return (
        <div className="wb-filter-wrap" ref={wrapperRef}>
            <button
                className={`wb-filter-button ${active ? "active" : ""} ${open ? "opened" : ""}`}
                onClick={() => setOpen(!open)}
                type="button"
            >
                {label}
                <span className="wb-chevron">{open ? "⌃" : "⌄"}</span>
            </button>

            {open && (
                <div className="wb-filter-popover">
                    <div className="wb-popover-content">{children}</div>

                    <div className="wb-popover-footer">
                        {onClear && (
                            <button className="wb-text-button" onClick={onClear}>
                                Clear
                            </button>
                        )}
                        <button
                            className="wb-dark-button"
                            onClick={() => setOpen(false)}
                        >
                            Done
                        </button>
                    </div>
        </div>
            )}
        </div>
    );
}

function Counter({ label, description, value, onChange, min = 0 }) {
    return (
        <div className="wb-counter-row">
            <div>
                <strong>{label}</strong>
                {description && <small>{description}</small>}
            </div>

            <div className="wb-counter">
                <button
                    type="button"
                    disabled={value <= min}
                    onClick={() => onChange(Math.max(min, value - 1))}
                >
                    −
                </button>
                <span>{value}</span>
                <button
                    type="button"
                    onClick={() => onChange(value + 1)}
                >
                    +
                </button>
            </div>
        </div>
    );
}
function PriceDistribution({ properties, min, max, onMinChange, onMaxChange }) {
    const prices = properties
        .map(p => Number(p.price_per_night || 0))
        .filter(p => p > 0);

    const lowest = prices.length ? Math.min(...prices) : 0;
    const highest = prices.length ? Math.max(...prices) : 10000;

    const minValue = min === "" ? lowest : Number(min);
    const maxValue = max === "" ? highest : Number(max);

    const range = Math.max(1, highest - lowest);
    const binCount = 30;
    const binSize = range / binCount;

    const bins = Array.from({ length: binCount }, () => 0);

    prices.forEach(price => {
        const index = Math.min(
            binCount - 1,
            Math.floor((price - lowest) / binSize)
        );

        bins[index]++;
    });

    const maxBin = Math.max(1, ...bins);

    const leftPercent = ((minValue - lowest) / range) * 100;
    const rightPercent = ((maxValue - lowest) / range) * 100;

    return (
        <div className="wb-price-range-ui">

            <div className="wb-price-range-title">
                <h3>Price range</h3>
                <p>Trip price, includes all fees</p>
            </div>

            {/* HISTOGRAM */}
            <div className="wb-price-chart">
                <div className="wb-price-chart-range">
                    <span>Selected nightly range</span>
                    <strong>{money(minValue)} – {money(maxValue)}</strong>
                </div>

                <div className="wb-price-bars">
                    {bins.map((count, index) => {
                        const binStart = lowest + index * binSize;
                        const binEnd = binStart + binSize;

                        const selected =
                            binEnd >= minValue &&
                            binStart <= maxValue;

                        return (
                            <div
                                key={index}
                                className={`wb-price-bar ${selected ? "in-range" : ""}`}
                                style={{
                                    height: `${Math.max(
                                        3,
                                        (count / maxBin) * 100
                                    )}%`
                                }}
                                title={`${money(binStart)} – ${money(binEnd)} (${count})`}
                            />
                        );
                    })}
                </div>
            </div>

            {/* SINGLE DUAL-HANDLE SLIDER */}
            <div className="wb-range-slider">
                <div className="wb-range-track">
                    <div
                        className="wb-range-selected"
                        style={{
                            left: `${leftPercent}%`,
                            width: `${Math.max(0, rightPercent - leftPercent)}%`
                        }}
                    />
                </div>

                <input
                    className="wb-range-input wb-range-min"
                    type="range"
                    min={lowest}
                    max={highest}
                    step={Math.max(1, Math.round(range / 100))}
                    value={minValue}
                    onChange={(e) => {
                        const value = Number(e.target.value);
                        onMinChange(String(Math.min(value, maxValue)));
                    }}
                />

                <input
                    className="wb-range-input wb-range-max"
                    type="range"
                    min={lowest}
                    max={highest}
                    step={Math.max(1, Math.round(range / 100))}
                    value={maxValue}
                    onChange={(e) => {
                        const value = Number(e.target.value);
                        onMaxChange(String(Math.max(value, minValue)));
                    }}
                />
            </div>

            {/* MIN/MAX VALUES */}
            <div className="wb-range-labels">
                <div>
                    <span>Minimum</span>
                    <strong>{money(minValue)}</strong>
                </div>

                <div>
                    <span>Maximum</span>
                    <strong>{money(maxValue)}</strong>
                </div>
            </div>

            <div className="wb-price-range-summary">
                {prices.filter(p => p >= minValue && p <= maxValue).length}
                {" "}properties within this range
            </div>

        </div>
    );
}

export default function Properties() {
    const [headerHidden, setHeaderHidden] = useState(false);
    const lastScrollYRef = useRef(0);

    useEffect(() => {
        let ticking = false;

        function handleScroll() {
            if (ticking) return;
            ticking = true;

            window.requestAnimationFrame(() => {
                const currentY = window.scrollY;
                const previousY = lastScrollYRef.current;
                const difference = currentY - previousY;

                if (currentY < 80) {
                    setHeaderHidden(false);
                } else if (difference > 5) {
                    setHeaderHidden(true);
                } else if (difference < -5) {
                    setHeaderHidden(false);
                }

                lastScrollYRef.current = currentY;
                ticking = false;
            });
        }

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const [isHost, setIsHost] = useState(null);
    const [profileImage, setProfileImage] = useState("");
    const [searchText, setSearchText] = useState("");

    useEffect(() => {
        const currentUser = window.frappe?.session?.user;

        if (!currentUser || currentUser === "Guest") {
            setIsHost(false);
            return;
        }

        window.frappe.call({
            method: "frappe.client.get_value",
            args: {
                doctype: "User",
                filters: { name: currentUser },
                fieldname: "is_host",
            },
            callback: (response) => {
                setIsHost(Number(response?.message?.is_host) === 1);
            },
            error: (error) => {
                console.error("Could not load host status:", error);
                setIsHost(false);
            },
        });
    }, []);

    useEffect(() => {
        const currentUser = window.frappe?.session?.user;

        if (!currentUser || currentUser === "Guest") {
            setProfileImage("");
            return;
        }

        window.frappe.call({
            method: "waterbnb.api.customer.get_customer_profile",
            callback: response => {
                setProfileImage(response?.message?.user_image || "");
            },
            error: error => {
                console.error("Profile image loading failed:", error);
                setProfileImage("");
            }
        });
    }, []);

    const [selectedDestination, setSelectedDestination] = useState(null);
    const [selectedLocality, setSelectedLocality] = useState(null);
    const [selectedState, setSelectedState] = useState(null);
    const [destinationSuggestions, setDestinationSuggestions] = useState([]);
    const [destinationSuggestionsOpen, setDestinationSuggestionsOpen] = useState(false);
    const [destinationSuggestionsLoading, setDestinationSuggestionsLoading] = useState(false);
    const [activeDestinationSuggestion, setActiveDestinationSuggestion] = useState(0);
    const destinationSearchTimerRef = useRef(null);
    const destinationSearchRef = useRef(null);
    const destinationRequestRef = useRef(0);
    const suppressSearchRef = useRef(false);

    useEffect(() => {
        function handleOutsideSearchClick(event) {
            if (
                destinationSearchRef.current &&
                !destinationSearchRef.current.contains(event.target)
            ) {
                setDestinationSuggestionsOpen(false);
            }
        }

        document.addEventListener("pointerdown", handleOutsideSearchClick);

        return () => {
            document.removeEventListener("pointerdown", handleOutsideSearchClick);
        };
    }, []);

    const [propertyType, setPropertyType] = useState("");
    const [arrangement, setArrangement] = useState("");
    // Guest filters are intentionally session-only: never prefill from storage.
    const [guests, setGuests] = useState({
        adults: 1,
        children: 0,
        pets: 0
    });

    function updateGuestField(field, value) {
        setGuests(current => ({ ...current, [field]: value }));
    }

    function clearGuests() {
        setGuests({ adults: 1, children: 0, pets: 0 });
    }

    const [amenities, setAmenities] = useState([]);
    const [priceMin, setPriceMin] = useState("");
    const [priceMax, setPriceMax] = useState("");
    const [mapOpen, setMapOpen] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [nearbySearchActive, setNearbySearchActive] = useState(false);
    const [userLocation, setUserLocation] = useState(null);
    const [locationStatus, setLocationStatus] = useState("idle");
    const locationRequestedRef = useRef(false);

    const [properties, setProperties] = useState([]);
    const [cityRows, setCityRows] = useState({
        Bengaluru: [],
        Mumbai: [],
        Hyderabad: []
    });
    const [cityRowsLoading, setCityRowsLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");

    // Load the three curated city rails independently of the active search.
    useEffect(() => {
        let cancelled = false;

        async function loadCityRows() {
            setCityRowsLoading(true);

            const cities = ["Bengaluru", "Mumbai", "Hyderabad"];

            const results = await Promise.all(
                cities.map(async city => {
                    const params = new URLSearchParams({
                        search_text: city,
                        page: "1",
                        page_size: "12"
                    });

                    try {
                        const response = await fetch(
                            `/api/method/waterbnb.api.property_search.search_properties?${params}`,
                            {
                                method: "GET",
                                credentials: "same-origin",
                                headers: { Accept: "application/json" }
                            }
                        );

                        const payload = await response.json();

                        if (!response.ok || payload.exc || !payload.message) {
                            throw new Error(`Could not load ${city} stays`);
                        }

                        return [
                            city,
                            Array.isArray(payload.message.data)
                                ? payload.message.data
                                : []
                        ];
                    } catch (error) {
                        console.error(`Failed to load ${city} rail:`, error);
                        return [city, []];
                    }
                })
            );

            if (cancelled) return;

            setCityRows(Object.fromEntries(results));
            setCityRowsLoading(false);
        }

        loadCityRows();

        return () => {
            cancelled = true;
        };
    }, []);

    // Map-driven listings are used only when the user is exploring at city level.
    const [mapViewportProperties, setMapViewportProperties] = useState(null);
    const [mapViewportZoom, setMapViewportZoom] = useState(null);
    const [mapViewportLoading, setMapViewportLoading] = useState(false);

    const handleMapViewportData = useCallback((data) => {
        setMapViewportZoom(data.zoom);
        setMapViewportLoading(Boolean(data.loading));

        if (data.loading) return;

        setMapViewportProperties(
            data.zoom > 10 && Array.isArray(data.properties)
                ? data.properties
                : null
        );
    }, []);
    const requestUserLocation = useCallback(() => {
        if (!navigator.geolocation) {
            setLocationStatus("unsupported");
            return;
        }
        setLocationStatus("loading");
        navigator.geolocation.getCurrentPosition(
            position => {
                setUserLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });
                setLocationStatus("success");

                if (locationRequestedRef.current) {
                    locationRequestedRef.current = false;
                    setMapOpen(false);
                }
            },
            error => {
                setUserLocation(null);
                locationRequestedRef.current = false;
                setMapOpen(false);

                if (error.code === error.PERMISSION_DENIED) setLocationStatus("denied");
                else if (error.code === error.POSITION_UNAVAILABLE) setLocationStatus("unavailable");
                else setLocationStatus("timeout");
            },
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
        );
    }, []);

    function toggleMap() {
        setMapOpen(opening => !opening);
    }

    function handleNearbySelection() {
        // Prevent the empty search field from triggering an unfiltered search.
        suppressSearchRef.current = true;

        setDestinationSuggestionsOpen(false);
        setDestinationSuggestions([]);
        setSelectedDestination(null);
        setSelectedLocality(null);
        setSelectedState(null);
        setSearchText("");
        setNearbySearchActive(true);
        setHasSearched(true);
        setUserLocation(null);
        setMapOpen(false);
        setProperties([]);
        setTotal(0);

        // Open the map only after geolocation succeeds.
        locationRequestedRef.current = true;
        requestUserLocation();
    }


    const pageSize = 12;

    // null means the map has not reported its viewport yet.
    const [visibleMapPropertyNames, setVisibleMapPropertyNames] = useState(null);

    const handleVisibleMapPropertiesChange = useCallback((names) => {
        setVisibleMapPropertyNames(names);
    }, []);

    const activeFilterCount =
        Number(Boolean(propertyType)) +
        Number(Boolean(arrangement)) +
        Number(guests.adults > 1 || guests.children > 0 || guests.pets > 0) +
        Number(amenities.length > 0) +
        Number(priceMin !== "" || priceMax !== "");

    const searchTimerRef = useRef(null);
    const requestSequenceRef = useRef(0);

    const searchProperties = useCallback(async (nextPage = 1, append = false) => {
        const requestId = ++requestSequenceRef.current;
        if (append) setLoadingMore(true);
        else setLoading(true);

        setError("");

        const params = new URLSearchParams();
        params.set("page", String(nextPage));
        params.set("page_size", String(pageSize));

        if (selectedLocality?.locality_id) {
            params.set("locality", selectedLocality.locality_id);
        } else if (selectedDestination?.destination_id) {
            params.set("destination", selectedDestination.destination_id);
        } else if (selectedState?.state_id) {
            params.set("state", selectedState.state_id);
        } else if (searchText.trim()) {
            params.set("search_text", searchText.trim());
        } else if (userLocation) {
            params.set("center_lat", String(userLocation.latitude));
            params.set("center_lon", String(userLocation.longitude));
            params.set("radius_km", "50");
        }

        if (propertyType) {
            params.set("property_type", propertyType);
        }

        if (arrangement) {
            params.set("booking_arrangement", arrangement);
        }

        const minimumGuests = guests.adults + guests.children;

        if (minimumGuests > 1 || guests.pets > 0) {
            params.set("minimum_guests", String(minimumGuests + guests.pets));
        }

        if (amenities.length) {
            params.set("amenities", JSON.stringify(amenities));
        }

        try {
            const response = await fetch(
                `/api/method/waterbnb.api.property_search.search_properties?${params}`,
                {
                    method: "GET",
                    credentials: "same-origin",
                    headers: { Accept: "application/json" }
                }
            );

            const payload = await response.json();

            if (!response.ok || payload.exc || !payload.message) {
                throw new Error("Property search failed.");
            }

            const result = payload.message;
            const data = Array.isArray(result.data) ? result.data : [];
            const totalCount = Number(result.pagination?.total ?? data.length);

            if (requestId !== requestSequenceRef.current) return;

            // Keep the fetched data unfiltered. Price is applied locally below,
            // so dragging the price handles never causes another API request.
            setProperties(prev => append ? [...prev, ...data] : data);
            setTotal(totalCount);
            setPage(nextPage);
        } catch (err) {
            if (requestId !== requestSequenceRef.current) return;
            console.error(err);
            setError("Couldn't load stays. Please try again.");
            if (!append) setProperties([]);
        } finally {
            if (requestId === requestSequenceRef.current) {
                setLoading(false);
                setLoadingMore(false);
            }
        }
    }, [
        searchText,
        selectedDestination,
        selectedLocality,
        selectedState,
        propertyType,
        arrangement,
        guests,
        amenities,
        userLocation,
        nearbySearchActive
    ]);

    // Debounced search for filter and destination changes. A request sequence
    // prevents stale responses from replacing newer results.
    useEffect(() => {
        if (suppressSearchRef.current) {
            suppressSearchRef.current = false;
            return;
        }

        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        searchTimerRef.current = setTimeout(() => searchProperties(1, false), 350);

        return () => {
            if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        };
    }, [searchText, selectedDestination, selectedLocality, selectedState, propertyType, arrangement, guests, amenities, userLocation, searchProperties]);


    async function fetchDestinationSuggestions(query) {
        const requestId = ++destinationRequestRef.current;

        if (destinationSearchTimerRef.current) {
            clearTimeout(destinationSearchTimerRef.current);
        }

        if (query.trim().length > 0 && query.trim().length < 2) {
            setDestinationSuggestions([]);
            setDestinationSuggestionsOpen(true);
            setDestinationSuggestionsLoading(false);
            return;
        }

        // Open immediately; fetch default destinations for an empty query.
        setDestinationSuggestionsOpen(true);

        destinationSearchTimerRef.current = setTimeout(async () => {
            setDestinationSuggestionsLoading(true);

            try {
                const params = new URLSearchParams({
                    search_text: query.trim(),
                    limit: "8"
                });

                const response = await fetch(
                    `/api/method/waterbnb.api.destination_search.search_destinations?${params}`,
                    {
                        method: "GET",
                        credentials: "same-origin",
                        headers: { Accept: "application/json" }
                    }
                );

                const payload = await response.json();

                if (!response.ok || payload.exc || !payload.message) {
                    throw new Error("Destination search failed.");
                }

                if (requestId !== destinationRequestRef.current) return;

                const states = Array.isArray(payload.message.states)
                    ? payload.message.states.map(item => ({
                        ...item,
                        suggestionType: "state"
                    }))
                    : [];

                const destinations = Array.isArray(payload.message.destinations)
                    ? payload.message.destinations.map(item => ({
                        ...item,
                        suggestionType: "destination"
                    }))
                    : [];

                const localities = Array.isArray(payload.message.localities)
                    ? payload.message.localities.map(item => ({
                        ...item,
                        suggestionType: "locality"
                    }))
                    : [];

                const results = [...states, ...destinations, ...localities];
                setDestinationSuggestions(results);
                setDestinationSuggestionsOpen(results.length > 0);
                setActiveDestinationSuggestion(0);
            } catch (error) {
                if (requestId !== destinationRequestRef.current) return;
                console.error("Destination autocomplete failed:", error);
                setDestinationSuggestions([]);
                setDestinationSuggestionsOpen(false);
            } finally {
                if (requestId === destinationRequestRef.current) {
                    setDestinationSuggestionsLoading(false);
                }
            }
        }, 220);
    }

    function handleDestinationInput(value) {
        suppressSearchRef.current = true;
        setNearbySearchActive(false);
        setSearchText(value);
        setSelectedDestination(null);
        setSelectedLocality(null);
        setSelectedState(null);
        setActiveDestinationSuggestion(0);

        if (userLocation) setUserLocation(null);

        fetchDestinationSuggestions(value);
    }

    function chooseSuggestion(suggestion) {
        if (destinationSearchTimerRef.current) {
            clearTimeout(destinationSearchTimerRef.current);
        }

        destinationRequestRef.current += 1;
        setDestinationSuggestionsLoading(false);
        setDestinationSuggestions([]);
        setDestinationSuggestionsOpen(false);
        setActiveDestinationSuggestion(0);
        setNearbySearchActive(false);
        setUserLocation(null);
        setHasSearched(true);

        if (suggestion.suggestionType === "state") {
            setSelectedDestination(null);
            setSelectedLocality(null);
            setSelectedState(suggestion);
        } else if (suggestion.suggestionType === "locality") {
            setSelectedDestination(null);
            setSelectedState(null);
            setSelectedLocality(suggestion);
        } else {
            setSelectedLocality(null);
            setSelectedState(null);
            setSelectedDestination(suggestion);
        }

        setSearchText(suggestion.name);
        setMapOpen(false);
        setMapViewportProperties(null);
        setMapViewportZoom(null);
        setMapViewportLoading(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function handleDestinationKeyDown(event) {
        if (event.key === "ArrowDown" && destinationSuggestions.length) {
            event.preventDefault();
            setDestinationSuggestionsOpen(true);
            setActiveDestinationSuggestion(index =>
                Math.min(index + 1, destinationSuggestions.length - 1)
            );
            return;
        }

        if (event.key === "ArrowUp" && destinationSuggestions.length) {
            event.preventDefault();
            setActiveDestinationSuggestion(index => Math.max(index - 1, 0));
            return;
        }

        if (event.key === "Escape") {
            setDestinationSuggestionsOpen(false);
            return;
        }

        if (event.key === "Enter") {
            event.preventDefault();

            if (destinationSuggestionsOpen && destinationSuggestions.length) {
                chooseSuggestion(
                    destinationSuggestions[activeDestinationSuggestion] ||
                    destinationSuggestions[0]
                );
            } else {
                searchNow();
            }
        }
    }

    const displayProperties = useMemo(() => properties.filter(property => {
        const price = Number(property.price_per_night || 0);
        if (priceMin !== "" && price < Number(priceMin)) return false;
        if (priceMax !== "" && price > Number(priceMax)) return false;
        return true;
    }), [properties, priceMin, priceMax]);

    const useMapViewport =
        mapOpen && mapViewportZoom !== null && mapViewportZoom > 10;

    const mapVisibleProperties = useMemo(() => {
        const source = useMapViewport
            ? mapViewportProperties || []
            : displayProperties;

        return source.filter(property => {
            const price = Number(property.price_per_night || 0);

            if (priceMin !== "" && price < Number(priceMin)) return false;
            if (priceMax !== "" && price > Number(priceMax)) return false;

            return true;
        });
    }, [
        useMapViewport,
        mapViewportProperties,
        displayProperties,
        priceMin,
        priceMax
    ]);

    function toggleAmenity(amenity) {
        setAmenities(prev =>
            prev.includes(amenity)
                ? prev.filter(a => a !== amenity)
                : [...prev, amenity]
        );
    }

    function resetFilters() {
        setPropertyType("");
        setArrangement("");
        clearGuests();
        setAmenities([]);
        setPriceMin("");
        setPriceMax("");
        setSelectedDestination(null);
        setSearchText("");
    }

    function searchNow() {
        if (searchTimerRef.current) {
            clearTimeout(searchTimerRef.current);
        }

        setDestinationSuggestionsOpen(false);
        setError("");

        // Empty search returns to the original Explore experience.
        if (!searchText.trim()) {
            const hadLocationSelection = Boolean(
                selectedDestination ||
                selectedLocality ||
                selectedState ||
                nearbySearchActive ||
                userLocation
            );

            setSelectedDestination(null);
            setSelectedLocality(null);
            setSelectedState(null);
            setNearbySearchActive(false);
            setUserLocation(null);

            setHasSearched(false);
            setMapOpen(false);
            setMapViewportProperties(null);
            setMapViewportZoom(null);
            setMapViewportLoading(false);

            // If no search state changed, the normal search effect will not
            // run, so explicitly reload the default Explore listings.
            if (!hadLocationSelection) {
                searchProperties(1, false);
            }

            return;
        }

        // A non-empty search shows the normal results grid.
        setHasSearched(true);
        setMapOpen(false);
        setMapViewportProperties(null);
        setMapViewportZoom(null);
        setMapViewportLoading(false);

        searchProperties(1, false);
    }

    const hasMore = properties.length < total;

    return (
        <div className={`wb-discovery ${mapOpen ? "wb-map-open" : ""}`}>
            {/* HEADER */}
            <header
                className={`wb-discovery-header ${headerHidden ? "wb-header-hidden" : ""}`}
            >
                <a className="wb-brand" href="/properties">
                    <span className="wb-brand-icon">⌂</span>
                    <span>WaterBNB</span>
                </a>

                <div className="wb-header-center">
                <span className="wb-header-link">
                    Explore stays
                </span>
            </div>

                <div className="wb-header-actions">
                    <a
                        className="wb-host-link"
                        href={isHost === null ? undefined : (isHost ? "/host" : "/becomehost")}
                        aria-disabled={isHost === null}
                        onClick={event => {
                            if (isHost === null) event.preventDefault();
                        }}
                    >
                        {isHost === null
                            ? "Checking..."
                            : isHost
                                ? "Host Hub ↗"
                                : "Become a host ↗"}
                    </a>

                    <a
                        className="wb-profile-link"
                        href={
                            window.frappe?.session?.user &&
                            window.frappe.session.user !== "Guest"
                                ? "/user"
                                : "/account?redirect-to=/user"
                        }
                        aria-label="My account"
                        title="My account"
                    >
                        {profileImage ? (
                            <img
                                src={profileImage}
                                alt="Profile"
                                className="wb-navbar-profile-image"
                            />
                        ) : (
                            <svg
                            viewBox="0 0 24 24"
                            width="19"
                            height="19"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="8" r="3.5" />
                            <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5" />
                        </svg>
                        )}
                    </a>
                </div>
            </header>

            {/* SEARCH */}
            <section className="wb-search-section">
                <div className="wb-search-bar">
                    <div className="wb-search-destination" ref={destinationSearchRef}>
                        <label>Where</label>
                        <input
                            value={searchText}
                            onChange={e => handleDestinationInput(e.target.value)}
                            onKeyDown={handleDestinationKeyDown}
                            onFocus={() => {
                                setDestinationSuggestionsOpen(true);
                                fetchDestinationSuggestions(searchText);
                            }}
                            placeholder="Search destinations"
                            autoComplete="off"
                            aria-autocomplete="list"
                            aria-expanded={destinationSuggestionsOpen}
                            aria-controls="wb-destination-suggestions"
                        />

                        {destinationSuggestionsOpen && (
                            <div
                                className="wb-destination-suggestions"
                                id="wb-destination-suggestions"
                                role="listbox"
                            >
                                <button
                                    type="button"
                                    className="wb-nearby-suggestion"
                                    role="option"
                                    aria-selected="false"
                                    onMouseDown={event => event.preventDefault()}
                                    onClick={handleNearbySelection}
                                >
                                    <span className="wb-nearby-icon">
                                        <svg viewBox="0 0 24 24" width="22" height="22"
                                            fill="none" stroke="currentColor"
                                            strokeWidth="1.8" strokeLinecap="round"
                                            strokeLinejoin="round">
                                            <path d="M12 22s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z"/>
                                            <circle cx="12" cy="10" r="2.5"/>
                                        </svg>
                                    </span>
                                    <span className="wb-nearby-copy">
                                        <strong>Nearby</strong>
                                        <small>Find stays around your location</small>
                                    </span>
                                    <span className="wb-nearby-action">Use my location</span>
                                </button>

                                {destinationSuggestions.some(item =>
                                    item.suggestionType === "state"
                                ) && (
                                    <>
                                        <div className="wb-suggestions-heading">
                                            States
                                        </div>

                                        {destinationSuggestions.map((item, index) =>
                                            item.suggestionType !== "state" ? null : (
                                                <button
                                                    type="button"
                                                    key={`state-${item.state_id}`}
                                                    className={`wb-destination-suggestion ${
                                                        index === activeDestinationSuggestion ? "active" : ""
                                                    }`}
                                                    role="option"
                                                    aria-selected={index === activeDestinationSuggestion}
                                                    onMouseDown={event => event.preventDefault()}
                                                    onMouseEnter={() => setActiveDestinationSuggestion(index)}
                                                    onClick={() => chooseSuggestion(item)}
                                                >
                                                    <span className="wb-destination-suggestion-copy">
                                                        <strong>{item.name}</strong>
                                                    </span>
                                                    <span className="wb-destination-suggestion-type">
                                                        State
                                                    </span>
                                                </button>
                                            )
                                        )}
                                    </>
                                )}

                                {destinationSuggestions.some(item =>
                                    item.suggestionType === "destination"
                                ) && (
                                    <>
                                        <div className="wb-suggestions-heading">
                                            Suggested cities
                                        </div>

                                        {destinationSuggestions.map((item, index) =>
                                            item.suggestionType !== "destination" ? null : (
                                                <button
                                                    type="button"
                                                    key={`destination-${item.destination_id}`}
                                                    className={`wb-destination-suggestion wb-destination-city-suggestion ${
                                                        index === activeDestinationSuggestion ? "active" : ""
                                                    }`}
                                                    role="option"
                                                    aria-selected={index === activeDestinationSuggestion}
                                                    onMouseDown={event => event.preventDefault()}
                                                    onMouseEnter={() => setActiveDestinationSuggestion(index)}
                                                    onClick={() => chooseSuggestion(item)}
                                                >

                                                    <span className="wb-destination-suggestion-copy">
                                                        <strong>{item.name}</strong>
                                                    </span>
                                                </button>
                                            )
                                        )}
                                    </>
                                )}

                                {destinationSuggestions.some(item =>
                                    item.suggestionType === "locality"
                                ) && (
                                    <>
                                        <div className="wb-suggestions-heading">
                                            Localities
                                        </div>

                                        {destinationSuggestions.map((item, index) =>
                                            item.suggestionType !== "locality" ? null : (
                                                <button
                                                    type="button"
                                                    key={`locality-${item.locality_id}`}
                                                    className={`wb-destination-suggestion ${
                                                        index === activeDestinationSuggestion ? "active" : ""
                                                    }`}
                                                    role="option"
                                                    aria-selected={index === activeDestinationSuggestion}
                                                    onMouseDown={event => event.preventDefault()}
                                                    onMouseEnter={() => setActiveDestinationSuggestion(index)}
                                                    onClick={() => chooseSuggestion(item)}
                                                >
                                                    <span className="wb-destination-suggestion-icon">⌖</span>
                                                    <span className="wb-destination-suggestion-copy">
                                                        <strong>{item.name}</strong>
                                                        <small>
                                                            {[item.city_name, item.state]
                                                                .filter(Boolean)
                                                                .join(", ")}
                                                        </small>
                                                    </span>
                                                    <span className="wb-destination-suggestion-type">
                                                        Locality
                                                    </span>
                                                </button>
                                            )
                                        )}
                                    </>
                                )}

                                {!destinationSuggestionsLoading &&
                                    destinationSuggestions.length === 0 &&
                                    searchText.trim().length >= 2 && (
                                        <div className="wb-suggestions-empty">
                                            No matching cities or localities
                                        </div>
                                    )}
                            </div>
                        )}

                        {destinationSuggestionsLoading && (
                            <span className="wb-destination-loading">
                                Finding destinations…
                            </span>
                        )}
                    </div>

                    <div className="wb-search-divider" />

                    <button className="wb-search-button" onClick={searchNow}>
                        <span>⌕</span>
                        Search
                    </button>
                </div>

                {/* FILTERS */}
                <div className="wb-filters">
                    <FilterPopover
                        label={propertyType || "Property type"}
                        active={!!propertyType}
                        onClear={() => setPropertyType("")}
                    >
                        <h3>Property type</h3>
                        {PROPERTY_TYPES.map(type => (
                            <button
                                key={type}
                                className={`wb-option ${propertyType === type ? "selected" : ""}`}
                                onClick={() => setPropertyType(propertyType === type ? "" : type)}
                            >
                                {type}
                                {propertyType === type && <span>✓</span>}
                            </button>
                        ))}
                    </FilterPopover>

                    <FilterPopover
                        label={arrangement || "Stay"}
                        active={!!arrangement}
                        onClear={() => setArrangement("")}
                    >
                        <h3>Booking arrangement</h3>
                        {ARRANGEMENTS.map(item => (
                            <button
                                key={item}
                                className={`wb-option ${arrangement === item ? "selected" : ""}`}
                                onClick={() => setArrangement(arrangement === item ? "" : item)}
                            >
                                {item}
                                {arrangement === item && <span>✓</span>}
                            </button>
                        ))}
                    </FilterPopover>

                    <FilterPopover
                        label={
                            guests.adults + guests.children > 1 || guests.pets
                                ? `${guests.adults + guests.children} guests`
                                : "Guests"
                        }
                        active={guests.adults > 1 || guests.children > 0 || guests.pets > 0}
                        onClear={clearGuests}
                    >
                        <h3>Who is coming?</h3>
                        <Counter
                            label="Adults"
                            description="Age 13+"
                            value={guests.adults}
                            min={1}
                            onChange={v => updateGuestField("adults", v)}
                        />
                        <Counter
                            label="Children"
                            description="Ages 2–12"
                            value={guests.children}
                            onChange={v => updateGuestField("children", v)}
                        />
                        <Counter
                            label="Pets"
                            description="Bringing pets"
                            value={guests.pets}
                            onChange={v => updateGuestField("pets", v)}
                        />
                    </FilterPopover>

                    <FilterPopover
    label={
        priceMin !== "" || priceMax !== ""
            ? `${money(priceMin || 0)} – ${money(priceMax || 0)}`
            : "Price"
    }
    active={priceMin !== "" || priceMax !== ""}
    onClear={() => {
        setPriceMin("");
        setPriceMax("");
    }}
>
    <h3>Price per night</h3>
    <p className="wb-price-subtitle">
        Choose your budget for each night
    </p>

    <PriceDistribution
        properties={properties}
        min={priceMin}
        max={priceMax}
        onMinChange={setPriceMin}
        onMaxChange={setPriceMax}
    />
</FilterPopover>

                    <FilterPopover
                        label={amenities.length ? `Amenities · ${amenities.length}` : "Amenities"}
                        active={amenities.length > 0}
                        onClear={() => setAmenities([])}
                    >
                        <h3>What amenities do you need?</h3>
                        <div className="wb-amenities-grid">
                            {AMENITIES.map(amenity => (
                                <button
                                    key={amenity}
                                    className={`wb-amenity-option ${amenities.includes(amenity) ? "selected" : ""}`}
                                    onClick={() => toggleAmenity(amenity)}
                                >
                                    {amenities.includes(amenity) ? "✓ " : ""}
                                    {amenity}
                                </button>
                            ))}
                        </div>
                    </FilterPopover>

                    {activeFilterCount > 0 && (
                        <button className="wb-clear-all" onClick={resetFilters}>
                            Clear all
                        </button>
                    )}
                </div>
    </section>

            {/* LISTINGS */}
            <section className="wb-listings-section">
                <div className="wb-listings-heading">
                    <div>
                        <span className="wb-eyebrow">CURATED FOR YOU</span>
                        <h2>
                            {searchText ? `Stays in ${searchText}` : "Places worth staying in"}
                        </h2>
                        <p>
                            {total
                                ? `${total.toLocaleString("en-IN")} places to discover`
                                : "Discover your next stay"}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="wb-error">
                        {error}
                        <button onClick={() => searchProperties(1)}>Retry</button>
                    </div>
                )}

                {hasSearched && (
                    <div className="wb-view-controls" role="group" aria-label="Choose results view">
                        <button
                            type="button"
                            className={`wb-view-button ${!mapOpen ? "active" : ""}`}
                            aria-pressed={!mapOpen}
                            onClick={() => {
                                setMapOpen(false);
                                setVisibleMapPropertyNames(null);
                            }}
                        >
                            <span aria-hidden="true">☷</span>
                            List
                        </button>
                        <button
                            type="button"
                            className={`wb-view-button ${mapOpen ? "active" : ""}`}
                            aria-pressed={mapOpen}
                            onClick={() => {
                                setMapOpen(true);
                                setVisibleMapPropertyNames(null);
                            }}
                        >
                            <span aria-hidden="true">⌖</span>
                            Map
                        </button>
                    </div>
                )}

                {mapOpen && hasSearched ? (
                    <PropertiesMap
                        userLocation={userLocation}
                        locationStatus={locationStatus}
                        focusUserLocation={nearbySearchActive}
                        onRetryLocation={requestUserLocation}
                        onClose={() => {
                            setMapOpen(false);
                            setVisibleMapPropertyNames(null);
                        }}
                        onViewportDataChange={handleMapViewportData}
                        propertyType={propertyType}
                        arrangement={arrangement}
                        guests={guests}
                        amenities={amenities}
                        priceMin={priceMin}
                        priceMax={priceMax}
                        searchText={searchText}
                        selectedDestination={selectedDestination}
                        selectedLocality={selectedLocality}
                        selectedState={selectedState}
                    />
                ) : (loading ? (
                    <div className="wb-loading-grid">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div className="wb-skeleton-card" key={i}>
                                <div className="wb-skeleton-image" />
                                <div className="wb-skeleton-line" />
                                <div className="wb-skeleton-line short" />
                            </div>
                        ))}
                    </div>
                ) : displayProperties.length ? (
                    <>
                        <div className={`wb-property-grid ${!hasSearched && !mapOpen ? "wb-property-rail" : ""}`}>
                            {displayProperties.map((property, index) => (
                                <PropertyCard
                                    key={property.name || index}
                                    property={property}
                                />
                            ))}
                        </div>

                    </>
                ) : (
                    !loading && (
                        <div className="wb-empty-state">
                            <div className="wb-empty-icon">⌂</div>
                            <h3>{mapOpen ? "No stays in this area" : "No stays found"}</h3>
                            <p>
                                {mapOpen
                                    ? "Move the map or zoom out to explore more stays."
                                    : searchText.trim() &&
                                      !selectedDestination?.destination_id &&
                                      !selectedLocality?.locality_id &&
                                      !selectedState?.state_id
                                        ? `No stays found relating to "${searchText.trim()}". Try another destination.`
                                        : "Try changing your filters or exploring another destination."}
                            </p>
                            <button className="wb-dark-button" onClick={resetFilters}>
                                Reset filters
                            </button>
                        </div>
                    )
                ))}
            </section>

            {!hasSearched && (
                <div className="wb-city-rails">
                    <PropertyRail
                        title="Places worth staying in Bengaluru"
                        properties={cityRows.Bengaluru}
                        loading={cityRowsLoading}
                    />

                    <PropertyRail
                        title="Places worth staying in Mumbai"
                        properties={cityRows.Mumbai}
                        loading={cityRowsLoading}
                    />

                    <PropertyRail
                        title="Places worth staying in Hyderabad"
                        properties={cityRows.Hyderabad}
                        loading={cityRowsLoading}
                    />
                </div>
            )}

            {/* DESTINATIONS */}
            <section className="wb-destinations-section">
                <div className="wb-section-heading">
                    <div>
                        <span className="wb-eyebrow">FIND YOUR NEXT ESCAPE</span>
                        <h1>Explore destinations</h1>
                        <p>Somewhere new. Somewhere you belong.</p>
                    </div>
                </div>

                <div className="wb-destination-grid">
                    {DESTINATIONS.map(destination => (
                        <button
                            key={destination.name}
                            className="wb-destination-card"
                            onClick={() => {
                                setSearchText(destination.name);
                                setHasSearched(true);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                        >
                            <img src={destination.image} alt={destination.name} />
                            <div className="wb-destination-overlay">
                                <strong>{destination.name}</strong>
                                <span>Explore stays →</span>
                            </div>
                        </button>
                    ))}
                </div>
    </section>

            {/* A.Q.U.A. ASSISTANT */}
            <AquaAssistant />

            {/* FOOTER */}
            <footer className="wb-discovery-footer">
                <div className="wb-brand">
                    <span className="wb-brand-icon">⌂</span>
                    <span>WaterBNB</span>
                </div>
                <p>Find places that feel like home.</p>
            </footer>
        </div>
    );
}