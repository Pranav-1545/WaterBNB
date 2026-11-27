# Copyright (c) 2026, Prnv and contributors
# For license information, please see license.txt

import requests
import frappe
from frappe.utils import cint


BASE_URL = "https://lgd-json-api.vercel.app/api"

HEADERS = {
    "Accept": "application/json",
    "User-Agent": "WaterBNB-Location-Importer/1.0"
}


def fetch_page(endpoint, page=1, limit=100):
    """Fetch one page from the location API."""

    url = f"{BASE_URL}/{endpoint}"

    response = requests.get(
        url,
        params={"page": page, "limit": limit},
        headers=HEADERS,
        timeout=30
    )

    response.raise_for_status()
    return response.json()


def extract_records(payload):
    """Extract the data array from different common API response formats."""

    if isinstance(payload, list):
        return payload

    if isinstance(payload, dict):
        for key in ("data", "results", "items", "records"):
            if isinstance(payload.get(key), list):
                return payload[key]

    return []


def fetch_all(endpoint):
    """Fetch every page using API pagination metadata."""

    records = []
    page = 1

    while True:
        print(f"Fetching {endpoint}: page {page}")

        payload = fetch_page(endpoint, page=page, limit=100)
        batch = extract_records(payload)

        if not batch:
            break

        records.extend(batch)

        pagination = payload.get("pagination", {})
        total_pages = pagination.get("pages", 1)

        if page >= total_pages:
            break

        page += 1

    print(f"Fetched {len(records)} records from {endpoint}")
    return records

def normalize_name(value):
    """Normalize names for matching without changing the stored display name."""

    if not value:
        return ""

    return " ".join(str(value).strip().split()).casefold()


def import_states(states):
    """Import states and union territories."""

    created = 0
    existing = 0
    state_lookup = {}

    for item in states:

        state_name = (
            item.get("name")
            or item.get("stateName")
            or item.get("statename")
            or item.get("state_name")
        )

        if not state_name:
            continue

        state_name = str(state_name).strip()

        # State DocType uses state_name as its document name.
        existing_state = frappe.db.exists(
            "State",
            {"state_name": state_name}
        )

        if existing_state:
            state_doc = frappe.get_doc("State", existing_state)
            existing += 1

        else:
            state_doc = frappe.get_doc({
                "doctype": "State",
                "state_name": state_name,
                "country": "India",
                "is_active": 1
            })

            state_doc.insert(ignore_permissions=True)
            created += 1

        state_lookup[normalize_name(state_name)] = state_doc.name

    return state_lookup, created, existing


def import_cities(cities, state_lookup):
    """Import cities and associate them with their respective states."""

    created = 0
    existing = 0
    skipped = 0

    for item in cities:

        city_name = (
            item.get("name")
            or item.get("cityName")
            or item.get("city_name")
        )

        state_name = (
            item.get("stateName")
            or item.get("state_name")
            or item.get("state")
        )

        if not city_name or not state_name:
            skipped += 1
            continue

        city_name = str(city_name).strip()
        state_name = str(state_name).strip()

        state_docname = state_lookup.get(normalize_name(state_name))

        if not state_docname:
            skipped += 1
            continue

        # Duplicate check is based on BOTH city and state.
        duplicate = frappe.db.exists(
            "City",
            {
                "city_name": city_name,
                "state": state_docname
            }
        )

        if duplicate:
            existing += 1
            continue

        city_doc = frappe.get_doc({
            "doctype": "City",
            "city_name": city_name,
            "state": state_docname,
            "country": "India",
            "is_active": 1
        })

        city_doc.insert(ignore_permissions=True)
        created += 1

        # Commit periodically to avoid holding a huge transaction.
        if created % 200 == 0:
            frappe.db.commit()
            print(f"Created {created} cities so far...")

    return created, existing, skipped


def import_locations():
    """Main import function."""

    print("=" * 50)
    print("WaterBNB Location Import")
    print("=" * 50)

    # Fetch states.
    states = fetch_all("states")

    # Fetch cities.
    cities = fetch_all("cities")

    print("\nImporting states...")
    state_lookup, states_created, states_existing = import_states(states)

    frappe.db.commit()

    print("\nImporting cities...")
    cities_created, cities_existing, cities_skipped = import_cities(
        cities,
        state_lookup
    )

    frappe.db.commit()

    print("\n" + "=" * 50)
    print("IMPORT COMPLETED")
    print("=" * 50)

    print(f"States created:  {states_created}")
    print(f"States existing: {states_existing}")
    print(f"Cities created:  {cities_created}")
    print(f"Cities existing: {cities_existing}")
    print(f"Cities skipped:  {cities_skipped}")

    return {
        "states_created": states_created,
        "states_existing": states_existing,
        "cities_created": cities_created,
        "cities_existing": cities_existing,
        "cities_skipped": cities_skipped
    }
