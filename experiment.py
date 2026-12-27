"""Read-only observations of HowTheyStar's own public repository, in UTC."""
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
import re

from howtheystar import DATA, github, load, warn, write

REPO = "zhengqiuyang/HowTheyStar"
ROOT = "/repos/" + REPO
REPO_ID = 1509005827
THRESHOLDS = (1, 10, 50, 100, 500, 1000)
# The original two public site builds predated versioned commit subjects.
EARLY_BUILDS = {
    "fd7987cb10cdb94baa20f73649fe7a66fa66d64d": "V0.3",
    "fd8857b2b004322daeefdd2d5a58976b8cd67bd3": "V0.4",
}


def build_events(runs, prior):
    """Save the first successful push workflow observed per version, not a GitHub Release."""
    events = {event["version"]: event for event in prior}
    for run in sorted(runs, key=lambda r: r["updated_at"]):
        if run["event"] != "push" or run["conclusion"] != "success" or run["head_branch"] != "main":
            continue
        version = EARLY_BUILDS.get(run["head_sha"])
        if not version:
            match = re.match(r"^(?:ship|release) (v\d+\.\d+(?:\.\d+)?)\b", run["display_title"], re.I)
            if not match:
                continue
            version = match.group(1).upper()
        at = run["updated_at"]
        if version not in events or events[version]["at"] > at:
            events[version] = dict(date=at[:10], at=at, version=version,
                                   url=run["html_url"], sha=run["head_sha"])
    return sorted(events.values(), key=lambda e: e["at"])


def snapshot(previous, repo, at):
    """First sample stays immutable. Later samples retain daily closes and new milestones."""
    if repo["id"] != REPO_ID or repo["private"] or repo["full_name"] != REPO:
        raise ValueError("Unexpected repository or visibility")
    if previous and previous["id"] != repo["id"]:
        raise ValueError("Experiment history belongs to a different repository")
    values = dict(stars=repo["stargazers_count"], forks=repo["forks_count"],
                  open_issues=repo["open_issues_count"])
    if any(type(n) is not int or n < 0 for n in values.values()):
        raise ValueError("Invalid public count")
    times = list(previous.get("snapshots", []))
    if times and at < times[-1]["observed_at"]:
        raise ValueError("Observation cannot predate the latest sample")
    item = dict(date=at[:10], observed_at=at, **values)
    milestones = list(previous.get("milestones", []))
    crossed = {m["stars"] for m in milestones}
    # Repeated collection on one UTC day must not erase a recorded threshold.
    if times and times[-1]["date"] == item["date"]:
        if all(times[-1][k] == v for k,v in values.items()):
            return previous
        if len(times) > 1 and not any(m["observed_at"] == times[-1]["observed_at"] for m in milestones):
            times.pop()
    times.append(item)
    for threshold in THRESHOLDS:
        if values["stars"] >= threshold and threshold not in crossed:
            milestones.append(dict(stars=threshold, observed_at=at))
    return dict(repo=REPO, id=repo["id"], url=repo["html_url"], created_at=repo["created_at"],
                source="https://api.github.com" + ROOT,
                snapshots=times, milestones=milestones, events=previous.get("events", []))


def checkpoints(times):
    """Fixed calendar dates, never a forward-filled or nearest-day estimate."""
    first = times[0]
    by_day = {item["date"]: item for item in times}
    results = []
    for days in (7, 30):
        target = str(date.fromisoformat(first["date"]) + timedelta(days=days))
        sample = by_day.get(target)
        results.append(dict(days=days, date=target,
                            status="observed" if sample else "pending" if target > times[-1]["date"] else "missing",
                            net_stars=sample["stars"]-first["stars"] if sample else None))
    return results


def collect(path=DATA/"experiment.json"):
    previous = load(path, {})
    repo = github(ROOT)
    at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    result = snapshot(previous, repo, at)
    try:
        runs = github(ROOT + "/actions/workflows/daily.yml/runs?event=push&status=success&per_page=100")
        result["events"] = build_events(runs["workflow_runs"], result["events"])
    except (OSError, ValueError, KeyError, TypeError) as error:
        warn("workflow evidence", error)
    result["checkpoints"] = checkpoints(result["snapshots"])
    write(Path(path), result)
    latest = result["snapshots"][-1]
    print("Experiment:", latest["observed_at"], latest["stars"], "stars,",
          latest["forks"], "forks,", len(result["events"]), "builds")


if __name__ == "__main__":
    collect()
