import frappe
from frappe import _
from difflib import SequenceMatcher


@frappe.whitelist(allow_guest=True)
def search_cities(state, search_text, limit=10):
    """
    Search active cities belonging to a selected state.

    Matching priority:
    1. Exact matches
    2. Starts-with matches
    3. Contains matches
    4. Fuzzy spelling matches

    Returns actual City document names for Link field selection.
    """

    if not state or not search_text:
        return []

    state = str(state).strip()
    search_text = str(search_text).strip().lower()

    if not state or not search_text:
        return []

    if len(search_text) > 100:
        frappe.throw(_("Search text cannot exceed 100 characters."))

    # Confirm the selected state exists and is active.
    if not frappe.db.exists(
        "State",
        {
            "name": state,
            "is_active": 1,
        },
    ):
        return []

    limit = max(1, min(int(limit), 20))

    # Fetch only active cities belonging to the selected state.
    cities = frappe.db.sql(
        """
        SELECT name, city_name
        FROM `tabCity`
        WHERE state = %s
          AND is_active = 1
          AND city_name IS NOT NULL
        """,
        (state,),
        as_dict=True,
    )

    results = []

    for city in cities:
        name = city.city_name.strip()
        normalized = name.lower()

        # Exact match
        if normalized == search_text:
            score = 1000

        # Starts with the search text
        elif normalized.startswith(search_text):
            score = 800

        # Search text appears anywhere in the name
        elif search_text in normalized:
            score = 600

        # Fuzzy matching for spelling mistakes
        else:
            similarity = SequenceMatcher(
                None,
                search_text,
                normalized,
            ).ratio()

            # Avoid overly aggressive fuzzy matches for short queries.
            threshold = 0.45 if len(search_text) >= 4 else 0.70

            if similarity < threshold:
                continue

            score = similarity * 100

        results.append(
            {
                "name": city.name,
                "city_name": name,
                "score": score,
            }
        )

    # Highest relevance first.
    results.sort(
        key=lambda city: (
            -city["score"],
            city["city_name"].lower(),
        )
    )

    # Return only the requested number of results.
    return [
        {
            "name": city["name"],
            "city_name": city["city_name"],
        }
        for city in results[:limit]
    ]
