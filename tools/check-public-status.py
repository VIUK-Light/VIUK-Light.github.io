#!/usr/bin/env python3
"""Sample only public, read-only VIUK-Light URLs; output a sanitized JSON snapshot."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
import json
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

SITE = "https://viuk-light.org/"
OMOI = "https://omoi.viuk-light.org/"
SERIES = "https://omoi-for.viuk-light.org/"
MAX_BYTES = 4_000_000


class PageTitle(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside_title = False
        self.parts = []

    def handle_starttag(self, tag, _):
        if tag == "title":
            self.inside_title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.inside_title = False

    def handle_data(self, data):
        if self.inside_title:
            self.parts.append(data)


def page_named(expected):
    def check(body):
        title = PageTitle()
        title.feed(body.decode("utf-8"))
        return expected in "".join(title.parts)
    return check


def json_matches(predicate):
    return lambda body: predicate(json.loads(body))


def omoi_questions(data):
    return isinstance(data, list) and bool(data) and all(
        isinstance(row, dict) and isinstance(row.get("id"), str)
        and isinstance(row.get("question"), str) and row["question"].strip()
        for row in data
    )


def series_manifest(data):
    entries = data.get("series", {})
    return data.get("schemaVersion") == 1 and all(
        entries.get(key, {}).get("status") == "published"
        and isinstance(entries[key].get("questionFile"), str)
        for key in ("couples", "us", "adults", "self-care")
    )


def probe(url, media, validator, origin=None, opener=urlopen):
    headers = {"User-Agent": "VIUK-Light-Public-Status/1", "Accept": media}
    if origin:
        headers["Origin"] = origin
    try:
        with opener(Request(url, headers=headers), timeout=10) as response:
            if response.geturl() != url:
                return "degraded"
            if response.status != 200 or response.headers.get_content_type() != media:
                return "degraded"
            body = response.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                return "unknown"
            return "operational" if validator(body) else "degraded"
    except HTTPError as error:
        # A sampler denied access or throttled is not proof of an outage.
        return "unknown" if error.code in (401, 403, 429) else "degraded"
    except (URLError, OSError):
        return "unknown"
    except (ValueError, TypeError, AttributeError, KeyError):
        return "degraded"


def combined(results):
    if "degraded" in results:
        return "degraded"
    if all(value == "operational" for value in results):
        return "operational"
    return "unknown"


def snapshot():
    endpoints = {
        "website": (SITE, "text/html", page_named("VIUK-Light")),
        "omoi": (OMOI, "text/html", page_named("Omoi")),
        "omoiFor": (SERIES, "text/html", page_named("Omoi for Series")),
        "omoiForData": (SERIES + "shared/series-manifest.json", "application/json", json_matches(series_manifest)),
        "omoiLive": ("https://omoi-live.omoi-live.workers.dev/api/health", "application/json",
                     json_matches(lambda x: x.get("ok") is True and x.get("testMode") is False
                                  and x.get("turnstileConfigured") is True and x.get("rateLimiterOk") is True)),
        "omoiForLive": ("https://omoi-for-us-online.omoi-live.workers.dev/api/config", "application/json",
                        json_matches(lambda x: x.get("liveProtocol") == 3 and x.get("turnstileEnabled") is True), SERIES.rstrip("/")),
        **{f"level{level}": (OMOI + quote(f"データ/質問/level{level}.json"), "application/json",
                            json_matches(omoi_questions)) for level in (2, 3, 4)},
    }
    with ThreadPoolExecutor(max_workers=8) as pool:
        jobs = {key: pool.submit(probe, *args) for key, args in endpoints.items()}
        checks = {key: job.result() for key, job in jobs.items()}
    checks["omoiData"] = combined([checks.pop(f"level{i}") for i in (2, 3, 4)])
    return {
        "schemaVersion": 1,
        "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "checks": checks,
    }


if __name__ == "__main__":
    print(json.dumps(snapshot(), indent=2))
