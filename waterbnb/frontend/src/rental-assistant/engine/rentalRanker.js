const DEFAULT_WEIGHTS = {
    budget: 30,
    capacity: 25,
    amenities: 20,
    location: 15,
    propertyType: 10,
    preferences: 10,
    value: 10
};

function normalize(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/[_-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function hasPreference(filters, preference) {
    return filters.preferences?.includes(preference);
}

function typeMatches(actual, requested) {
    const a = normalizeText(actual);
    const r = normalizeText(requested);

    if (!a || !r) return false;
    if (a === r) return true;

    const aliases = {
        farmhouse: ["farm house", "farmhouse", "farm stay"],
        apartment: ["flat"],
        homestay: ["home stay"],
        house: ["independent house"]
    };

    return (aliases[r] || [r]).some(alias =>
        a.includes(normalizeText(alias))
    );
}

function normalizeAmenities(amenities = []) {
    return (Array.isArray(amenities) ? amenities : [])
        .map(normalizeText)
        .filter(Boolean);
}

// --------------------------------------------------
// SCORING
// --------------------------------------------------

function scoreBudget(property, budget) {
    if (!budget) return null;

    if (property.price <= budget) {
        const utilization = property.price / budget;
        return normalize(70 + utilization * 30);
    }

    const overBudgetRatio = (property.price - budget) / budget;

    return normalize(40 - overBudgetRatio * 100, 0, 40);
}

function scoreCapacity(property, guests) {
    if (!guests) return null;

    if (property.capacity < guests) return 0;

    const extraCapacity = property.capacity - guests;

    return normalize(100 - extraCapacity * 3, 75, 100);
}

function scoreAmenities(property, requestedAmenities = []) {
    if (!requestedAmenities.length) return null;

    const propertyAmenities = normalizeAmenities(property.amenities);

    const requested = requestedAmenities.map(normalizeText);

    const matched = requested.filter(amenity =>
        propertyAmenities.includes(amenity)
    );

    const missing = requested.filter(amenity =>
        !propertyAmenities.includes(amenity)
    );

    return {
        score: (matched.length / requested.length) * 100,
        matched,
        missing
    };
}

function scoreLocation(property, location) {
    if (!location) return null;

    return normalizeText(property.location).includes(
        normalizeText(location)
    ) ? 100 : 0;
}

function scorePropertyType(property, requestedType) {
    if (!requestedType) return null;

    return typeMatches(property.type, requestedType) ? 100 : 0;
}

function scorePreferences(property, preferences = []) {
    if (!preferences.length) return null;

    const individualScores = preferences.map(preference => {
        switch (preference) {
            case "private":
                return property.private ? 100 : 0;

            case "quiet":
                return property.private ? 80 : 30;

            case "budget":
                return property.price <= 5000 ? 100 : 40;

            case "luxury":
                return property.price >= 7000 ? 100 : 30;

            default:
                return 50;
        }
    });

    return individualScores.reduce((sum, score) => sum + score, 0)
        / individualScores.length;
}

function scoreValue(property, properties) {
    const prices = properties
        .filter(p => p.capacity >= property.capacity)
        .map(p => p.price);

    if (!prices.length) return null;

    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);

    if (lowest === highest) return 100;

    return normalize(
        100 - ((property.price - lowest) / (highest - lowest)) * 100
    );
}

// --------------------------------------------------
// HARD CONSTRAINTS
// --------------------------------------------------

function checkHardConstraints(property, filters) {
    const failures = [];

    // Capacity remains mandatory.
    if (
        filters.guests &&
        property.capacity < filters.guests
    ) {
        failures.push({
            type: "capacity",
            message: `Accommodates ${property.capacity}, but you need ${filters.guests}.`
        });
    }

    // Budget remains mandatory.
    if (
        filters.budget &&
        property.price > filters.budget
    ) {
        failures.push({
            type: "budget",
            message: `₹${property.price.toLocaleString()} is above your ₹${filters.budget.toLocaleString()} budget.`
        });
    }

    // Stage 1 only: requiredAmenities is populated by search service.
    const requiredAmenities = filters.requiredAmenities || [];
    const propertyAmenities = normalizeAmenities(property.amenities);

    for (const amenity of requiredAmenities) {
        if (!propertyAmenities.includes(normalizeText(amenity))) {
            failures.push({
                type: "amenity",
                message: `Missing required amenity: ${amenity}.`
            });
        }
    }

    return failures;
}

// --------------------------------------------------
// DYNAMIC WEIGHTING
// --------------------------------------------------

function getActiveWeights(filters) {
    const weights = {};

    if (filters.budget) {
        weights.budget = DEFAULT_WEIGHTS.budget;
        weights.value = DEFAULT_WEIGHTS.value;
    }

    if (filters.guests) {
        weights.capacity = DEFAULT_WEIGHTS.capacity;
    }

    if (filters.amenities?.length) {
        weights.amenities = DEFAULT_WEIGHTS.amenities;
    }

    if (filters.location) {
        weights.location = DEFAULT_WEIGHTS.location;
    }

    if (filters.propertyType) {
        weights.propertyType = DEFAULT_WEIGHTS.propertyType;
    }

    if (filters.preferences?.length) {
        weights.preferences = DEFAULT_WEIGHTS.preferences;
    }

    return weights;
}

function calculateWeightedScore(scores, weights) {
    let totalWeight = 0;
    let weightedTotal = 0;

    for (const [criterion, weight] of Object.entries(weights)) {
        const score = scores[criterion];

        if (score === null || score === undefined) continue;

        weightedTotal += score * weight;
        totalWeight += weight;
    }

    if (!totalWeight) return 0;

    return Math.round(weightedTotal / totalWeight);
}

// --------------------------------------------------
// EXPLANATIONS
// --------------------------------------------------

function generateReasons(property, filters, scores, amenityResult) {
    const reasons = [];
    const warnings = [];

    if (filters.guests && property.capacity >= filters.guests) {
        reasons.push(
            `Accommodates your group of ${filters.guests} (${property.capacity} capacity).`
        );
    }

    if (filters.budget) {
        if (property.price <= filters.budget) {
            reasons.push(
                `Within your ₹${filters.budget.toLocaleString()} budget.`
            );
        } else {
            warnings.push(
                `₹${(property.price - filters.budget).toLocaleString()} over budget.`
            );
        }
    }

    if (amenityResult?.matched?.length) {
        reasons.push(
            `Has ${amenityResult.matched.join(", ")}.`
        );
    }

    if (amenityResult?.missing?.length) {
        warnings.push(
            `Missing ${amenityResult.missing.join(", ")}.`
        );
    }

    if (filters.location && scores.location === 100) {
        reasons.push(
            `Located in your preferred area: ${filters.location}.`
        );
    } else if (filters.location) {
        warnings.push(
            `Located outside your requested area of ${filters.location}.`
        );
    }

    if (filters.propertyType && scores.propertyType === 100) {
        reasons.push(
            `Matches your preferred property type: ${filters.propertyType}.`
        );
    } else if (filters.propertyType) {
        warnings.push(
            `Different property type from your requested ${filters.propertyType}.`
        );
    }

    if (property.private && hasPreference(filters, "private")) {
        reasons.push("Offers a private property experience.");
    }

    if (hasPreference(filters, "quiet") && property.private) {
        reasons.push("May be suitable for a quieter stay.");
    }

    if (hasPreference(filters, "luxury") && property.price >= 7000) {
        reasons.push("Matches your preference for premium properties.");
    }

    if (scores.value !== null && scores.value >= 80) {
        reasons.push(
            "Offers strong value compared with similar-capacity listings."
        );
    }

    return { reasons, warnings };
}

// --------------------------------------------------
// PROPERTY EVALUATION
// --------------------------------------------------

function evaluateProperty(property, properties, filters, weights) {
    const constraintFailures = checkHardConstraints(property, filters);

    const amenityResult = scoreAmenities(
        property,
        filters.amenities || []
    );

    const scores = {
        budget: scoreBudget(property, filters.budget),
        capacity: scoreCapacity(property, filters.guests),
        amenities: amenityResult?.score ?? null,
        location: scoreLocation(property, filters.location),
        propertyType: scorePropertyType(property, filters.propertyType),
        preferences: scorePreferences(property, filters.preferences || []),
        value: filters.budget
            ? scoreValue(property, properties)
            : null
    };

    const matchScore = calculateWeightedScore(scores, weights);

    const explanation = generateReasons(
        property,
        filters,
        scores,
        amenityResult
    );

    return {
        ...property,
        matchScore,
        scoreBreakdown: scores,
        matchedAmenities: amenityResult?.matched || [],
        missingAmenities: amenityResult?.missing || [],
        reasons: explanation.reasons,
        warnings: explanation.warnings,
        constraintFailures,
        eligible: constraintFailures.length === 0
    };
}

// --------------------------------------------------
// MAIN RANKER
// --------------------------------------------------

export function rankProperties(properties, filters = {}) {
    const weights = getActiveWeights(filters);

    const evaluated = properties.map(property =>
        evaluateProperty(property, properties, filters, weights)
    );

    const matches = evaluated
        .filter(property => property.eligible)
        .sort((a, b) => b.matchScore - a.matchScore);

    const alternatives = evaluated
        .filter(property => !property.eligible)
        .sort((a, b) => {
            if (
                a.constraintFailures.length !==
                b.constraintFailures.length
            ) {
                return a.constraintFailures.length -
                    b.constraintFailures.length;
            }

            return b.matchScore - a.matchScore;
        });

    return {
        matches,
        alternatives,
        evaluated,
        totalProperties: properties.length,
        matchCount: matches.length,
        alternativeCount: alternatives.length,
        appliedWeights: weights
    };
}
