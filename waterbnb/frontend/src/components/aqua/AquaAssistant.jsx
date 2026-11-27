
import React, { useState } from "react";
import "./AquaAssistant.css";

import {
    createInitialState,
    updateConversationState,
}    from "../../rental-assistant/engine/conversationState.js";

import {
    searchRentalProperties,
} from "../../rental-assistant/services/rentalSearchService.js";
import { parseRentalIntent } from "../../rental-assistant/engine/intentParser.js";
import { classifyMessageIntent } from "../../rental-assistant/engine/messageIntent.js";

export default function AquaAssistant() {
    const [expanded, setExpanded] = useState(false);
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [expandedProperty, setExpandedProperty] = useState(null);
    const [conversationState, setConversationState] = useState(
        createInitialState()
    );
    const [loading, setLoading] = useState(false);

    const handleSend = async () => {
        const text = message.trim();

        if (!text || loading) return;

        setExpanded(true);
        setMessage("");
        setLoading(true);

        setMessages((prev) => [
            ...prev,
            { role: "user", text },
        ]);

        const hasExistingResults = messages.some(
            (item) =>
                item.role === "assistant" &&
                ((item.results || []).length > 0 ||
                 (item.alternatives || []).length > 0)
        );

        const parsed = parseRentalIntent(text, conversationState);

        const classification = classifyMessageIntent(
            text,
            parsed,
            conversationState,
            hasExistingResults
        );

        console.log("[A.Q.U.A.] Message:", text);
        console.log("[A.Q.U.A.] Intent:", classification.intent);
        console.log("[A.Q.U.A.] Reason:", classification.reason);
        console.log("[A.Q.U.A.] Extracted requirements:", parsed);
        console.log("[A.Q.U.A.] Action:", classification.action);

        try {
            if (classification.intent === "RESET") {
                const resetState = createInitialState();
                setConversationState(resetState);
                setExpandedProperty(null);

                setMessages((prev) => [
                    ...prev,
                    {
                        role: "assistant",
                        text: "I've cleared your previous requirements. What kind of stay are you looking for?",
                    },
                ]);
                return;
            }

            if (
                classification.action === "RESPOND_WITHOUT_SEARCH" ||
                classification.action === "CLARIFY_REFINEMENT"
            ) {
                let responseText;

                if (classification.intent === "ASK_QUESTION") {
                    responseText = hasExistingResults
                        ? "I can help explain the recommendations. Which property or detail would you like me to clarify?"
                        : "I can answer questions about stays and help you find properties. What would you like to know?";
                } else if (classification.intent === "COMPARE_RESULTS") {
                    responseText = hasExistingResults
                        ? "I can help compare your options. Which properties would you like to compare?"
                        : "Let's find some properties first. Tell me your preferred location, guest count, or property type.";
                } else if (classification.intent === "REFINE_SEARCH") {
                    responseText = "What would you like me to change? You can specify a new budget, location, guest count, property type, or amenity.";
                } else {
                    responseText = "I'm A.Q.U.A., your accommodation assistant. Tell me where you'd like to stay and what you're looking for.";
                }

                setMessages((prev) => [
                    ...prev,
                    { role: "assistant", text: responseText },
                ]);
                return;
            }

            const updatedState = updateConversationState(
                conversationState,
                text,
                parsed
            );

            console.log("[A.Q.U.A.] Updated conversation state:", updatedState);
            setConversationState(updatedState);

            const searchResults = await searchRentalProperties(
                updatedState,
                {
                    pageSize: 20,
                    candidateLimit: 10,
                }
            );

            console.log("[A.Q.U.A.] Search results:", searchResults);

            const properties = searchResults.properties || [];
            const alternatives = searchResults.alternatives || [];
            const stage = searchResults.searchStage;

            let responseText;

            if (properties.length > 0) {
                switch (stage) {
                    case 1:
                        responseText =
                            `I found ${properties.length} properties matching your requirements. Here are your best matches.`;
                        break;
                    case 2:
                        responseText =
                            `I couldn't find an exact match for every amenity, but I found ${properties.length} properties that match your main requirements. I've prioritized your budget, location, property type, and guest capacity. Check the details for any missing amenities.`;
                        break;
                    case 3:
                        responseText =
                            `I couldn't find an exact match in your preferred location or property type, but I found ${properties.length} similar alternatives that fit your budget and guest capacity.`;
                        break;
                    default:
                        responseText =
                            `I found ${properties.length} properties that may match your requirements. Here are the best available options.`;
                }
            } else if (alternatives.length > 0) {
                responseText =
                    `I couldn't find properties satisfying all your requirements, but I found ${alternatives.length} nearby alternatives. Some requirements may not be met, so please review their details.`;
            } else {
                responseText =
                    "I couldn't find suitable properties while keeping your budget and guest capacity. Try changing your location, property type, or amenities.";
            }

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: responseText,
                    results: properties,
                    alternatives,
                    searchMeta: searchResults,
                },
            ]);
        } catch (error) {
            console.error("[A.Q.U.A.] Message handling error:", error);

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: "I encountered an error while processing your request. Please try again in a moment.",
                    error: true,
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("en-IN");
    };

    const renderProperty = (property, index) => {
    const propertyId = property.name || index;
    const isExpanded = expandedProperty === propertyId;

    return (
        <div
            className={`aqua-property-card ${isExpanded ? "expanded" : "collapsed"}`}
            key={propertyId}
        >
            <button
                className="aqua-property-toggle"
                onClick={() =>
                    setExpandedProperty(isExpanded ? null : propertyId)
                }
                aria-expanded={isExpanded}
            >
                {property.cover_image && (
                    <img
                        className="aqua-property-thumbnail"
                        src={property.cover_image}
                        alt={property.listing_title || "Property"}
                    />
                )}

                <div className="aqua-property-summary">
                    <h4>{property.listing_title || property.name}</h4>

                    <div className="aqua-property-price">
                        ₹{formatPrice(property.price)}
                        <span> / night</span>
                    </div>

                    <div className="aqua-property-meta">
    {property.capacity > 0 && (
        <span>{property.capacity} guests</span>
    )}

    {property.type && (
        <span>{property.type}</span>
    )}
</div>

<div className="aqua-property-location">
    {property.city || property.location || "Location unavailable"}
</div>

                    
        </div>

                <span className={`aqua-expand-icon ${isExpanded ? "open" : ""}`}>
                    ▼
                </span>
            </button>

            {isExpanded && (
    <div className="aqua-property-expanded">
        {property.cover_image && (
            <img
                className="aqua-property-image"
                src={property.cover_image}
                alt={property.listing_title || "Property"}
            />
        )}

        {property.reasons?.length > 0 && (
            <ul className="aqua-property-reasons">
                {property.reasons.slice(0, 3).map((reason, i) => (
                    <li key={i}>{reason}</li>
                ))}
            </ul>
        )}

        <button
            className="aqua-book-property-btn"
            onClick={() => {
                const propertyIdentifier = property.route || property.name;

                const params = new URLSearchParams();
                params.set("property", propertyIdentifier);

                const bookingDestination =
                    `/book-a-rental/new?${params.toString()}`;

                const isGuest =
                    !window.frappe?.session?.user ||
                    window.frappe.session.user === "Guest";

                window.location.href = isGuest
                    ? `/account?redirect-to=${encodeURIComponent(bookingDestination)}`
                    : bookingDestination;
            }}
        >
            Book Property
        </button>
    </div>
)}
        </div>
    );
};

    if (!expanded) {
        return (
            <div className="aqua-compact">
                <button
                    type="button"
                    className="aqua-launcher"
                    onClick={() => setExpanded(true)}
                    aria-label="Open A.Q.U.A. assistant"
                    title="Ask A.Q.U.A."
                >
                    <span className="aqua-wave-icon">≋</span>
                </button>
            </div>
        );
    }

    return (
        <div className="aqua-expanded">
            <header className="aqua-header">
                <div className="aqua-brand">
                    <div className="aqua-avatar">
                        <span className="aqua-wave-icon">≋</span>
                    </div>

                    <div className="aqua-brand-text">
                        <strong>A.Q.U.A.</strong>
                        <span>Accommodation Query & Understanding Assistant</span>
                    </div>
                </div>

                <button
                    className="aqua-collapse"
                    onClick={() => setExpanded(false)}
                    title="Collapse assistant"
                >
                    ↓
                </button>
            </header>

            <div className="aqua-conversation">
                {messages.map((msg, index) => (
                    <div key={index}>
                        <div className={`aqua-message ${msg.role}`}>
                            <div className="aqua-message-label">
                                {msg.role === "user" ? "You" : "A.Q.U.A."}
                            </div>

                            <div className="aqua-message-content">
                                {msg.text}
                            </div>
                        </div>

                        {msg.results?.length > 0 && (
                            <div className="aqua-property-results">
                                {msg.results.map(renderProperty)}
                            </div>
                        )}
                    </div>
                ))}

                {loading && (
                    <div className="aqua-message assistant">
                        <div className="aqua-message-label">A.Q.U.A.</div>
                        <div className="aqua-message-content">
                            Searching available stays...
                        </div>
                    </div>
                )}

                {messages.length === 0 && (
                    <div className="aqua-welcome">
                        <h3>Let's find your perfect stay.</h3>
                        <p>
                            Tell me where you're going, who's travelling, your
                            budget, or what kind of experience you're looking for.
                        </p>
                    </div>
                )}
            </div>

            <form
                className="aqua-expanded-input"
                onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                }}
            >
                <input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask A.Q.U.A. anything about your stay..."
                    disabled={loading}
                />

                <button
                    type="submit"
                    disabled={!message.trim() || loading}
                    aria-label="Send message"
                >
                    ↑
                </button>
            </form>
        </div>
    );
}
