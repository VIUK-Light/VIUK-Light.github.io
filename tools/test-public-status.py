#!/usr/bin/env python3
from email.message import Message
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from urllib.error import HTTPError, URLError
import unittest
from unittest.mock import patch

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
    def test_recheck_only_failed_probes(self):
        for states in (["operational"], ["unknown"], ["degraded", "operational"],
                       ["degraded", "degraded", "operational"], ["degraded"] * 3):
            with patch.object(status, "probe", side_effect=states) as probe, patch.object(status, "sleep") as sleep:
                self.assertEqual(status.timed_probe(probe)[0], states[-1])
                self.assertEqual(probe.call_count, len(states))
                self.assertEqual([call.args[0] for call in sleep.call_args_list], [2, 5][:len(states)-1])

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

    def check_series_live(self, spec, config):
        def opener(request, timeout):
            if request.full_url == status.SERIES + "shared/live-spec.mjs":
                if isinstance(spec, Exception):
                    raise spec
                return Response(spec, "application/javascript", request.full_url)
            self.assertEqual(request.full_url, "https://omoi-for-us-online.omoi-live.workers.dev/api/config")
            self.assertEqual(request.get_header("Origin"), status.SERIES.rstrip("/"))
            return Response(config, url=request.full_url)
        return status.series_live(opener=opener)

    def test_series_live_follows_the_deployed_protocol(self):
        for version in (4, 6, 7):
            spec = b"// Shared client and Worker version\r\nexport const LIVE_PROTOCOL = %d;\r\n" % version
            config = b'{"liveProtocol":%d,"turnstileEnabled":true}' % version
            self.assertEqual(self.check_series_live(spec, config), "operational")
        spec = b"export const LIVE_PROTOCOL = 6;\n"
        for config in (b'{"liveProtocol":4,"turnstileEnabled":true}',
                       b'{"liveProtocol":"6","turnstileEnabled":true}',
                       b'{"liveProtocol":6,"turnstileEnabled":false}'):
            self.assertEqual(self.check_series_live(spec, config), "degraded")

    def test_series_live_requires_one_specification_and_preserves_unknown(self):
        spec = b"export const LIVE_PROTOCOL = 6;\n"
        config = b'{"liveProtocol":6,"turnstileEnabled":true}'
        for invalid in (b"", spec * 2, b"// " + spec, b"export const LIVE_PROTOCOL = 0;"):
            self.assertEqual(self.check_series_live(invalid, config), "degraded")
        self.assertEqual(self.check_series_live(URLError("timeout"), config), "unknown")

    def test_combined_data_keeps_worst_observed_condition(self):
        self.assertEqual(status.combined(["operational", "operational", "operational"]), "operational")
        self.assertEqual(status.combined(["operational", "unknown", "operational"]), "unknown")
        self.assertEqual(status.combined(["degraded", "unknown", "operational"]), "degraded")

    def test_published_question_schema(self):
        self.assertTrue(status.omoi_questions([{"id": "example", "question": "どれが好き？"}]))
        self.assertFalse(status.omoi_questions([{"id": "example", "question": " "}]))
        self.assertFalse(status.omoi_questions([]))


    def test_history_is_bounded_and_only_preserves_public_verdicts(self):
        now = 1800000000
        previous = {"checkedAt": "2027-01-15T07:59:00Z", "checks": {"level2": "degraded",
                    "other": "operational", "level3": "unknown"},
                    "history": [[now - 90*86400, {"level2": "+"}],
                                [now - 89*86400, {"level2": "-"}],
                                [now - 1800, {"level2": "+", "other": "+", "level3": "invalid"}]]}
        self.assertEqual(status.history(previous, ["level2", "level3"], now),
                         [(now - 89*86400, {"level2": "-"}), (now - 1800, {"level2": "+"}), (now - 60, {"level2": "-"})])

    def test_question_and_classroom_data(self):
        self.assertTrue(status.question_file("couples")([{"text": "Example"}]))
        self.assertFalse(status.question_file("us")({"series": "us", "questions": []}))
        self.assertTrue(status.pickup({"levels": {k: ["x"] for k in "234"}}))
        self.assertFalse(status.pickup({"levels": {"2": ["x"]}}))
        files = dict(status.resources())
        self.assertTrue(files["dashboard"][2](b"export function createTeacherDashboard() {}"))
        self.assertFalse(files["dashboard"][2](b"<!doctype html>"))


if __name__ == "__main__":
    unittest.main()
