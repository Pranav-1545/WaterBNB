const NEARBY_METHOD =
    "waterbnb.waterbnb.doctype.booking.booking.get_nearby_places";

const ROUTE_METHOD =
    "waterbnb.waterbnb.doctype.booking.booking.get_nearby_route";

const nearbyCache = new Map();
const routeCache = new Map();

const CACHE_TTL = 10 * 60 * 1000;

function frappeCall(method, args) {
    return new Promise((resolve, reject) => {
        if (!window.frappe?.call) {
            reject(
                new Error("WaterBNB booking service is unavailable. Refresh the page.")
            );
            return;
        }

        window.frappe.call({
            method,
            args,
            callback(response) {
                resolve(response?.message);
            },
            error(error) {
                reject(error);
            },
        });
    });
}

export async function findNearbyPlaces({
    latitude,
    longitude,
    radiusKm,
    category,
    searchTerm = "",
}) {
    const term = searchTerm.trim();

    const key = [
        latitude,
        longitude,
        radiusKm,
        category,
        term.toLowerCase(),
    ].join(":");

    const cached = nearbyCache.get(key);

    if (cached && Date.now() - cached.time < CACHE_TTL) {
        return cached.results;
    }

    try {
        const results = await frappeCall(NEARBY_METHOD, {
            latitude,
            longitude,
            radius: radiusKm,
            category,
            search: term,
        });

        if (!Array.isArray(results)) {
            throw new Error("The nearby places service returned an invalid response.");
        }

        nearbyCache.set(key, {
            time: Date.now(),
            results,
        });

        return results;
    } catch (error) {
        console.error("WaterBNB nearby search failed:", error);

        throw new Error(
            error?.message || "Nearby places are temporarily unavailable."
        );
    }
}

export async function findNearbyRoute({
    originLatitude,
    originLongitude,
    destinationLatitude,
    destinationLongitude,
    mode = "drive",
}) {
    const key = [
        originLatitude,
        originLongitude,
        destinationLatitude,
        destinationLongitude,
        mode,
    ].join(":");

    const cached = routeCache.get(key);

    if (cached && Date.now() - cached.time < CACHE_TTL) {
        return cached.result;
    }

    try {
        const result = await frappeCall(ROUTE_METHOD, {
            origin_latitude: originLatitude,
            origin_longitude: originLongitude,
            destination_latitude: destinationLatitude,
            destination_longitude: destinationLongitude,
            mode,
        });

        if (
            !result ||
            !Array.isArray(result.coordinates) ||
            result.coordinates.length < 2
        ) {
            throw new Error("The routing service returned an invalid route.");
        }

        routeCache.set(key, {
            time: Date.now(),
            result,
        });

        return result;
    } catch (error) {
        console.error("WaterBNB route request failed:", error);

        throw new Error(
            error?.message || "Could not calculate a route."
        );
    }
}

const LOCATION_AUTOCOMPLETE_METHOD =
    "waterbnb.waterbnb.doctype.booking.booking.search_nearby_locations";

export async function findNearbyLocations({
    latitude,
    longitude,
    searchTerm,
}) {
    const term = searchTerm.trim();

    if (term.length < 2) return [];

    if (!window.frappe?.call) {
        throw new Error("WaterBNB booking service is unavailable.");
    }

    const response = await window.frappe.call({
        method: LOCATION_AUTOCOMPLETE_METHOD,
        args: {
            latitude,
            longitude,
            text: term,
        },
    });

    const results = response?.message;

    if (!Array.isArray(results)) {
        throw new Error("The location search returned an invalid response.");
    }

    return results;
}
