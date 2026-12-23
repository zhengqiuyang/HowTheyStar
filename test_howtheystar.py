import json
import unittest
from unittest.mock import patch
import howtheystar as h


class Tests(unittest.TestCase):
    def test_dedupe_and_hour_boundary(self):
        row = dict(id="1",type="WatchEvent",repo=dict(name="a/b",id=42),
                   created_at="2025-01-01T01:10:00Z")
        line = json.dumps(row).encode()
        self.assertEqual(h.aggregate([line,line], "2025-01-01T01"), {"42":["a/b",1]})
        self.assertFalse(h.aggregate([line], "2025-01-01T02"))

    def test_alias(self):
        r = h.candidates([{"1":["a/prev",1]},None,{"1":["org/new",3]}],
                         h.date.today(),{},False)[0]
        self.assertEqual(r["events"],4)
        self.assertEqual(r["aliases"],["a/prev","org/new"])

    def test_match(self):
        self.assertTrue(h.match_repo("https://github.com/Org/A/tree/main",["org/a"]))
        for link in ["https://github.com/org/ab","https://github.com.evil.org/org/a"]:
            self.assertFalse(h.match_repo(link,["org/a"]))

    def test_intervals(self):
        self.assertEqual(h.measure([0,1,3600,21601],1),{"before":1,"6":2})
        self.assertFalse(h.measure([0],2))

    def test_spike(self):
        t=h.timeline(list(range(1000)))
        self.assertEqual(t["spikes"],["1970-01-01"])
        self.assertEqual(t["milestones"]["1000"],h.iso(999))

    def test_fallback(self):
        row=dict(name="a/b",stars=2)
        with patch.object(h,"history",return_value=[1]), patch.object(h,"hn",return_value=[]), \
             patch.object(h,"releases",return_value=[]), patch.object(h,"surviving",return_value=[2,3]):
            h.research(row)
        self.assertEqual(row["timeline"]["records"],2)
        self.assertIn("GitHub",row["basis"])

    def test_escape(self):
        self.assertNotIn("<",h.clean("<script>"))
        self.assertNotIn("@",h.clean("@someone"))

    def test_readme_unavailable(self):
        row=dict(name="a/b",description="hello",language="Go")
        with patch.object(h,"github",side_effect=TimeoutError):
            h.summary(row,{},False)
        self.assertIn("hello",row["summary"])
        self.assertFalse(row["ai"])

    def test_repair_idempotent(self):
        import tempfile
        from pathlib import Path
        from contextlib import chdir
        day = str(h.datetime.now(h.UTC).date()-h.timedelta(days=2))
        with tempfile.TemporaryDirectory() as folder, chdir(folder):
            target = Path("data")/(day+".json")
            h.write(target,dict(date=day,missing=[3],projects=[dict(id="1",events=1)]))
            with patch.object(h,"hour",return_value={"1":["a/b",4]}), patch.object(h,"render",return_value="ok"):
                h.repair()
                h.repair()
            self.assertEqual(h.load(target,{})["projects"][0]["events"],5)
