import { frappeRequest } from "./frappeApi.js";

const API_METHOD = "waterbnb.waterbnb_rental_assistant_api.get_public_listings";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const LISTING_FIELDS = [
    "name",
    "listing_title",
    "description",
    "property_type",
    "booking_arrangement",
    "city",
    "state",
    "address",
    "price_per_night",
    "maximum_capacity",
    "route",
    "latitude",
    "longitude",
    "cover_image"
];

/**
 * Normalize Frappe listing data into the format
 * expected by the rental assistant and ranker.
 *
 * Original database fields are preserved.
 */
export function normalizeListing(listing) {
    const bookingArrangement = listing.booking_arrangement;

    let isPrivate = null;

    if (bookingArrangement === "Entire Place") {
        isPrivate = true;
    } else if (bookingArrangement === "Private Room") {
        isPrivate = false;
    }

    const location = [
        listing.address,
        listing.city,
        listing.state
    ]
        .filter(Boolean)
        .join(", ");

    return {
        ...listing,

        // Normalized fields
        price: Number(listing.price_per_night || 0),
        capacity: Number(listing.maximum_capacity || 0),
        location,
        type: listing.property_type || "",
        private: isPrivate,

        // Preserve the original value explicitly
        bookingArrangement
    };
}

/**
 * Fetch a single page of public listings.
 * Never automatically fetches additional pages.
 */
export async function fetchPublicListingsPage({
    limit = DEFAULT_PAGE_SIZE,
    start = 0
} = {}) {
    const safeLimit = Math.min(
        Math.max(Number(limit) || DEFAULT_PAGE_SIZE, 1),
        MAX_PAGE_SIZE
    );

    const safeStart = Math.max(Number(start) || 0, 0);

    const response = await frappeRequest(API_METHOD, {
        start: safeStart,
        limit: safeLimit
    });

    const rawListings = Array.isArray(response)
        ? response
        : response?.listings || [];

    const listings = rawListings.map(normalizeListing);

    return {
        listings,
        start: safeStart,
        limit: safeLimit,
        returned: listings.length,
        hasMore: Array.isArray(response)
            ? listings.length === safeLimit
            : Boolean(response?.has_more)
    };
}

/**
 * Backwards-compatible function.
 * Returns normalized listings as an array.
 */
export async function fetchPublicListings(options = {}) {
    const page = await fetchPublicListingsPage(options);
    return page.listings;
}

/**
 * Fetch a single property by document name.
 * Requires a corresponding public property endpoint.
 */
export async function fetchPropertyByName(propertyName) {
    if (!propertyName) {
        throw new Error("Property name is required.");
    }

    throw new Error(
        "fetchPropertyByName has not yet been migrated to the public API."
    );
}

/**
 * Explicit pagination helper.
 * Loads only the requested number of pages.
 */
export async function fetchAllPublicListings({
    pageSize = DEFAULT_PAGE_SIZE,
    maxPages = 1
} = {}) {
    const listings = [];

    const safePageSize = Math.min(
        Math.max(Number(pageSize) || DEFAULT_PAGE_SIZE, 1),
        MAX_PAGE_SIZE
    );

    const safeMaxPages = Math.max(Number(maxPages) || 1, 1);

    for (let page = 0; page < safeMaxPages; page++) {
        const result = await fetchPublicListingsPage({
            limit: safePageSize,
            start: page * safePageSize
        });

        listings.push(...result.listings);

        if (!result.hasMore) {
            break;
        }
    }

    return listings;
}

export const PUBLIC_LISTING_FIELDS = LISTING_FIELDS;

export const PUBLIC_LISTING_FILTERS = {
    is_published: 1,
    approve: "Approved",
    status: "Published"
};

export const DEFAULT_LISTING_PAGE_SIZE = DEFAULT_PAGE_SIZE;
export const MAX_LISTING_PAGE_SIZE = MAX_PAGE_SIZE;
