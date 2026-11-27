import frappe
from frappe import _
from frappe.utils import cint
from difflib import SequenceMatcher
import re


def _normalize(value):
    return re.sub(r"\s+", " ", str(value or "").strip().lower())


def _match_score(query, candidate):
    query = _normalize(query)
    candidate = _normalize(candidate)

    if not query or not candidate:
        return 0

    if candidate == query:
        return 1000

    if candidate.startswith(query):
        return 850

    if query in candidate:
        return 700

    # Compare individual words too, so multi-word names
    # can still match when the user types one part.
    words = candidate.split()
    word_scores = [
        SequenceMatcher(None, query, word).ratio()
        for word in words
    ]

    similarity = max(
        SequenceMatcher(None, query, candidate).ratio(),
        max(word_scores, default=0),
    )

    threshold = 0.72

    if similarity < threshold:
        return 0

    return similarity * 100


@frappe.whitelist(allow_guest=True)
def search_destinations(search_text=None, limit=10):
    """
    Unified autocomplete for states, destinations, cities and localities.
    """

    query = _normalize(search_text)

    if len(query) > 100:
        frappe.throw(_("Search text cannot exceed 100 characters."))

    limit = max(1, min(cint(limit) or 10, 20))

    # Empty search: preserve the existing suggested destination behaviour.
    if not query:
        rows = frappe.db.sql(
            """
            SELECT
                d.name AS destination_id,
                d.destination_name AS name,
                d.state,
                d.country,
                d.latitude,
                d.longitude
            FROM `tabDestination` d
            WHERE d.is_active = 1
            ORDER BY d.destination_name ASC
            LIMIT %(limit)s
            """,
            {"limit": limit},
            as_dict=True,
        )

        return {
            "states": [],
            "destinations": [
                {**row, "city_ids": [], "cities": []}
                for row in rows
            ],
            "localities": [],
        }

    # ---------------------------------------------------------
    # States
    # ---------------------------------------------------------

    state_rows = frappe.get_all(
        "State",
        filters={"is_active": 1},
        fields=["name", "state_name"],
        order_by="state_name asc",
    )

    ranked_states = []

    for state in state_rows:
        score = _match_score(query, state.state_name)

        if score:
            ranked_states.append((score, state))

    ranked_states.sort(
        key=lambda item: (-item[0], item[1].state_name.lower())
    )

    matched_states = [
        {
            "state_id": state.name,
            "name": state.state_name,
            "suggestionType": "state",
        }
        for _, state in ranked_states[:limit]
    ]

    matched_state_ids = {
        state["state_id"] for state in matched_states
    }

    # ---------------------------------------------------------
    # Cities
    # ---------------------------------------------------------

    city_rows = frappe.get_all(
        "City",
        filters={"is_active": 1},
        fields=["name", "city_name", "state", "country"],
        order_by="city_name asc",
    )

    ranked_cities = []
    directly_matched_city_ids = set()

    for city in city_rows:
        direct_score = _match_score(query, city.city_name)
        score = direct_score

        if direct_score:
            directly_matched_city_ids.add(city.name)

        # Include cities belonging to a matched state as suggestions,
        # without treating every one of them as a locality-search match.
        if city.state in matched_state_ids:
            score = max(score, 300)

        if score:
            ranked_cities.append((score, city))

    ranked_cities.sort(
        key=lambda item: (-item[0], item[1].city_name.lower())
    )

    matched_city_ids = set(directly_matched_city_ids)

    # ---------------------------------------------------------
    # Destinations
    # ---------------------------------------------------------

    destination_rows = frappe.db.sql(
        """
        SELECT
            d.name AS destination_id,
            d.destination_name AS name,
            d.state,
            d.country,
            d.latitude,
            d.longitude,
            dc.city AS city_id,
            c.city_name
        FROM `tabDestination` d
        LEFT JOIN `tabDestination City` dc
            ON dc.parent = d.name
            AND dc.parenttype = 'Destination'
            AND dc.parentfield = 'cities'
        LEFT JOIN `tabCity` c
            ON c.name = dc.city
        WHERE d.is_active = 1
        ORDER BY d.destination_name ASC
        """,
        as_dict=True,
    )

    destinations = {}

    for row in destination_rows:
        destination_id = row.destination_id

        if destination_id not in destinations:
            destinations[destination_id] = {
                "name": row.name,
                "destination_id": destination_id,
                "state": row.state,
                "country": row.country,
                "latitude": row.latitude,
                "longitude": row.longitude,
                "city_ids": [],
                "cities": [],
            }

        if row.city_id and row.city_id not in destinations[destination_id]["city_ids"]:
            destinations[destination_id]["city_ids"].append(row.city_id)
            destinations[destination_id]["cities"].append({
                "name": row.city_id,
                "city_name": row.city_name,
            })

    ranked_destinations = []
    directly_matched_destination_ids = set()

    for destination in destinations.values():
        direct_score = _match_score(query, destination["name"])
        score = direct_score

        if direct_score:
            directly_matched_destination_ids.add(
                destination["destination_id"]
            )

        if destination["state"] in matched_state_ids:
            score = max(score, 300)

        if set(destination["city_ids"]) & matched_city_ids:
            score = max(score, 250)

        if score:
            ranked_destinations.append((score, destination))

    ranked_destinations.sort(
        key=lambda item: (-item[0], item[1]["name"].lower())
    )

    # Only a directly matched destination should expand locality results.
    for _, destination in ranked_destinations:
        if destination["destination_id"] in directly_matched_destination_ids:
            matched_city_ids.update(destination["city_ids"])

    # ---------------------------------------------------------
    # Localities: rank in Python to support spelling mistakes.
    # ---------------------------------------------------------

    locality_rows = frappe.db.sql(
        """
        SELECT
            l.name AS locality_id,
            l.locality_name AS name,
            l.city AS city_id,
            l.latitude,
            l.longitude,
            c.city_name,
            c.state,
            c.country
        FROM `tabLocality` l
        INNER JOIN `tabCity` c ON c.name = l.city
        WHERE l.is_active = 1
          AND c.is_active = 1
        ORDER BY l.locality_name ASC
        """,
        as_dict=True,
    )

    ranked_localities = []

    # A direct state search should show states and cities,
    # not unrelated localities whose names happen to contain the state.
    is_direct_state_search = any(
        _normalize(state.state_name) == query
        for state in state_rows
    )

    if not is_direct_state_search:
        for locality in locality_rows:
            score = _match_score(query, locality.name)

            if locality.city_id in matched_city_ids:
                score = max(score, 200)

            if score:
                ranked_localities.append((score, locality))

    ranked_localities.sort(
        key=lambda item: (-item[0], item[1].name.lower())
    )

    return {
        "states": matched_states,
        "destinations": [
            destination
            for _, destination in ranked_destinations[:limit]
        ],
        "localities": [
            {
                "locality_id": locality.locality_id,
                "name": locality.name,
                "city_id": locality.city_id,
                "latitude": locality.latitude,
                "longitude": locality.longitude,
                "city_name": locality.city_name,
                "state": locality.state,
                "country": locality.country,
            }
            for _, locality in ranked_localities[:limit]
        ],
    }
