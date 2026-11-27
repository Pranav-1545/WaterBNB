const SEARCH_LANGUAGE =
  /\b(find|search|show me|look for|recommend|suggest|book|discover)\b/i;

const CORRECTION_LANGUAGE =
  /\b(actually|instead|change|update|correct|make it|set it to|rather)\b/i;

const REFINEMENT_LANGUAGE =
  /\b(cheaper|more affordable|closer|bigger|smaller|more options|different options|something else|similar options)\b/i;

const QUESTION_LANGUAGE =
  /^(why|what|when|where|who|which|how|is|are|do|does|did|can|could|would|should|tell me|explain)\b/i;

function hasRequirements(parsed) {
  return (
    parsed.guests !== null ||
    parsed.budget !== null ||
    parsed.location !== null ||
    parsed.propertyType !== null ||
    (parsed.amenities || []).length > 0 ||
    (parsed.preferences || []).length > 0 ||
    parsed.occasion !== null ||
    (parsed.removeAmenities || []).length > 0 ||
    Object.values(parsed.clear || {}).some(Boolean)
  );
}

function hasExistingState(state = {}) {
  return Boolean(
    state.guests ||
    state.budget ||
    state.location ||
    state.propertyType ||
    state.occasion ||
    (state.amenities || []).length ||
    (state.preferences || []).length
  );
}

export function classifyMessageIntent(
  message,
  parsed,
  currentState = {},
  hasExistingResults = false
) {
  const text = String(message || "").trim();

  let intent;
  let reason;
  let action;

  if (parsed.reset) {
    intent = "RESET";
    reason = "The user requested a fresh conversation.";
    action = "RESET_CONVERSATION";
  } else if (/\b(compare|comparison|difference between|versus|vs\.?)\b/i.test(text)) {
    intent = "COMPARE_RESULTS";
    reason = "The user wants to compare existing options.";
    action = "USE_EXISTING_RESULTS";
  } else if (
    (parsed.removeAmenities || []).length > 0 ||
    Object.values(parsed.clear || {}).some(Boolean)
  ) {
    intent = "REMOVE_REQUIREMENT";
    reason = "The user wants to remove an existing requirement.";
    action = "UPDATE_STATE_AND_SEARCH";
  } else if (hasRequirements(parsed)) {
    if (CORRECTION_LANGUAGE.test(text)) {
      intent = "CORRECT_REQUIREMENT";
      reason = "The user is correcting an existing requirement.";
    } else if (hasExistingState(currentState) || hasExistingResults) {
      intent = "REFINE_SEARCH";
      reason = "The user is changing or adding search requirements.";
    } else {
      intent = "NEW_SEARCH";
      reason = "The user supplied initial search requirements.";
    }

    action = "UPDATE_STATE_AND_SEARCH";
  } else if (QUESTION_LANGUAGE.test(text)) {
    intent = "ASK_QUESTION";
    reason = "The message is a question, not a property search.";
    action = "RESPOND_WITHOUT_SEARCH";
  } else if (REFINEMENT_LANGUAGE.test(text)) {
    intent = "REFINE_SEARCH";
    reason = "The user wants to refine existing recommendations.";
    action = "CLARIFY_REFINEMENT";
  } else if (SEARCH_LANGUAGE.test(text)) {
    intent = "NEW_SEARCH";
    reason = "The user requested a property search.";
    action = "UPDATE_STATE_AND_SEARCH";
  } else {
    intent = "GENERAL_CHAT";
    reason = "No search requirement or supported action was detected.";
    action = "RESPOND_WITHOUT_SEARCH";
  }

  return { intent, reason, action };
}
