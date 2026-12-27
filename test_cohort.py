"""Offline checks for the historical sample and its source adapters."""
from datetime import UTC, date, datetime, timedelta
import json
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch

import cohort


class CaseArchiveTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cases = json.loads((Path(__file__).parent / "data/cases.json").read_text(encoding="utf8"))

    def test_size_and_identity(self):
        self.assertGreaterEqual(len(self.cases), 500)
        self.assertEqual(len({int(r["id"]) for r in self.cases}), len(self.cases))
        self.assertEqual(len({r["name"].casefold() for r in self.cases}), len(self.cases))
        for row in self.cases:
            self.assertRegex(row["id"], r"^[1-9][0-9]*$")
            self.assertIsNotNone(cohort.h.NAME.fullmatch(row["name"]))

    def test_utc_daily_totals_and_milestone_ranks(self):
        for row in self.cases:
            with self.subTest(repo=row["name"]):
                timeline = row["timeline"]
                self.assertEqual(timeline["records"], 1000)
                daily = timeline["daily"]
                ranks = {}
                total = 0
                for day, n in sorted(daily.items()):
                    self.assertEqual(date.fromisoformat(day).isoformat(), day)
                    self.assertIs(type(n), int)
                    self.assertGreater(n, 0)
                    ranks[day] = range(total + 1, total + n + 1)
                    total += n
                self.assertEqual(total, 1000)
                marks = timeline["milestones"]
                self.assertTrue({"1","10","50","100","500","1000"} <= set(marks))
                stamps = []
                for key in sorted(marks, key=int):
                    value = datetime.strptime(marks[key], "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC)
                    self.assertIn(int(key), ranks[value.date().isoformat()])
                    stamps.append(value)
                self.assertEqual(stamps, sorted(stamps))
                self.assertLess(stamps[0], stamps[-1])
                self.assertLessEqual(stamps[-1] - stamps[0], timedelta(days=180))
                lag = stamps[0] - datetime.fromisoformat(row["created"])
                self.assertGreaterEqual(lag, timedelta())
                # The 30-day acquisition filter applies to automatically selected cases.
                if row.get("selection") != "curated":
                    self.assertLessEqual(lag, timedelta(days=30))
                for day in timeline.get("spikes", []):
                    self.assertGreaterEqual(daily[day], 30)


class IngestionTests(TestCase):
    row = dict(name="User/App", created="2025-01-01T00:00:00Z")
    start = 1735689600

    def test_boundaries_and_bad_samples(self):
        first = self.start + 30*86400
        last = first + 180*86400
        valid = [first]*500 + [last]*500
        self.assertTrue(cohort.verified(self.row, valid))
        for bad in ([], valid[1:], valid+[last], [first]*1000, valid[::-1],
                    [self.start-1]+valid[1:], [t+1 for t in valid], valid[:-1]+[last+1]):
            self.assertFalse(cohort.verified(self.row, bad))
        with self.assertRaises(KeyError):
            cohort.verified({}, valid)
        with self.assertRaises(ValueError):
            cohort.verified({"created":"2025-02-30T00:00:00Z"}, valid)

    @patch.object(cohort, "query")
    def test_batched_event_and_post_matching(self, query):
        events = [["User/App", self.start+i*360] for i in range(1000)]
        events.append(["User/Small", self.start])
        link = "https://github.com/user/app"
        hn = [[1,"Before creation","u",self.start-10,link],
              [2,"Wrong host","u",self.start,"https://example.org/user/app"],
              [3,"Show HN","u",self.start+3600,link]]
        query.side_effect = [events, hn]
        rows = list(cohort.assemble([self.row,dict(self.row,name="User/Small")]))
        self.assertEqual(len(rows), 1)
        self.assertIn("LIMIT 1000 BY repo_name", query.call_args_list[0].args[0])
        self.assertNotIn("user/small", query.call_args_list[1].args[0])
        self.assertEqual(rows[0]["timeline"]["records"], 1000)
        post, = rows[0]["posts"]
        self.assertEqual(post["url"], "https://news.ycombinator.com/item?id=3")
        self.assertEqual(post["metrics"]["before"], 10)
        self.assertEqual(post["metrics"]["6"], 60)

    @patch.object(cohort, "query", return_value=[])
    def test_missing_events_skip_story_query(self, query):
        self.assertEqual(list(cohort.assemble([self.row])), [])
        self.assertEqual(query.call_count, 1)

    @patch.object(cohort.h, "write")
    @patch.object(cohort, "assemble", return_value=[])
    @patch.object(cohort.h, "github")
    @patch.object(cohort.h, "load", return_value=[{"id":"5","name":"Org/Old"}])
    def test_ingest_deduplicates_old_ids_names_and_batch_rows(self, load, github, assemble, write):
        github.return_value = {"items":[
            dict(id=key,full_name=name,created_at=self.row["created"],description=None,
                 language="Python",license=None)
            for key,name in [(5,"Org/Renamed"),(6,"org/old"),(7,"Org/New"),(7,"Org/Again")]
        ]}
        cohort.ingest(date(2025,1,1),date(2025,2,1))
        self.assertEqual([r["name"] for r in assemble.call_args.args[0]], ["Org/New"])
        write.assert_called_once()
