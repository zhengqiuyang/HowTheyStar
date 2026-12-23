import unittest
from unittest.mock import patch
import social
import howtheystar as h


class Channels(unittest.TestCase):
    row=dict(name="a/b",aliases=["a/b"],created="2020-01-01T00:00:00Z")

    def test_refs(self):
        text="https://twitter.com/one/status/123456789123?x=1 https://www.reddit.com/r/example/comments/abc/hello"
        self.assertEqual(list(social.social_links(text)),[
            ("X","https://x.com/one/status/123456789123"),("Reddit","https://www.reddit.com/comments/abc/")])
        self.assertFalse(list(social.social_links("https://x.com.evil.org/one/status/123456789123")))

    def test_exact(self):
        self.assertTrue(social.direct("https://github.com/a/b/",self.row))
        self.assertFalse(social.direct("https://github.com/a/bx",self.row))

    @patch.dict("os.environ",{"REDDIT_ACCESS_TOKEN":"fake","X_BEARER_TOKEN":"fake","ALLOW_X_API":"true"})
    def test_chronology(self):
        with patch.object(social,"native",side_effect=[
            {"data":{"children":[{"data":{"created_utc":1741000000,"url":"https://github.com/a/b","id":"a1"}}]}},
            {"data":[{"id":"123","created_at":"2024-01-01T00:00:00Z","entities":{"urls":[{"expanded_url":"https://github.com/a/b"}]}}]}]):
            rows=social.trace(dict(self.row),lambda _:{"items":[]},lambda *a,**k:{"posts":[]})
            self.assertEqual([p["source"] for p in rows],["X","Reddit"])

    def test_ai(self):
        with patch.object(h,"fetch",return_value={"choices":[{"message":{"content":"<think>secret</think>这是一个用于文档编辑的工具。"}}]}):
            self.assertEqual(h.generate("",[]),"这是一个用于文档编辑的工具。")

    def test_unsupported_platform(self):
        with patch.object(h,"fetch",return_value={"choices":[{"message":{"content":"该应用支持Windows和多平台设备运行。"}}]}):
            self.assertFalse(h.generate("",["macOS"]))
