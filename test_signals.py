from unittest import TestCase
from signals import signals,feed
from tempfile import TemporaryDirectory
from pathlib import Path
from xml.etree import ElementTree as ET


class SignalTests(TestCase):
    def setUp(self):
        self.row=dict(id="42",name="org/test",events=10,new_search=True,stars=250)
        self.doc=dict(date="2026-12-23",missing=[],projects=[],watch=[self.row])
        self.state={"42":{"history":{f"2026-12-{i}":dict(events=3,complete=True) for i in (20,21,22)}}}

    def test_archive_gap(self):
        self.doc["missing"]=[2]
        self.assertEqual(signals(self.doc,self.state),[])

    def test_candidate_not_in_daily_and_feed(self):
        hits=signals(self.doc,self.state)
        self.assertEqual(len(hits[0]["tags"]),2)
        with TemporaryDirectory() as d:
            feed(Path(d),hits)
            self.assertEqual(ET.parse(Path(d)/"alerts.xml").findtext("channel/item/guid"),"2026-12-23-42")

    def test_missing_baseline_day(self):
        self.state["42"]["history"]["2026-12-21"]["complete"]=False
        self.row["stars"]=1000
        self.assertEqual(signals(self.doc,self.state),[])

    def test_not_zero_filled(self):
        self.row["events"]=9
        self.assertEqual(signals(self.doc,self.state)[0]["tags"],["千星前新秀"])
