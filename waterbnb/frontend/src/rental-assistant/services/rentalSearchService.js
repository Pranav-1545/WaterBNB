import {
    fetchPublicListingsPage
} from "./frappeListingService.js";

import {
    fetchPropertyAmenities
} from "./amenityService.js";

import {
    rankProperties
} from "../engine/rentalRanker.js";

import { getCachedData, invalidateAquaCache } from "./aquaDataCache.js";

/**
 * Normalize comparison strings.
 */
function normalize(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[_-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Property type comparison handles common DB variations.
 */
function typeMatches(actual, requested) {
    const a = normalize(actual);
    const r = normalize(requested);

    if (!a || !r) return false;
    if (a === r) return true;

    const aliases = {
        farmhouse: ["farm house", "farmhouse", "farm stay"],
        apartment: ["flat"],
        homestay: ["home stay"],
        house: ["independent house"]
    };

    const requestedAliases = aliases[r] || [r];

    return requestedAliases.some(alias =>
        a.includes(normalize(alias))
    );
}

/**
 * Location matching against normalized address/location.
 */
function locationMatches(actual, requested) {
    const a = normalize(actual);
    const r = normalize(requested);

    if (!a || !r) return false;

    return a.includes(r);
}

/**
 * Hard constraints:
 * - Guest capacity
 * - Budget
 *
 * These are never relaxed during the 3-stage search.
 */
function matchesNonNegotiables(property, filters = {}) {
    if (
        filters.guests &&
        Number(property.capacity || 0) < Number(filters.guests)
    ) {
        return false;
    }

    if (
        filters.budget &&
        Number(property.price || 0) > Number(filters.budget)
    ) {
        return false;
    }

    return true;
}

/**
 * Stage 1/2 basic matching.
 */
function matchesLocationAndType(property, filters = {}) {
    if (
        filters.location &&
        !locationMatches(property.location, filters.location)
    ) {
        return false;
    }

    if (
        filters.propertyType &&
        !typeMatches(property.type, filters.propertyType)
    ) {
        return false;
    }

    return true;
}

/**
 * Amenity matching uses normalized names.
 */
function normalizeAmenities(amenities = []) {
    return (Array.isArray(amenities) ? amenities : [])
        .map(normalize)
        .filter(Boolean);
}

function hasAllAmenities(property, requested = []) {
    if (!requested?.length) return true;

    const actual = normalizeAmenities(property.amenities);

    return requested.every(amenity =>
        actual.includes(normalize(amenity))
    );
}

/**
 * Enrich listings in small batches to avoid overwhelming the API.
 */
async function enrichListings(listings, batchSize = 6) {
    const enriched = [];

    for (let i = 0; i < listings.length; i += batchSize) {
        const batch = listings.slice(i, i + batchSize);

        const results = await Promise.all(
            batch.map(async property => {
                try {
                    const amenities = await getCachedData(
                        `amenities:${property.name}`,
                        () => fetchPropertyAmenities(property.name),
                        5 * 60 * 1000
                    );

                    return {
                        ...property,
                        amenities: Array.isArray(amenities)
                            ? amenities
                            : []
                    };
                } catch (error) {
                    console.warn(
                        "A.Q.U.A. amenity enrichment failed:",
                        property.name,
                        error
                    );

                    return {
                        ...property,
                        amenities: []
                    };
                }
            })
        );

        enriched.push(...results);
    }

    return enriched;
}

/**
 * Fetch all public listing pages.
 * Stops safely when the API returns an empty page.
 */
async function fetchAllListingsFromApi(pageSize = 20) {
    const listings = [];
    let start = 0;
    let hasMore = true;

    while (hasMore) {
        const page = await fetchPublicListingsPage({
            limit: pageSize,
            start
        });

        listings.push(...page.listings);

        start += page.returned;
        hasMore = page.hasMore;

        if (!page.returned) break;
    }

    // Remove duplicate listing documents.
    const unique = new Map();

    for (const property of listings) {
        const key = property.name || property.listing_title;

        if (key && !unique.has(key)) {
            unique.set(key, property);
        }
    }

    return [...unique.values()];
}

/**
 * Stage 1:
 * Strict match - all requested filters.
 */
async function fetchAllListings(pageSize = 20) {
    return getCachedData(
        "public-listings",
        () => fetchAllListingsFromApi(pageSize),
        60 * 1000
    );
}

export function invalidateRentalSearchCache() {
    invalidateAquaCache();
}

function getStrictCandidates(properties, filters) {
    return properties.filter(property =>
        matchesNonNegotiables(property, filters) &&
        matchesLocationAndType(property, filters) &&
        hasAllAmenities(property, filters.amenities)
    );
}

/**
 * Stage 2:
 * Relax requested amenities.
 * Guest count, budget, location, and property type remain strict.
 */
function getAmenityRelaxedCandidates(properties, filters) {
    return properties.filter(property =>
        matchesNonNegotiables(property, filters) &&
        matchesLocationAndType(property, filters)
    );
}

/**
 * Stage 3:
 * Relax location and property type.
 * Budget and guest capacity remain mandatory.
 */
function getSimilarCandidates(properties, filters) {
    return properties.filter(property =>
        matchesNonNegotiables(property, filters)
    );
}

/**
 * Search properties through 3 progressively relaxed stages.
 */
export async function searchRentalProperties(
    filters = {},
    options = {}
) {
    const {
        pageSize = 20,
        candidateLimit = 10
    } = options;

    // Fetch the complete available public listing pool.
    const allListings = await fetchAllListings(pageSize);

    // Enrich with amenity data.
    const enrichedListings = await enrichListings(allListings);

    // Stage 1: Strict match.
    const strictCandidates = getStrictCandidates(
        enrichedListings,
        filters
    );

    // Stage 2: Relax amenities only.
    const amenityRelaxedCandidates =
        getAmenityRelaxedCandidates(
            enrichedListings,
            filters
        );

    // Stage 3: Relax location and type.
    const similarCandidates = getSimilarCandidates(
        enrichedListings,
        filters
    );

    let selectedStage = 1;
    let selectedCandidates = strictCandidates;

    if (!strictCandidates.length && amenityRelaxedCandidates.length) {
        selectedStage = 2;
        selectedCandidates = amenityRelaxedCandidates;
    }

    if (
        !strictCandidates.length &&
        !amenityRelaxedCandidates.length &&
        similarCandidates.length
    ) {
        selectedStage = 3;
        selectedCandidates = similarCandidates;
    }

    // Ranking filters depend on the selected relaxation stage.
    const rankingFilters = {
        ...filters,

        // Stage 1: amenities are mandatory.
        // Stage 2/3: amenities are ranking preferences.
        requiredAmenities:
            selectedStage === 1
                ? filters.amenities || []
                : [],

        // In Stage 3, location/type become ranking signals
        // instead of candidate-elimination filters.
    };

    // Rank selected candidates.
    const ranking = rankProperties(
        selectedCandidates,
        rankingFilters
    );

    // Limit final visible results.
    const properties = ranking.matches.slice(0, candidateLimit);

    // Build explicit explanations for the selected relaxation stage.
    const stageMessages = {
        1: "These properties match all your requested requirements.",
        2: "No exact amenity match was found. These properties match your guest count, budget, location, and property type. Some requested amenities may be missing.",
        3: "No exact matches were available. These alternatives match your guest count and budget, but may differ in location, property type, or amenities."
    };

    // For stages 1 and 2, show the closest alternatives from
    // the next relaxed pool when appropriate.
    let alternatives = [];

    if (selectedStage === 1) {
        alternatives = rankProperties(
            amenityRelaxedCandidates.filter(property =>
                !strictCandidates.some(
                    strict => strict.name === property.name
                )
            ),
            {
                ...filters,
                requiredAmenities: []
            }
        ).matches.slice(0, candidateLimit);
    } else if (selectedStage === 2) {
        alternatives = rankProperties(
            similarCandidates.filter(property =>
                !amenityRelaxedCandidates.some(
                    candidate => candidate.name === property.name
                )
            ),
            {
                ...filters,
                requiredAmenities: []
            }
        ).matches.slice(0, candidateLimit);
    }

    return {
        listingsFetched: allListings.length,
        candidatesFound: selectedCandidates.length,

        properties,
        alternatives,

        evaluated: ranking.evaluated,

        matchCount: ranking.matchCount,
        alternativeCount: alternatives.length,

        appliedWeights: ranking.appliedWeights,

        searchStage: selectedStage,
        searchMessage: stageMessages[selectedStage],

        stageCounts: {
            strict: strictCandidates.length,
            amenityRelaxed: amenityRelaxedCandidates.length,
            similar: similarCandidates.length
        },

        hasMore: false,
        nextStart: allListings.length,
        pagesFetched: Math.ceil(allListings.length / pageSize)
    };
}
