from unittest import TestCase

from research import analyze


def report(marks, posts=(), daily=None):
    timeline = {"milestones":marks, "records":max(map(int,marks),default=0), "daily":daily or {}}
    return analyze({"curve":{"timeline":timeline,"posts":posts}})


def text(result, lang="en"):
    return " ".join(p["body"] for p in result[lang])


class ResearchTests(TestCase):
    marks={"1":0,"100":3600,"500":18000,"1000":27000}

    def test_rate_excludes_starting_event(self):
        note = report(self.marks)
        self.assertEqual(len(note["zh"]),len(note["en"]))
        self.assertIn("99.00",text(note))
        self.assertIn("200.00",text(note))
        self.assertIn("2.00 倍",text(note,"zh"))

    def test_no_division_by_zero(self):
        note = report({"1":0,"100":0,"500":1,"1000":2})
        self.assertNotIn("per hour",text(note))

    def test_missing_coverage(self):
        note = analyze({"latest":{"stars":9000}})
        self.assertIn("0 events",text(note))
        self.assertIn("千星耗时未知",text(note,"zh"))

    def test_rise_ignores_boundary_and_missing_days(self):
        marks = {"1":0,"1000":6*86400}
        daily = {"1970-01-01":1,"1970-01-02":50,"1970-01-04":90,"1970-01-05":100,
                 "1970-01-06":90,"1970-01-07":669}
        note = report(marks,daily=daily)
        self.assertIn("1970-01-05",text(note))
        self.assertIn("rise of 10 ",text(note))

    def test_windows_and_overlap(self):
        note = report({"1":1,"1000":100000}, [
            dict(source="Release",time=47000),
            dict(source="HN",time=24000,metrics={"before":50,"before_6":4,"6":30,"24":80}),
            dict(source="HN",time=200000,metrics={})])
        self.assertIn("4 and 30",text(note))
        self.assertIn("added 50 more",text(note))
        self.assertIn("另有 1 条",text(note,"zh"))

    def test_release_only(self):
        result = report(self.marks,[dict(source="Release",time=1200,metrics={"before":7})])
        self.assertIn("7 recorded stars",text(result))

    def test_after_cutoff(self):
        result = report(self.marks,[dict(source="HN",time=30000)])
        self.assertIn("cannot explain",text(result))
        self.assertNotIn("added 0",text(result))

    def test_known_first_zero_and_short_window(self):
        result = report(self.marks,[dict(source="HN",time=-500,metrics={"before":0})])
        self.assertIn("0 earlier events",text(result))
        self.assertIn("lack a complete window",text(result))
        self.assertNotIn("added 0",text(result))

    def test_uses_only_same_curve(self):
        result = analyze({"posts":[dict(source="HN",time=300)],
                          "curve":{"timeline":{"milestones":self.marks},"posts":[]}})
        self.assertIn("no linked external post",text(result))


class BenchmarkTests(TestCase):
    def setUp(self):
        from research import benchmark
        self.rows=[dict(id=str(i),milestones={"1":"2026-01-01 00:00:00","1000":f"2026-01-01 {h:02}:00:00"})
                   for i,h in enumerate([1,1,3,5],1)]
        self.cohort=benchmark(self.rows)

    def test_ties_and_median(self):
        for row in self.rows[:2]:
            notes=analyze({"latest":row,"curve":{"timeline":row}},self.cohort)
            self.assertIn("tied for #1 of 4",text(notes))
            self.assertIn("2.00 hours",text(notes))
            self.assertIn("比中位数短 50.0%",text(notes,"zh"))
        third=self.rows[2]
        notes=analyze({"latest":third,"curve":{"timeline":third}},self.cohort)
        self.assertIn("ranked #3 of 4",text(notes))
        self.assertIn("比中位数长 50.0%",text(notes,"zh"))

    def test_invalid_and_duplicate_samples(self):
        from research import benchmark
        bad=[{"id":"bad","milestones":{"1":a,"1000":b}}
             for a,b in [(3,1),(1,1),("bad",10),(0,float("inf")),(None,8)]]
        self.assertEqual(benchmark(bad+[{},None]),{})
        self.assertEqual(benchmark(self.rows+self.rows+bad),self.cohort)
        notes=analyze({"latest":self.rows[0],"curve":{"timeline":bad[2]}},self.cohort)
        self.assertNotIn("ranked",text(notes))
        self.assertNotIn("千星速度排名",[r["title"] for r in notes["zh"]])
