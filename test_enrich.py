"""Offline evidence, timing, idempotence and public request budget tests."""
from datetime import UTC, datetime
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch

import enrich as e


class EvidenceTests(TestCase):
    def setUp(self):
        self.seq = [1735689600 + i * 60 for i in range(1000)]
        self.row = dict(id="1", name="new/App", basis="ClickHouse · old/App",
                        created="2024-12-31T23:00:00Z", timeline=e.h.timeline(self.seq), posts=[])
        self.hit = dict(objectID="21", created_at_i=self.seq[400], title="Show HN: App",
                        author="a", url="https://www.github.com/New/App/releases/tag/v1")

    def test_link_boundaries_and_alias(self):
        index = e.names([self.row])
        for path, kind in (("http://github.com/new/APP/?q=1", "github_repo"),
                           ("https://github.com/old/app.git", "github_alias"),
                           (self.hit["url"], "github_subpath")):
            self.assertEqual(e.identify(path, index), (self.row, kind))
        for path in ("https://github.com.example/new/App", "https://evil@github.com/new/App",
                     "https://github.com/new/App2", "https://github.com/new/App/../other",
                     "https://github.com/new/App%2Fbad", "https://github.com/new/App/%2e%2e", "file://github.com/new/App",
                     "https://github.com/other/App", "https://[", None):
            self.assertIsNone(e.identify(path, index))
        ambiguous = e.names([self.row, dict(self.row, name="old/app", id="2")])
        self.assertIsNone(e.identify("https://github.com/old/app", ambiguous))

    def test_window_and_url_dedup(self):
        earlier = dict(self.hit, objectID="30", created_at_i=self.seq[0] - 10)
        hits = [dict(self.hit, created_at_i=t) for t in
                (self.seq[0] - 3601, self.seq[-1], self.seq[-1]+10)]
        hits += [dict(self.hit, title=" "), dict(self.hit, objectID="0"), self.hit, earlier]
        self.assertEqual(len(e.merge_hits([self.row], hits)), 2)
        self.assertFalse(e.merge_hits([self.row], hits))
        first, second = self.row["posts"]
        self.assertEqual(first["time"], earlier["created_at_i"])
        self.assertEqual(second["url"], "https://news.ycombinator.com/item?id=21")
        self.assertEqual(second["match_basis"], "github_subpath")
        self.assertEqual(second["linked_url"], self.hit["url"])

    def test_exact_archive_and_complete_windows_only(self):
        post = dict(time=self.seq[400], metrics={"before":400, "6":360})
        short = dict(time=self.seq[100], metrics={"before":100, "6":360})
        conflict = dict(time=self.seq[400], metrics={"before":42})
        self.row["posts"] = [post, short, conflict]
        changed = self.seq.copy()
        changed[99] += 1  # Same daily buckets, different 100th event.
        for sample in (changed, self.seq[:-1], self.seq[::-1]):
            self.assertEqual(e.fill(self.row, sample), 0)
        self.assertEqual(e.fill(self.row, self.seq), 1)
        self.assertEqual(post["metrics"], {"before":400, "before_6":360, "6":360})
        self.assertNotIn("before_6", short["metrics"])
        self.assertEqual(conflict["metrics"], {"before":42})
        self.assertEqual(e.fill(self.row, self.seq), 0)

    @patch.object(e.cohort, "fetch_times")
    @patch.object(Path, "is_file", return_value=False)
    def test_one_bounded_batch(self, exists, fetch):
        e.merge_hits([self.row], [self.hit])
        rows = [dict(self.row, id=str(i), basis=f"ClickHouse · owner/repo{i}") for i in range(60)]
        fetch.return_value = {}
        self.assertEqual(e.backfill(rows), 0)
        fetch.assert_called_once()
        self.assertEqual(len(fetch.call_args.args[0]), e.MAX_FETCH)
        self.assertTrue(all(r["name"].startswith("owner/repo") for r in fetch.call_args.args[0]))

    @patch.object(e.h, "load")
    @patch.object(Path, "is_file", return_value=True)
    @patch.object(e.cohort, "fetch_times")
    def test_local_cache_priority(self, fetch, exists, load):
        load.return_value = self.seq
        e.merge_hits([self.row], [self.hit])
        self.assertEqual(e.backfill([self.row]), 1)
        fetch.assert_not_called()
        self.assertEqual(self.row["posts"][0]["metrics"]["before_6"], 360)

    def test_schedule_limits(self):
        now = datetime(2026, 12, 20, tzinfo=UTC)
        self.assertEqual(len(list(e.windows(now, False))), 1)
        periods = sorted(e.windows(now, True))
        self.assertEqual(len(periods), 8)
        self.assertTrue(all(x[1] == y[0] for x, y in zip(periods, periods[1:])))
        self.assertEqual(periods[-1][1], int(now.timestamp()))

    def test_recent_week_and_half_months(self):
        sunday = datetime(2026, 12, 27, 3, tzinfo=UTC)
        (a, b), = e.windows(sunday, False)
        self.assertEqual(b - a, 14 * 86400)
        monday = datetime(2026, 12, 28, 3, tzinfo=UTC)
        (a, b), = e.windows(monday, False)
        self.assertEqual(e.h.iso(a), "2026-12-16 00:00:00")
        self.assertEqual(b, int(monday.timestamp()))
        tuesday = datetime(2026, 12, 29, 3, tzinfo=UTC)
        (c, d), = e.windows(tuesday, False)
        self.assertEqual(e.h.iso(c), "2026-12-01 00:00:00")
        self.assertEqual(d, a)

    @patch.object(e.h, "fetch", return_value={"hits": []})
    def test_public_search_without_user_token(self, fetch):
        self.assertFalse(e.search(10, 20))
        fetch.assert_called_once()
        url = fetch.call_args.args[0]
        self.assertTrue(url.startswith("https://hn.algolia.com/api/v1/search?"))
        self.assertIn("hitsPerPage=1000", url)
        self.assertIn("restrictSearchableAttributes=url", url)
        self.assertIn("created_at_i%3E%3D10%2Ccreated_at_i%3C20", url)

    @patch.object(e.h, "fetch")
    def test_daily_source_and_link(self, fetch):
        row = {**self.row, "aliases": ["new/App", "old/App"]}
        fake = dict(self.hit, objectID="22", url="https://github.com/new/App2")
        old = dict(self.hit, objectID="23", url="https://github.com/old/App")
        fetch.return_value = {"hits": [self.hit, fake, old]}
        posts = e.h.hn(row)
        self.assertEqual([p["match_basis"] for p in posts], ["github_subpath", "github_alias"])
        self.assertEqual([p["linked_url"] for p in posts], [self.hit["url"], old["url"]])

    def test_saved_evidence(self):
        rows = e.h.load(e.CASES, [])
        index = e.names(rows)
        for row in rows:
            posts = row["posts"]
            self.assertEqual(len(posts), len({p["url"] for p in posts}))
            for post in posts:
                if post.get("source") != "HN" or not post.get("match_basis", "").startswith("github_"):
                    continue
                with self.subTest(repo=row["name"], story=post["url"]):
                    self.assertEqual(e.identify(post["linked_url"], index), (row, post["match_basis"]))
                    self.assertRegex(post["url"], r"^https://news\.ycombinator\.com/item\?id=[1-9][0-9]*$")
                    self.assertGreaterEqual(post["time"], e.h.epoch(row["created"]))
