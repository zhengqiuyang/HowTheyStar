"""Backfill public Hacker News evidence for existing cases. Read-only unless --write.

The default rotates through half-months with a weekly recent refresh (1 HN request).
The optional one-off bootstrap samples 2023–26 in six-month windows. Neither
search is exhaustive. At most one public ClickHouse request verifies missing
event sequences. No GitHub API, credentials, or per-repo network requests.
"""
import argparse
from collections import Counter
from datetime import UTC, datetime, timedelta
from pathlib import Path
import time
from urllib.error import URLError
from urllib.parse import urlencode

import cohort
import howtheystar as h


CASES = h.DATA / "cases.json"
CACHE = Path(".cache/timecases")
SEARCH = "https://hn.algolia.com/api/v1/search?"
MAX_FETCH = 48


def archive_name(row):
    # Only a path recorded as the actual event source can count as a former name.
    prefix = "ClickHouse · "
    basis = row.get("basis", "")
    return basis[len(prefix):] if basis.startswith(prefix) else row["name"]


def names(rows):
    index = {}
    for row in rows:
        for name in (row["name"], archive_name(row)):
            if not h.NAME.fullmatch(name):
                continue
            key = name.lower()
            if index.setdefault(key, row) is not row:
                index[key] = None  # Ambiguous alias, skip both.
    return index


identify = h.identify_repo


def search(start, end):
    params = dict(query="github.com", tags="story", restrictSearchableAttributes="url",
                  numericFilters=f"created_at_i>={start},created_at_i<{end}",
                  attributesToRetrieve="title,url,author,created_at_i", hitsPerPage=1000)
    response = h.fetch(SEARCH + urlencode(params), timeout=25)
    return response["hits"][:1000]


def bounds(row):
    marks = row["timeline"]["milestones"]
    return h.epoch(marks["1"] + "Z"), h.epoch(marks["1000"] + "Z")


def merge_hits(rows, hits):
    """Add only stories submitted between repository creation and star #1000."""
    index = names(rows)
    added = set()
    known = {p["url"] for row in rows for p in row["posts"]}
    for hit in hits:
        linked = hit.get("url")
        found = identify(linked, index)
        if not found:
            continue
        row, basis = found
        stamp, key = hit.get("created_at_i"), str(hit.get("objectID", ""))
        title, author = hit.get("title"), hit.get("author")
        if not (key.isascii() and key.isdigit() and key[0] != "0" and
                type(stamp) is int and h.epoch(row["created"]) <= stamp < bounds(row)[1]
                and isinstance(title, str) and title.strip() and isinstance(author, str) and author):
            continue
        url = "https://news.ycombinator.com/item?id=" + key
        if url in known:
            continue
        row["posts"].append(dict(source="HN", title=title[:160], author=author,
                                 time=stamp, url=url, linked_url=linked,
                                 match_basis=basis, metrics={}))
        known.add(url)
        added.add(url)
    for row in rows:
        if any(p["url"] in added for p in row["posts"]):
            row["posts"].sort(key=lambda p: (p["time"], p["url"]))
    return added


def needs_counts(row, post):
    start, stop = bounds(row)
    t, metrics = post["time"], post.get("metrics", {})
    return t <= stop and ("before" not in metrics or
                          (start <= t - 21600 and "before_6" not in metrics))


def fill(row, seq):
    """Never derive hourly counts from daily buckets or an altered sample."""
    if not (isinstance(seq, list) and len(seq) == 1000 and all(type(t) is int for t in seq)
            and seq == sorted(seq) and h.timeline(seq) == row["timeline"]):
        return 0
    updated = 0
    for post in row["posts"]:
        if not needs_counts(row, post):
            continue
        values = h.measure(seq, post["time"])
        current = post.setdefault("metrics", {})
        if any(k in current and current[k] != v for k, v in values.items()):
            continue
        for k, v in values.items():
            current.setdefault(k, v)
        updated += 1
    return updated


def backfill(rows, cache=CACHE):
    pending, count = [], 0
    for row in rows:
        if not any(needs_counts(row, p) for p in row["posts"]):
            continue
        if not row["id"].isascii() or not row["id"].isdigit():
            continue
        path = cache / (row["id"] + ".json")
        if path.is_file():
            count += fill(row, h.load(path, []))
        elif h.NAME.fullmatch(archive_name(row)):
            pending.append(row)
    if pending:
        # Rotate on overflow so a permanently mismatched archive cannot starve later cases.
        offset = (datetime.now(UTC).date().toordinal() * MAX_FETCH) % len(pending)
        selected = (pending[offset:] + pending[:offset])[:MAX_FETCH]
        try:
            events = cohort.fetch_times([dict(name=archive_name(r)) for r in selected])
        except (URLError, TimeoutError, OSError, ValueError) as exc:
            h.warn("ClickHouse", exc)
        else:
            for row in selected:
                count += fill(row, events.get(archive_name(row), []))
    return count


def windows(now, bootstrap):
    """Half-open UTC ranges. Narrow sweeps reduce the impact of the 1,000-hit cap."""
    if bootstrap:
        for year in range(2026, 2022, -1):
            for month in (1, 7):
                start = datetime(year, month, 1, tzinfo=UTC)
                stop = datetime(year, 7, 1, tzinfo=UTC) if month == 1 else datetime(year + 1, 1, 1, tzinfo=UTC)
                if start < now:
                    yield int(start.timestamp()), int(min(stop, now).timestamp())
        return
    weekday = now.isoweekday()
    if weekday == 7 or now.year < 2023:
        start, stop = now - timedelta(days=14), now
    else:
        # Six historical windows per week, skipping a slot for recent stories.
        slots = (now.year - 2023) * 24 + 2 * (now.month - 1) + 1 + (now.day >= 16)
        # Start with the latest half-month on the first Monday of collection.
        day = (now.date() - datetime(2026, 12, 28).date()).days
        slot = slots - 1 - (day - day // 7) % slots
        year, month = 2023 + slot // 24, (slot // 2) % 12 + 1
        start = datetime(year, month, 16 if slot % 2 else 1, tzinfo=UTC)
        if slot % 2:
            stop = datetime(year + month // 12, month % 12 + 1, 1, tzinfo=UTC)
        else:
            stop = start.replace(day=16)
    if start < now:
        yield int(start.timestamp()), int(min(stop, now).timestamp())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Save additions to data/cases.json")
    parser.add_argument("--bootstrap", action="store_true", help="One-off historical sample (8 HN calls max)")
    args = parser.parse_args()
    rows = h.load(CASES, [])
    if not rows:
        parser.error("Missing case archive")
    hits = []
    for i, (start, stop) in enumerate(windows(datetime.now(UTC), args.bootstrap)):
        if i:
            time.sleep(2)
        try:
            hits.extend(search(start, stop))
        except (URLError, TimeoutError, OSError, ValueError, KeyError) as exc:
            h.warn("HN", exc)
            break  # Never retry a throttled provider.
    added = merge_hits(rows, hits)
    updated = backfill(rows)
    totals = Counter()
    for row in rows:
        for post in row["posts"]:
            if post["url"] in added:
                totals[h.iso(post["time"])[:4]] += 1
                print(row["name"], post["url"], post["linked_url"], post["title"][:80])
    print(f"New HN stories: {len(added)} {dict(totals)}. Updated metrics: {updated}.")
    if args.write and (added or updated):
        h.write(CASES, rows)


if __name__ == "__main__":
    main()
