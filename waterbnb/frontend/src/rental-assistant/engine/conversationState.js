import { parseRentalIntent } from "./intentParser";

export function createInitialState() {
  return {
    guests: null,
    budget: null,
    location: null,
    amenities: [],
    propertyType: null,
    preferences: [],
    occasion: null,
  };
}

export function updateConversationState(
  currentState = createInitialState(),
  message,
  parsedInput = null
) {
  const parsed = parsedInput || parseRentalIntent(message, currentState);

  console.log("[A.Q.U.A.] Query interpretation:", {
    query: message,
    interpretedAs: parsed,
  });


  if (parsed.reset) {
    return createInitialState();
  }

  const clear = parsed.clear || {};

  const currentAmenities = currentState.amenities || [];
  const currentPreferences = currentState.preferences || [];

  const removedAmenities = parsed.removeAmenities || [];

  // Explicit removals always take precedence over fuzzy amenity detection.
  const addedAmenities = (parsed.amenities || []).filter(
    amenity => !removedAmenities.includes(amenity)
  );

  const updatedAmenities = currentAmenities.filter(
    amenity => !removedAmenities.includes(amenity)
  );

  const updatedPreferences = [...new Set([
    ...currentPreferences,
    ...(parsed.preferences || []),
  ])];

  return {
    ...currentState,

    guests: clear.guests
      ? null
      : parsed.guests ?? currentState.guests,

    budget: clear.budget
      ? null
      : parsed.budget ?? currentState.budget,

    location: clear.location
      ? null
      : parsed.location ?? currentState.location,

    propertyType: clear.propertyType
      ? null
      : parsed.propertyType ?? currentState.propertyType,

    occasion: clear.occasion
      ? null
      : parsed.occasion ?? currentState.occasion,

    amenities: clear.amenities
      ? []
      : [...new Set([
          ...updatedAmenities,
...addedAmenities,
        ])],

    preferences: clear.preferences
      ? []
      : updatedPreferences,
  };
}

export function resetConversation() {
  return createInitialState();
}
