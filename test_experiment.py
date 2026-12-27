import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import experiment as e


class ExperimentTests(unittest.TestCase):
    def setUp(self):
        self.repo = dict(id=e.REPO_ID, full_name=e.REPO, private=False,
                         html_url="https://github.com/"+e.REPO, created_at="2026-12-23T17:29:29Z",
                         stargazers_count=0, forks_count=0, open_issues_count=0)
        self.first = e.snapshot({},self.repo,"2026-12-27T01:00:00Z")

    def test_real_zero_no_backfill_or_duplicates(self):
        self.assertEqual(self.first["milestones"],[])
        self.assertEqual(e.snapshot(self.first,self.repo,"2026-12-27T10:00:00Z"),self.first)
        second=e.snapshot(self.first,self.repo,"2026-12-29T10:00:00Z")
        self.assertEqual([r["date"] for r in second["snapshots"]],["2026-12-27","2026-12-29"])

    def test_decline_keeps_milestones_and_baseline(self):
        up=e.snapshot(self.first,dict(self.repo,stargazers_count=12),"2026-12-27T02:00:00Z")
        down=e.snapshot(up,self.repo,"2026-12-27T03:00:00Z")
        self.assertEqual([m["stars"] for m in down["milestones"]],[1,10])
        self.assertEqual([r["stars"] for r in down["snapshots"]],[0,12,0])

    def test_identity_and_counts(self):
        for args in [dict(id=0),dict(private=True),dict(stargazers_count=None)]:
            with self.assertRaises(ValueError):
                e.snapshot(self.first,dict(self.repo,**args),"2026-12-28T02:00:00Z")

    def test_deployments(self):
        run=dict(event="push",conclusion="success",head_branch="main",head_sha="a"*40,
                 display_title="Ship V0.7 new site",updated_at="2026-12-28T02:30:00Z",html_url="example")
        events=e.build_events([dict(run,conclusion="failure"),dict(run,event="schedule")],[])
        self.assertEqual(events,[])
        events=e.build_events([run,run],[])
        self.assertEqual([r["version"] for r in events],["V0.7"])
        self.assertEqual(e.build_events([],events),events)

    def test_exact_day_checkpoints(self):
        points = [dict(date="2026-12-27",stars=5),dict(date="2027-01-03",stars=3)]
        week, month = e.checkpoints(points)
        self.assertEqual(week["net_stars"],-2)
        self.assertEqual(month["status"],"pending")
        missed = e.checkpoints(points+[dict(date="2027-01-28",stars=8)])[1]
        self.assertEqual(missed["status"],"missing")
        self.assertIsNone(missed["net_stars"])

    def test_repository_outage_preserves_previous_file(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/"experiment.json"
            e.write(path,self.first)
            with patch.object(e,"github",side_effect=TimeoutError):
                with self.assertRaises(TimeoutError):
                    e.collect(path)
            self.assertEqual(e.load(path,{}),self.first)
