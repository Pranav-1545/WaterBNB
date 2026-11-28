import React, { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import {
    MapContainer,
    Marker,
    Popup,
    TileLayer,
    Circle,
    Polyline,
    useMap,
    useMapEvents,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./NearbyPlacesMap.css";

import {
    findNearbyPlaces,
    findNearbyLocations,
    findNearbyRoute,
} from "./nearbyPlacesService";

const CATEGORIES = [
    ["groceries", "Groceries"],
    ["transport", "Transport"],
    ["restaurants", "Restaurants"],
    ["pharmacy", "Pharmacies"],
    ["hospitals", "Hospitals"],
    ["fuel", "Fuel"],
];

const propertyIcon = L.divIcon({
    className: "nearby-property-marker",
    html: "<span>⌂</span>",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
});

const placeIcon = L.divIcon({
    className: "nearby-place-marker",
    html: "<span></span>",
    iconSize: [20, 20],
    iconAnchor: [10, 10],
});

const selectedPlaceIcon = L.divIcon({
    className: "nearby-place-marker nearby-place-marker-selected",
    html: "<span></span>",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
});

function MapInteractions({ onMapClick }) {
    useMapEvents({
        click() {
            onMapClick();
        },
    });

    return null;
}

function RouteViewport({ coordinates }) {
    const map = useMap();

    useEffect(() => {
        if (!coordinates?.length) return;

        const bounds = L.latLngBounds(coordinates);

        if (bounds.isValid()) {
            map.fitBounds(bounds, {
                padding: [45, 45],
                maxZoom: 16,
            });
        }
    }, [coordinates, map]);

    return null;
}

function SelectedLocationViewport({ place }) {
    const map = useMap();

    useEffect(() => {
        if (!place) return;

        const lat = Number(place.lat);
        const lon = Number(place.lon);

        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

        map.flyTo([lat, lon], Math.max(map.getZoom(), 15), {
            duration: 0.7,
        });
    }, [place, map]);

    return null;
}

function formatDistance(meters) {
    const value = Number(meters);

    if (!Number.isFinite(value)) return "Distance unavailable";

    if (value >= 1000) {
        return `${(value / 1000).toFixed(1)} km`;
    }

    return `${Math.round(value)} m`;
}

function formatDuration(seconds) {
    const value = Number(seconds);

    if (!Number.isFinite(value)) return "Time unavailable";

    const minutes = Math.max(1, Math.round(value / 60));

    if (minutes >= 60) {
        const hours = Math.floor(minutes / 60);
        const remaining = minutes % 60;

        return remaining
            ? `${hours} hr ${remaining} min`
            : `${hours} hr`;
    }

    return `${minutes} min`;
}

export default function NearbyPlacesMap({ property }) {
    const latitude = Number(property?.latitude);
    const longitude = Number(property?.longitude);

    const validCoordinates =
        property?.latitude !== null &&
        property?.latitude !== undefined &&
        property?.longitude !== null &&
        property?.longitude !== undefined &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180 &&
        (latitude !== 0 || longitude !== 0);

    const [radius, setRadius] = useState("3");
    const [category, setCategory] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionsLoading, setSuggestionsLoading] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);


    const [places, setPlaces] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searched, setSearched] = useState(false);

    const [selectedPlace, setSelectedPlace] = useState(null);
    const [route, setRoute] = useState(null);
    const [routeMode, setRouteMode] = useState("");
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState("");
const center = useMemo(
        () => [latitude, longitude],
        [latitude, longitude]
    );
// Search real locations, neighbourhoods, streets and landmarks.
    useEffect(() => {
        const term = searchTerm.trim();

        if (term.length < 2 || !validCoordinates) {
            setSuggestions([]);
            setSuggestionsLoading(false);
            return;
        }

        if (selectedPlace?.name === term) {
            setSuggestions([]);
            setSuggestionsLoading(false);
            return;
        }

        let cancelled = false;

        const timeout = setTimeout(async () => {
            setSuggestionsLoading(true);

            try {
                const results = await findNearbyLocations({
                    latitude,
                    longitude,
                    searchTerm: term,
                });

                if (!cancelled) {
                    setSuggestions(results.slice(0, 8));
                    setShowSuggestions(true);
                }
            } catch (err) {
                if (!cancelled) {
                    setSuggestions([]);
                    setError(err.message || "Location search failed.");
                }
            } finally {
                if (!cancelled) setSuggestionsLoading(false);
            }
        }, 350);

        return () => {
            cancelled = true;
            clearTimeout(timeout);
        };
    }, [
        searchTerm,
        latitude,
        longitude,
        validCoordinates,
        selectedPlace,
    ]);

    function resetRoute() {
        setRoute(null);
        setRouteMode("");
        setRouteError("");
        setRouteLoading(false);
        setSelectedPlace(null);
    }

    async function searchNearby(
        nextCategory = category,
        customTerm = ""
    ) {
        if (!validCoordinates || loading) return;

        if (!nextCategory && !customTerm.trim()) {
            setError("Choose a category or enter a place to search.");
            return;
        }

        setLoading(true);
        setError("");
        setCategory(nextCategory);

        resetRoute();

        try {
            const results = await findNearbyPlaces({
                latitude,
                longitude,
                radiusKm: Number(radius),
                category: nextCategory,
                searchTerm: customTerm,
            });

            setPlaces(results);
            setSearched(true);
        } catch (err) {
            setPlaces([]);
            setError(err.message || "Could not load nearby places.");
        } finally {
            setLoading(false);
        }
    }

    async function activateRoute(place, mode = "drive") {
        if (!place || routeLoading) return;

        setSelectedPlace(place);
        setRoute(null);
        setRouteMode(mode);
        setRouteError("");
        setRouteLoading(true);

        try {
            const result = await findNearbyRoute({
                originLatitude: latitude,
                originLongitude: longitude,
                destinationLatitude: Number(place.lat),
                destinationLongitude: Number(place.lon),
                mode,
            });

            setRoute(result);
        } catch (err) {
            setRouteError(
                err.message || "Could not calculate this route."
            );
        } finally {
            setRouteLoading(false);
        }
    }

    function handleMapClick() {
        if (route || routeMode || selectedPlace) {
            resetRoute();
        }
    }

    function handlePlaceClick(place) {
        setSelectedPlace(place);
        setRoute(null);
        setRouteMode("");
        setRouteError("");
    }

    function selectSuggestion(place) {
        setSelectedPlace(place);
        setSearchTerm(place.name);
        setSuggestions([]);
        setShowSuggestions(false);
        setCategory("");
        setRoute(null);
        setRouteMode("");
        setRouteError("");
        setError("");
    }

    if (!validCoordinates) {
        return (
            <section className="booking-section nearby-section">
                <div className="booking-section-heading">
                    <div>
                        <h2>Explore the neighbourhood</h2>
                        <p>Nearby places around your stay</p>
                    </div>
                </div>

                <div className="nearby-unavailable">
                    The host hasn't provided map coordinates for this property yet.
                </div>
            </section>
        );
    }

    const searchForm = (
        <form
            className="nearby-search nearby-search-external"
            onSubmit={(event) => {
                event.preventDefault();
                setShowSuggestions(false);
                if (searchTerm.trim()) searchNearby("", searchTerm.trim());
            }}
        >
            <div className="nearby-autocomplete">
                <input
                    value={searchTerm}
                    onFocus={() => {
                        if (suggestions.length) setShowSuggestions(true);
                    }}
                    onChange={(event) => {
                        setSearchTerm(event.target.value);
                        setSelectedPlace(null);
                        setRoute(null);
                        setRouteMode("");
                        setRouteError("");
                        setShowSuggestions(true);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            setShowSuggestions(false);
                        }

                        if (
                            event.key === "Enter" &&
                            showSuggestions &&
                            suggestions.length
                        ) {
                            event.preventDefault();
                            selectSuggestion(suggestions[0]);
                        }
                    }}
                    placeholder="Search for a place near this stay..."
                    aria-label="Search nearby places"
                    autoComplete="off"
                />

                {showSuggestions && searchTerm.trim().length >= 2 && (
                    <div className="nearby-suggestions">
                        {suggestionsLoading && (
                            <div className="nearby-suggestion-status">
                                Finding places...
                            </div>
                        )}

                        {!suggestionsLoading && suggestions.length === 0 && (
                            <div className="nearby-suggestion-status">
                                No matching places found.
                            </div>
                        )}

                        {!suggestionsLoading && suggestions.map((place) => (
                            <button
                                type="button"
                                className="nearby-suggestion"
                                key={place.id}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => selectSuggestion(place)}
                            >
                                <span className="nearby-suggestion-icon">⌖</span>
                                <span className="nearby-suggestion-info">
                                    <strong>{place.name}</strong>
                                    <small>
                                        {place.type || "Location"}
                                    </small>
                                    {place.address && (
                                        <small className="nearby-suggestion-address">
                                            {place.address}
                                        </small>
                                    )}
                                </span>
                                <span className="nearby-suggestion-arrow">↗</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <button
                type="submit"
                disabled={loading || !searchTerm.trim()}
            >
                {loading ? "Searching..." : "Search"}
            </button>
        </form>
    );

    return (
        <section className="booking-section nearby-section">
            <div className="booking-section-heading">
                <div>
                    <h2>Explore the neighbourhood</h2>
                    <p>Discover useful places around this stay</p>
                </div>
            </div>

            <div className="nearby-controls">
                <label htmlFor="nearby-radius">Search radius</label>

                <select
                    id="nearby-radius"
                    value={radius}
                    onChange={(event) => setRadius(event.target.value)}
                >
                    <option value="1">1 km</option>
                    <option value="3">3 km</option>
                    <option value="5">5 km</option>
                    <option value="10">10 km</option>
                </select>
            </div>

            <div className="nearby-categories">
                {CATEGORIES.map(([value, label]) => (
                    <button
                        type="button"
                        key={value}
                        className={
                            category === value && !searchTerm
                                ? "active"
                                : ""
                        }
                        onClick={() => {
                            setSearchTerm("");
                            searchNearby(value, "");
                        }}
                        disabled={loading}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {error && (
                <p className="nearby-message nearby-error">{error}</p>
            )}

            {loading && (
                <p className="nearby-message">
                    Finding places nearby...
                </p>
            )}

            {!loading && searched && !error && places.length === 0 && (
                <p className="nearby-message">
                    No matching places found in this radius.
                </p>
            )}

            {selectedPlace && (
                <div className="nearby-selection">
                    <div className="nearby-selection-details">
                        <span className="nearby-selection-eyebrow">
                            SELECTED PLACE
                        </span>

                        <strong>{selectedPlace.name}</strong>

                        <small>
                            {selectedPlace.type || "Nearby place"}
                        </small>

                        {selectedPlace.address && (
                            <small className="nearby-selected-address">
                                {selectedPlace.address}
                            </small>
                        )}

                        {selectedPlace.result_type ? (
                            <small>Selected destination</small>
                        ) : Number.isFinite(Number(selectedPlace.distance)) ? (
                            <small>
                                {Number(selectedPlace.distance).toFixed(2)} km away
                            </small>
                        ) : null}
                    </div>

                    <div className="nearby-route-actions">
                        <button
                            type="button"
                            className={routeMode === "drive" ? "active" : ""}
                            onClick={() => activateRoute(selectedPlace, "drive")}
                            disabled={routeLoading}
                        >
                            <span>↗</span> Drive
                        </button>

                        <button
                            type="button"
                            className={routeMode === "walk" ? "active" : ""}
                            onClick={() => activateRoute(selectedPlace, "walk")}
                            disabled={routeLoading}
                        >
                            <span>↟</span> Walk
                        </button>

                        <button
                            type="button"
                            className="nearby-route-exit"
                            onClick={resetRoute}
                            aria-label="Clear selection"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {routeLoading && (
                <p className="nearby-message">
                    Calculating {routeMode === "walk" ? "walking" : "driving"} route...
                </p>
            )}

            {routeError && (
                <p className="nearby-message nearby-error">
                    {routeError}
                </p>
            )}

            {route && (
                <div className="nearby-route-summary">
                    <div>
                        <span>ROUTE DISTANCE</span>
                        <strong>{formatDistance(route.distance_meters)}</strong>
                    </div>

                    <div>
                        <span>ESTIMATED TIME</span>
                        <strong>{formatDuration(route.duration_seconds)}</strong>
                    </div>

                    <small>
                        {routeMode === "walk" ? "Walking" : "Driving"} route
                        estimate
                    </small>
                </div>
            )}

            <div className="nearby-map">
                <MapContainer
                    key={`${latitude}-${longitude}`}
                    center={center}
                    zoom={14}
                    scrollWheelZoom={false}
                    doubleClickZoom={false}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <MapInteractions onMapClick={handleMapClick} />

                    {!route && selectedPlace && (
                        <SelectedLocationViewport place={selectedPlace} />
                    )}

                    <Circle
                        center={center}
                        radius={Number(radius) * 1000}
                        pathOptions={{
                            color: "#78b995",
                            fillColor: "#78b995",
                            fillOpacity: 0.06,
                            weight: 1,
                        }}
                    />

                    <Marker
                        position={center}
                        icon={propertyIcon}
                        bubblingMouseEvents={false}
                    >
                        <Popup>
                            <strong>
                                {property.listing_title || "Your stay"}
                            </strong>
                            <br />
                            Property location
                        </Popup>
                    </Marker>

                    {places.map((place) => {
                        const isSelected =
                            selectedPlace?.id === place.id;

                        return (
                            <Marker
                                key={place.id}
                                position={[
                                    Number(place.lat),
                                    Number(place.lon),
                                ]}
                                icon={
                                    isSelected
                                        ? selectedPlaceIcon
                                        : placeIcon
                                }
                                bubblingMouseEvents={false}
                                eventHandlers={{
                                    click: () => handlePlaceClick(place),
                                    dblclick: () => activateRoute(place, "drive"),
                                }}
                            >
                                <Popup>
                                    <div className="nearby-popup">
                                        <strong>{place.name}</strong>
                                        <span>{place.type}</span>
                                        <span>
                                            {Number(place.distance).toFixed(2)} km away
                                        </span>

                                        {place.address && (
                                            <small>{place.address}</small>
                                        )}

                                        <small>
                                            Click to select · Double-click for directions
                                        </small>
                                    </div>
                                </Popup>
                            </Marker>
                        );
                    })}

                    {selectedPlace && (
                        <Marker
                            position={[
                                Number(selectedPlace.lat),
                                Number(selectedPlace.lon),
                            ]}
                            icon={selectedPlaceIcon}
                            bubblingMouseEvents={false}
                        >
                            <Popup>
                                <div className="nearby-popup">
                                    <strong>{selectedPlace.name}</strong>
                                    <span>{selectedPlace.type || "Location"}</span>
                                    {selectedPlace.address && (
                                        <small>{selectedPlace.address}</small>
                                    )}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {route?.coordinates?.length > 1 && (
                        <>
                            <Polyline
                                positions={route.coordinates}
                                pathOptions={{
                                    color: "#16865b",
                                    weight: 5,
                                    opacity: 0.9,
                                    lineCap: "round",
                                    lineJoin: "round",
                                }}
                            />

                            <RouteViewport
                                coordinates={route.coordinates}
                            />
                        </>
                    )}
                </MapContainer>
            </div>

            {places.length > 0 && (
                <p className="nearby-map-hint">
                    {places.length} places displayed on the map. Select a marker
                    to see details; double-click it for driving directions.
                </p>
            )}

            {searchForm}

            <p className="nearby-attribution">
                Map data © OpenStreetMap contributors · Nearby place data © Geoapify
            </p>
        </section>
    );
}
