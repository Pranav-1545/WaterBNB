import { frappeRequest } from "./frappeApi.js";
import { fetchPublicListings } from "./frappeListingService.js";

const ACTIVE_AMENITIES_API =
    "waterbnb.waterbnb_rental_assistant_api.get_active_amenities";

const PROPERTY_AMENITIES_API =
    "waterbnb.waterbnb_rental_assistant_api.get_public_property_amenities";

let activeAmenitiesCache = null;

const ACTIVE_AMENITY_FIELDS = [
    "name",
    "amenity_name",
    "category",
    "is_active"
];

/**
 * Fetch active amenities.
 * Cached after the first successful request.
 */
export async function fetchActiveAmenities({
    forceRefresh = false
} = {}) {
    if (activeAmenitiesCache && !forceRefresh) {
        return activeAmenitiesCache;
    }

    const response = await frappeRequest(ACTIVE_AMENITIES_API);

    activeAmenitiesCache = (response || []).map(amenity => ({
        ...amenity,
        displayName: amenity.amenity_name || amenity.name
    }));

    return activeAmenitiesCache;
}

/**
 * Fetch amenities attached to a publicly accessible property.
 */
export async function fetchPropertyAmenities(propertyName) {
    if (!propertyName) {
        throw new Error("Property name is required.");
    }

    const amenities = await frappeRequest(
        PROPERTY_AMENITIES_API,
        {
            property_name: propertyName
        }
    );

    return Array.isArray(amenities) ? amenities : [];
}

/**
 * Fetch a public property and normalize its amenities.
 */
export async function fetchPropertyWithAmenities(propertyName) {
    if (!propertyName) {
        throw new Error("Property name is required.");
    }

    const listings = await fetchPublicListings({
        limit: 100,
        start: 0
    });

    const property = listings.find(
        listing => listing.name === propertyName
    );

    if (!property) {
        return null;
    }

    const amenities = await fetchPropertyAmenities(propertyName);

    return {
        ...property,
        amenities
    };
}

/**
 * Normalize amenity text for matching.
 */
export function normalizeAmenity(value = "") {
    return String(value)
        .toLowerCase()
        .trim()
        .replace(/[_-]/g, " ")
        .replace(/\s+/g, " ");
}
