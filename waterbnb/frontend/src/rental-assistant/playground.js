import "./styles/rentalCards.css";
import {
    fetchPublicListings
} from "./services/frappeListingService.js";

import {
    fetchActiveAmenities,
    fetchPropertyAmenities
} from "./services/amenityService.js";

import {
    searchRentalProperties
} from "./services/rentalSearchService.js";
import { parseRentalIntent } from "./engine/intentParser";
import {
  createInitialState,
  updateConversationState,
} from "./engine/conversationState";
import { rankProperties } from "./engine/rentalRanker";
import { mockProperties } from "./mock/mockProperties";

let state = createInitialState();

const root = document.getElementById("assistant-playground");

root.innerHTML = `
  <div style="font-family:Arial;padding:30px;max-width:1000px;margin:auto">
    <h1>WaterBNB Rental Assistant — Engine Playground</h1>
    <p>Test the rule-based rental assistant without touching the actual booking system.</p>

    <div style="display:flex;gap:12px;margin-bottom:20px">
      <input
        id="message"
        placeholder="Try: farmhouse for 10 with a pool under 6k"
        style="flex:1;padding:12px"
      />
      <button id="send">Test message</button>
      <button id="reset">Reset</button>
    </div>

    <h2>Conversation state</h2>
    <pre id="state" style="background:#eee;padding:16px;border-radius:8px"></pre>

    <h2>Parsed message</h2>
    <pre id="parsed" style="background:#eee;padding:16px;border-radius:8px"></pre>

    <h2>Ranked rentals</h2>
    <div id="results"></div>
  </div>
`;

const input = document.getElementById("message");
const stateDisplay = document.getElementById("state");
const parsedDisplay = document.getElementById("parsed");
const resultsDisplay = document.getElementById("results");

async function render() {
  stateDisplay.textContent = JSON.stringify(state, null, 2);

  resultsDisplay.innerHTML = "<p>Searching real listings...</p>";

  let result;
  try {
    result = await searchRentalProperties(state, {
      pageSize: 20,
      candidateLimit: 10
    });
  } catch (error) {
    resultsDisplay.innerHTML = `<p style="color:red">Search failed: ${error.message}</p>`;
    console.error(error);
    return;
  }

  function renderProperty(property, alternative = false) {
    const title = property.listing_title || property.name || "Rental Property";
    const image = property.cover_image
      ? `http://water.bnb:8000${property.cover_image}`
      : "";

    const price = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0
    }).format(property.price || 0);

    const amenities = property.amenities || [];
    const reasons = property.reasons || [];
    const warnings = property.warnings || [];
    const failures = property.constraintFailures || [];

    return `
      <article class="rental-card ${alternative ? "alternative" : ""}">
        <div class="rental-card-image">
          ${
            image
              ? `<img src="${image}" alt="${title}" onerror="this.style.display='none';this.parentElement.innerHTML='<div class=&quot;rental-image-placeholder&quot;>Image unavailable</div>'">`
              : `<div class="rental-image-placeholder">No image available</div>`
          }
          ${
            property.matchScore != null
              ? `<div class="rental-match-badge">${property.matchScore}% Match</div>`
              : ""
          }
        </div>

        <div class="rental-card-content">
          <div class="rental-card-top">
            <div>
              <h3 class="rental-card-title">${title}</h3>
              <div class="rental-card-location">${property.location || "Location unavailable"}</div>
            </div>

            <div class="rental-card-price">
              ₹${price}
              <small>per night</small>
            </div>
          </div>

          <div class="rental-card-meta">
            <span class="rental-chip">${property.type || "Property"}</span>
            <span class="rental-chip">${property.capacity || 0} guests</span>
            ${
              property.bookingArrangement
                ? `<span class="rental-chip">${property.bookingArrangement}</span>`
                : ""
            }
          </div>

          ${
            amenities.length
              ? `
                <div class="rental-card-amenities">
                  ${amenities.map(amenity => `<span class="rental-chip">${amenity}</span>`).join("")}
                </div>
              `
              : ""
          }

          ${
            reasons.length
              ? `
                <div class="rental-card-reasons">
                  <strong>Why this matches</strong>
                  <ul>${reasons.map(reason => `<li>${reason}</li>`).join("")}</ul>
                </div>
              `
              : ""
          }

          ${
            warnings.length
              ? `
                <div class="rental-card-warnings">
                  <strong>Trade-offs</strong>
                  <ul>${warnings.map(warning => `<li>${warning}</li>`).join("")}</ul>
                </div>
              `
              : ""
          }

          ${
            alternative && failures.length
              ? `
                <div class="rental-card-failures">
                  <strong>Requirements not met</strong>
                  <ul>${failures.map(failure => `<li>${failure.message}</li>`).join("")}</ul>
                </div>
              `
              : ""
          }

          <details class="rental-card-details">
            <summary>Scoring details</summary>
            <pre>${JSON.stringify(property.scoreBreakdown || {}, null, 2)}</pre>
          </details>
        </div>
      </article>
    `;
  }
  if (result.properties.length > 0) {
    resultsDisplay.innerHTML = `
      <h2>Best Matches (${result.matchCount})</h2>
      ${result.properties.map(property => renderProperty(property)).join("")}
    `;
  } else {
    resultsDisplay.innerHTML = `
      <div style="padding:20px;border:1px solid #ddd;border-radius:12px;color:#222">
        <h3>No properties fully match your requirements.</h3>
        <p>Here are the closest alternatives. Their limitations are shown clearly.</p>
      </div>
    `;
  }

  if (result.alternatives.length > 0) {
    resultsDisplay.innerHTML += `
      <h2>Alternatives (${result.alternativeCount})</h2>
      ${result.alternatives
        .map(property => renderProperty(property, true))
        .join("")}
    `;
  }
}
function sendMessage() {
  const message = input.value.trim();
  if (!message) return;

  const parsed = parseRentalIntent(message);

  state = updateConversationState(state, message);

  parsedDisplay.textContent = JSON.stringify(parsed, null, 2);

  input.value = "";
  render();
}

document.getElementById("send").addEventListener("click", sendMessage);

input.addEventListener("keydown", event => {
  if (event.key === "Enter") sendMessage();
});

document.getElementById("reset").addEventListener("click", () => {
  state = createInitialState();
  parsedDisplay.textContent = "";
  render();
});
window.rentalDBTest = {
    listings: fetchPublicListings,
    amenities: fetchActiveAmenities,
    propertyAmenities: fetchPropertyAmenities,
    search: searchRentalProperties
};

console.log("Rental DB services loaded. Run window.rentalDBTest");

render();
