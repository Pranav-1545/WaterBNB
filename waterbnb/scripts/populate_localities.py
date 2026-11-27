
"""
WaterBNB Locality Importer
Imports neighbourhood/locality data from OpenStreetMap using Overpass.

Run from bench root:
    bench --site water.bnb execute waterbnb.scripts.populate_localities.run

Dry-run (default, maximum 20 new localities per city):
    bench --site water.bnb execute waterbnb.scripts.populate_localities.run

Preview selected cities:
    bench --site water.bnb execute waterbnb.scripts.populate_localities.run --kwargs '{"only_cities": ["Pune", "Patna", "Ahmedabad"]}'

Actual import (maximum 20 NEW localities per city):
    bench --site water.bnb execute waterbnb.scripts.populate_localities.run --kwargs '{"dry_run": false, "only_cities": ["Pune", "Patna", "Ahmedabad"]}'

Import a different batch size:
    bench --site water.bnb execute waterbnb.scripts.populate_localities.run --kwargs '{"dry_run": true, "max_localities_per_city": 10}'

OSM data is licensed under ODbL.
Attribute OpenStreetMap contributors in the product.
"""

import json
import time
import urllib.error
import urllib.parse
import urllib.request

from collections import defaultdict

import frappe


OVERPASS_URL = "https://overpass-api.de/api/interpreter"
INDIA_BBOX = (6.0, 68.0, 36.0, 98.0)

MAX_RETRIES = 4
RETRY_BASE_SECONDS = 3
REQUEST_TIMEOUT = 90

LOCALITY_PLACE_VALUES = "suburb|neighbourhood|quarter|locality|borough"


MAJOR_CITIES = [
    ("Lucknow", "Uttar Pradesh"),
    ("Varanasi", "Uttar Pradesh"),
    ("Kanpur", "Uttar Pradesh"),
    ("Agra", "Uttar Pradesh"),
    ("Prayagraj", "Uttar Pradesh"),

    ("Mumbai", "Maharashtra"),
    ("Pune", "Maharashtra"),
    ("Nagpur", "Maharashtra"),
    ("Nashik", "Maharashtra"),
    ("Chhatrapati Sambhajinagar", "Maharashtra"),

    ("Patna", "Bihar"),
    ("Gaya", "Bihar"),
    ("Muzaffarpur", "Bihar"),

    ("Kolkata", "West Bengal"),
    ("Howrah", "West Bengal"),
    ("Siliguri", "West Bengal"),
    ("Durgapur", "West Bengal"),

    ("Visakhapatnam", "Andhra Pradesh"),
    ("Vijayawada", "Andhra Pradesh"),
    ("Guntur", "Andhra Pradesh"),
    ("Tirupati", "Andhra Pradesh"),

    ("Indore", "Madhya Pradesh"),
    ("Bhopal", "Madhya Pradesh"),
    ("Jabalpur", "Madhya Pradesh"),
    ("Gwalior", "Madhya Pradesh"),

    ("Chennai", "Tamil Nadu"),
    ("Coimbatore", "Tamil Nadu"),
    ("Madurai", "Tamil Nadu"),
    ("Tiruchirappalli", "Tamil Nadu"),
    ("Salem", "Tamil Nadu"),

    ("Jaipur", "Rajasthan"),
    ("Jodhpur", "Rajasthan"),
    ("Udaipur", "Rajasthan"),
    ("Kota", "Rajasthan"),
    ("Ajmer", "Rajasthan"),

    ("Bengaluru", "Karnataka"),
    ("Mysuru", "Karnataka"),
    ("Mangaluru", "Karnataka"),
    ("Hubballi", "Karnataka"),
    ("Belagavi", "Karnataka"),

    ("Ahmedabad", "Gujarat"),
    ("Surat", "Gujarat"),
    ("Vadodara", "Gujarat"),
    ("Rajkot", "Gujarat"),
    ("Gandhinagar", "Gujarat"),
]


# Target city -> actual WaterBNB City.city_name
CITY_RECORD_ALIASES = {
    ("Ahmedabad", "Gujarat"): "Ahmadabad",
    ("Vijayawada", "Andhra Pradesh"): "Vijayawada Municipal Corporation",
    ("Chennai", "Tamil Nadu"): "Greater Chennai Corporation",
    ("Mumbai", "Maharashtra"): "Greater Mumbai",
}


# OSM names used to find city centres.
OSM_CITY_NAMES = {
    "Ahmedabad": "Ahmedabad",
    "Vijayawada": "Vijayawada",
    "Chennai": "Chennai",
    "Mumbai": "Mumbai",
}


# Do not assign all Bengaluru localities to one corporation.
DEFERRED_CITIES = {
    ("Bengaluru", "Karnataka"): (
        "Multiple Bengaluru corporation records; "
        "requires boundary-based mapping."
    ),
}


def _normalise(value):
    return (value or "").strip().casefold()


def _escape_overpass(value):
    return value.replace("\\", "\\\\").replace('"', '\\"')


def _overpass(query, timeout=REQUEST_TIMEOUT):
    """Submit an Overpass query with retries for temporary failures."""

    body = urllib.parse.urlencode({"data": query}).encode("utf-8")

    for attempt in range(MAX_RETRIES):
        request = urllib.request.Request(
            OVERPASS_URL,
            data=body,
            headers={
                "User-Agent": (
                    "WaterBNB-locality-import/1.0 "
                    "(local development import)"
                ),
                "Content-Type": "application/x-www-form-urlencoded",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))

        except urllib.error.HTTPError as exc:
            retryable = exc.code in (429, 500, 502, 503, 504)

            if not retryable or attempt == MAX_RETRIES - 1:
                raise

            delay = RETRY_BASE_SECONDS * (2 ** attempt)

            print(
                f"Overpass HTTP {exc.code}; retrying in {delay}s "
                f"({attempt + 1}/{MAX_RETRIES})",
                flush=True,
            )
            time.sleep(delay)

        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            if attempt == MAX_RETRIES - 1:
                raise

            delay = RETRY_BASE_SECONDS * (2 ** attempt)

            print(
                f"Overpass connection error: {exc}; "
                f"retrying in {delay}s ({attempt + 1}/{MAX_RETRIES})",
                flush=True,
            )
            time.sleep(delay)

    raise RuntimeError("Overpass request failed after retries.")


def _get_target_city_docs():
    """Index active cities by city name and linked state name."""

    states = frappe.get_all(
        "State",
        filters={"is_active": 1},
        fields=["name", "state_name", "country"],
        limit_page_length=10000,
    )

    state_names = {
        state.name: state.state_name
        for state in states
    }

    docs = frappe.get_all(
        "City",
        filters={"is_active": 1},
        fields=["name", "city_name", "state", "country"],
        limit_page_length=10000,
    )

    by_pair = defaultdict(list)

    for doc in docs:
        state_name = state_names.get(doc.state)

        if not state_name:
            continue

        key = (
            _normalise(doc.city_name),
            _normalise(state_name),
        )
        by_pair[key].append(doc)

    return by_pair


def _resolve_city(city_name, state_name, city_index):
    """Resolve a target to exactly one WaterBNB City document."""

    mapped_name = CITY_RECORD_ALIASES.get(
        (city_name, state_name),
        city_name,
    )

    key = (
        _normalise(mapped_name),
        _normalise(state_name),
    )

    matches = city_index.get(key, [])

    if len(matches) == 1:
        return matches[0], None

    if len(matches) > 1:
        return None, {
            "status": "ambiguous_waterbnb_city_record",
            "matching_city_ids": [doc.name for doc in matches],
        }

    return None, {
        "status": "city_not_found_in_waterbnb",
        "expected_city_name": mapped_name,
    }


def _find_city_center(city_name):
    """
    Find an OSM city centre.

    If OSM returns one city boundary relation and a city-centre node,
    prefer the relation's centre.
    """

    osm_name = OSM_CITY_NAMES.get(city_name, city_name)
    name = _escape_overpass(osm_name)

    south, west, north, east = INDIA_BBOX

    query = f"""
    [out:json][timeout:45];
    nwr["name"="{name}"]["place"~"^(city|town)$"]
      ({south},{west},{north},{east});
    out center tags;
    """

    payload = _overpass(query, timeout=60)
    candidates = []

    for element in payload.get("elements", []):
        if "lat" in element and "lon" in element:
            lat = element["lat"]
            lon = element["lon"]

        elif element.get("center"):
            lat = element["center"].get("lat")
            lon = element["center"].get("lon")

        else:
            continue

        if lat is None or lon is None:
            continue

        candidates.append({
            "latitude": float(lat),
            "longitude": float(lon),
            "type": element.get("type"),
            "id": element.get("id"),
        })

    if not candidates:
        return None, 0

    relations = [
        item for item in candidates
        if item["type"] == "relation"
    ]

    # Prefer exactly one boundary relation.
    if len(relations) == 1:
        selected = relations[0]

        return (
            selected["latitude"],
            selected["longitude"],
        ), len(candidates)

    # Multiple boundary relations are still ambiguous.
    if len(relations) > 1:
        return None, len(candidates)

    # Without a relation, accept only one candidate.
    if len(candidates) == 1:
        selected = candidates[0]

        return (
            selected["latitude"],
            selected["longitude"],
        ), 1

    return None, len(candidates)


def _fetch_localities(city_name, lat, lon, radius_m):
    """Fetch named neighbourhood-like OSM features around a city centre."""

    query = f"""
    [out:json][timeout:75];
    nwr(around:{int(radius_m)},{lat},{lon})
      ["place"~"^({LOCALITY_PLACE_VALUES})$"]
      ["name"];
    out center tags;
    """

    payload = _overpass(query, timeout=REQUEST_TIMEOUT)
    results = {}

    for element in payload.get("elements", []):
        tags = element.get("tags") or {}

        name = (
            tags.get("name:en")
            or tags.get("name")
            or ""
        ).strip()

        if not name:
            continue

        if "lat" in element and "lon" in element:
            item_lat = element["lat"]
            item_lon = element["lon"]

        elif element.get("center"):
            item_lat = element["center"].get("lat")
            item_lon = element["center"].get("lon")

        else:
            continue

        if item_lat is None or item_lon is None:
            continue

        if _normalise(name) == _normalise(city_name):
            continue

        key = _normalise(name)

        candidate = {
            "name": name,
            "latitude": float(item_lat),
            "longitude": float(item_lon),
            "osm_type": element.get("type"),
            "osm_id": element.get("id"),
            "place_type": tags.get("place"),
        }

        previous = results.get(key)

        # Prefer a node if both a node and an area have the same name.
        if previous is None or (
            candidate["osm_type"] == "node"
            and previous["osm_type"] != "node"
        ):
            results[key] = candidate

    return sorted(
        results.values(),
        key=lambda item: item["name"].casefold(),
    )


def run(
    dry_run=True,
    radius_m=18000,
    max_cities=None,
    only_cities=None,
    start_after=None,
    max_localities_per_city=20,
):
    """
    Preview or import locality records.

    max_localities_per_city:
        Maximum number of NEW localities selected per city.
        Defaults to 20. Pass None for no limit.

    only_cities:
        Optional list of target city names.

    start_after:
        Optional city name. Processing starts after this target.
    """

    if not isinstance(radius_m, (int, float)) or not 1000 <= radius_m <= 50000:
        frappe.throw("radius_m must be between 1,000 and 50,000 metres.")

    if max_cities is not None and (
        not isinstance(max_cities, int) or max_cities < 1
    ):
        frappe.throw("max_cities must be a positive integer.")

    if max_localities_per_city is not None and (
        not isinstance(max_localities_per_city, int)
        or max_localities_per_city < 1
    ):
        frappe.throw(
            "max_localities_per_city must be a positive integer or None."
        )

    city_index = _get_target_city_docs()
    targets = list(MAJOR_CITIES)

    if only_cities:
        requested = {_normalise(name) for name in only_cities}

        targets = [
            item for item in targets
            if _normalise(item[0]) in requested
        ]

        found_names = {_normalise(item[0]) for item in targets}
        unknown = requested - found_names

        if unknown:
            frappe.throw(
                "Unknown city names in only_cities: "
                + ", ".join(sorted(unknown))
            )

    if start_after:
        positions = [
            i for i, item in enumerate(targets)
            if _normalise(item[0]) == _normalise(start_after)
        ]

        if not positions:
            frappe.throw(f"start_after city not found: {start_after}")

        targets = targets[positions[0] + 1:]

    if max_cities:
        targets = targets[:max_cities]

    report = {
        "dry_run": bool(dry_run),
        "radius_m": int(radius_m),
        "max_localities_per_city": max_localities_per_city,
        "cities": [],
        "totals": {
            "cities_found": 0,
            "cities_deferred": 0,
            "cities_missing_in_waterbnb": 0,
            "ambiguous_waterbnb_city_records": 0,
            "ambiguous_osm_city_centres": 0,
            "localities_found": 0,
            "selected_for_import": 0,
            "would_insert": 0,
            "inserted": 0,
            "already_present": 0,
            "errors": 0,
        },
    }

    print(
        f"Starting locality import: {len(targets)} cities | "
        f"radius={radius_m}m | "
        f"limit={max_localities_per_city} per city | "
        f"dry_run={dry_run}",
        flush=True,
    )

    for index, (city_name, state_name) in enumerate(targets):
        print(
            f"\n[{index + 1}/{len(targets)}] {city_name}, {state_name}",
            flush=True,
        )

        row = {
            "city": city_name,
            "state": state_name,
            "status": "pending",
            "localities_found": 0,
            "selected_for_import": 0,
            "selected_localities": [],
        }

        deferred_reason = DEFERRED_CITIES.get(
            (city_name, state_name)
        )

        if deferred_reason:
            row["status"] = "deferred"
            row["reason"] = deferred_reason

            report["totals"]["cities_deferred"] += 1
            report["cities"].append(row)

            print("Deferred: " + deferred_reason, flush=True)
            continue

        city_doc, resolution = _resolve_city(
            city_name,
            state_name,
            city_index,
        )

        if resolution:
            row.update(resolution)

            if resolution["status"] == "city_not_found_in_waterbnb":
                report["totals"]["cities_missing_in_waterbnb"] += 1
            else:
                report["totals"]["ambiguous_waterbnb_city_records"] += 1

            report["cities"].append(row)
            print("Skipped: " + row["status"], flush=True)
            continue

        savepoint = f"locality_import_city_{index}"

        try:
            if not dry_run:
                frappe.db.savepoint(savepoint)

            center, candidate_count = _find_city_center(city_name)

            if center is None:
                row["status"] = "osm_city_center_not_unique"
                row["osm_candidates"] = candidate_count

                report["totals"]["ambiguous_osm_city_centres"] += 1
                report["cities"].append(row)

                print(
                    f"Skipped: OSM returned {candidate_count} "
                    "matching centres",
                    flush=True,
                )
                continue

            time.sleep(2)

            localities = _fetch_localities(
                city_name,
                center[0],
                center[1],
                radius_m,
            )

            row["city_docname"] = city_doc.name
            row["city_center"] = {
                "latitude": center[0],
                "longitude": center[1],
            }
            row["osm_localities_found"] = len(localities)
            row["localities_found"] = len(localities)

            report["totals"]["cities_found"] += 1
            report["totals"]["localities_found"] += len(localities)

            # Load existing localities for this city.
            existing = frappe.get_all(
                "Locality",
                filters={"city": city_doc.name},
                fields=["name", "locality_name"],
                limit_page_length=10000,
            )

            existing_by_name = {
                _normalise(item.locality_name): item.name
                for item in existing
            }

            # Remove existing names before applying the batch limit.
            new_localities = [
                locality
                for locality in localities
                if _normalise(locality["name"]) not in existing_by_name
            ]

            already_present = len(localities) - len(new_localities)

            report["totals"]["already_present"] += already_present

            if max_localities_per_city is not None:
                selected_localities = new_localities[
                    :max_localities_per_city
                ]
            else:
                selected_localities = new_localities

            row["already_present"] = already_present
            row["new_localities_available"] = len(new_localities)
            row["selected_for_import"] = len(selected_localities)
            row["selected_localities"] = [
                item["name"] for item in selected_localities
            ]

            report["totals"]["selected_for_import"] += len(
                selected_localities
            )

            report["totals"]["would_insert"] += len(
                selected_localities
            )

            if not dry_run:
                for locality in selected_localities:
                    doc = frappe.get_doc({
                        "doctype": "Locality",
                        "locality_name": locality["name"],
                        "city": city_doc.name,
                        "latitude": locality["latitude"],
                        "longitude": locality["longitude"],
                        "is_active": 1,
                    })

                    doc.insert(ignore_permissions=True)

                    existing_by_name[
                        _normalise(locality["name"])
                    ] = doc.name

                    report["totals"]["inserted"] += 1

                # Commit this city independently.
                frappe.db.commit()

            row["status"] = "previewed" if dry_run else "imported"

        except Exception as exc:
            if not dry_run:
                try:
                    frappe.db.rollback(save_point=savepoint)
                except Exception:
                    frappe.db.rollback()

            row["status"] = "error"
            row["error"] = str(exc)[:500]

            report["totals"]["errors"] += 1

            frappe.log_error(
                title=f"WaterBNB locality import failed: {city_name}",
                message=frappe.get_traceback(),
            )

        report["cities"].append(row)

        print(
            f"Result: {row['status']} | "
            f"OSM found={row.get('localities_found', 0)} | "
            f"selected={row.get('selected_for_import', 0)}",
            flush=True,
        )

        if index < len(targets) - 1:
            time.sleep(2)

    print("\nIMPORT REPORT")
    print(json.dumps(report, indent=2, ensure_ascii=False))

    return report
