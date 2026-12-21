#!/usr/bin/env python3
from email.message import Message
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from urllib.error import HTTPError, URLError
import unittest

spec = spec_from_file_location("status", Path(__file__).with_name("check-public-status.py"))
status = module_from_spec(spec)
spec.loader.exec_module(status)
TEST_URL = "https://example.invalid/data"


class Response:
    status = 200

    def __init__(self, body, media="application/json", url=TEST_URL):
        self.body = body
        self.url = url
        self.headers = Message()
        self.headers["content-type"] = media

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def read(self, size):
        return self.body[:size]

    def geturl(self):
        return self.url


class PublicStatus(unittest.TestCase):
    def probe(self, value):
        def opener(*_, **__):
            if isinstance(value, Exception):
                raise value
            return value
        return status.probe(TEST_URL, "application/json",
                            status.json_matches(lambda data: data.get("ok") is True),
                            opener=opener)

    def test_only_expected_response_is_operational(self):
        self.assertEqual(self.probe(Response(b'{"ok":true,"private":"not part of snapshot"}')), "operational")
        self.assertEqual(self.probe(Response(b'{"ok":false}')), "degraded")
        self.assertEqual(self.probe(Response(b"<h1>Wrong app</h1>", "text/html")), "degraded")
        self.assertEqual(self.probe(Response(b"{")), "degraded")
        self.assertEqual(self.probe(Response(b"[]")), "degraded")
        self.assertEqual(self.probe(Response(b'{"ok":true}', url="https://elsewhere.invalid/")), "degraded")

    def test_stale_or_ambiguous_probe_does_not_prove_outage(self):
        for code in (401, 403, 429, 500, 503):
            error = HTTPError(TEST_URL, code, "test", None, None)
            self.assertEqual(self.probe(error), "unknown" if code < 500 else "degraded")
        self.assertEqual(self.probe(URLError("timeout")), "unknown")

    def test_combined_data_keeps_worst_observed_condition(self):
        self.assertEqual(status.combined(["operational", "operational", "operational"]), "operational")
        self.assertEqual(status.combined(["operational", "unknown", "operational"]), "unknown")
        self.assertEqual(status.combined(["degraded", "unknown", "operational"]), "degraded")

    def test_published_question_schema(self):
        self.assertTrue(status.omoi_questions([{"id": "example", "question": "どれが好き？"}]))
        self.assertFalse(status.omoi_questions([{"id": "example", "question": " "}]))
        self.assertFalse(status.omoi_questions([]))


if __name__ == "__main__":
    unittest.main()
