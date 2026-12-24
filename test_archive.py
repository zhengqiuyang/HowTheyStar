from unittest import TestCase
from build import collect


class ArchiveTests(TestCase):
    def test_week_boundary_and_dedup(self):
        post=dict(source="HN",url="https://news.ycombinator.com/item?id=1",time=1)
        row=dict(name="a/b",id="9",events=10,stars=500,posts=[post])
        docs=[dict(date=d,missing=[],projects=[row]) for d in
              ["2026-12-19","2026-12-20","2026-12-21"]]
        projects,weeks,posts,_=collect(docs,[])
        self.assertEqual(len(posts),1)
        self.assertEqual(len(projects["9"]["posts"]),1)
        self.assertEqual(weeks["2026-12-14"]["totals"]["9"]["events"],20)
        self.assertEqual(weeks["2026-12-21"]["totals"]["9"]["days"],1)

    def test_history_survives_rename_and_empty_snapshot(self):
        old=dict(name="a/b",id="9",events=5,stars=12,summary="sample",basis="events",posts=[],
                 timeline=dict(records=10,milestones={"10":"2024-01-01 00:00:00"}))
        new=dict(old,name="org/b",timeline=dict(records=0,milestones={}))
        docs=[dict(date="2026-12-20",missing=[1],projects=[old]),
              dict(date="2026-12-21",missing=[],projects=[new])]
        projects,_,_,reviews=collect(docs,[])
        self.assertEqual(reviews[0]["name"],"org/b")
        self.assertEqual(projects["9"]["curve"]["timeline"]["records"],10)
