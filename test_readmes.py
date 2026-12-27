from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from howtheystar import write
from readmes import generate


class ReadmeTests(TestCase):
    def test_landing_pages_use_latest_day_and_deduplicated_counts(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            row = dict(id="31", name="example/tools", score=6.2, stars=31, events=5,
                       summary="原文", description="Original", posts=[dict(url="https://news.ycombinator.com/item?id=1",
                                                                         source="HN", time=123)])
            for day in ("2026-12-24", "2026-12-21"):
                write(root/"data"/f"{day}.json", dict(date=day, projects=[row], missing=[1]))
            write(root/"data"/"locales.json", {"31": dict(en="A tool | test", zh="小工具")})
            write(root/"data"/"experiment.json",dict(snapshots=[
                dict(date="2026-12-27", observed_at="2026-12-27T17:10:00Z", stars=0, forks=0)]))
            generate(root)
            zh=(root/"README.md").read_text(encoding="utf8")
            en=(root/"README.en.md").read_text(encoding="utf8")
            self.assertIn("1 个项目档案",zh)
            self.assertIn("1 条传播文案",zh)
            self.assertIn("小工具",zh)
            self.assertIn("A tool \\| test",en)
            self.assertIn("23/24",en)
            self.assertIn("2026-12-24 UTC",en)
            self.assertIn("0 stars",en)
            self.assertIn("README.en.md",zh)
            self.assertIn("README.md",en)
            self.assertIn("reports/2026-12-24.md",en)
