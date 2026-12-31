#!/usr/bin/env python3
"""Sample only public, read-only VIUK-Light URLs; output a sanitized JSON snapshot."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from time import monotonic, sleep
import sys
from html.parser import HTMLParser
import json
import re
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

SITE = "https://viuk-light.org/"
OMOI = "https://omoi.viuk-light.org/"
SERIES = "https://omoi-for.viuk-light.org/"
OMOI_31_START = datetime.fromisoformat("2027-01-01T00:00:00+09:00")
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
        and entries[key].get("questionFile") == key + ".json"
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
            accepted = ("text/javascript", "application/javascript") if media == "text/javascript" else (media,)
            if response.status != 200 or response.headers.get_content_type() not in accepted:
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


def question_file(series):
    def valid(data):
        if series == "couples":
            questions = data
        else:
            if data.get("series") != series or data.get("publicationStatus") != "published":
                return False
            questions = data.get("questions")
        key = "prompt" if series == "us" else "text"
        return isinstance(questions, list) and bool(questions) and all(
            isinstance(row, dict) and isinstance(row.get(key), str) and row[key].strip()
            for row in questions
        )
    return valid


def pickup(data):
    levels = data.get("levels", {})
    return all(isinstance(levels.get(n), list) and levels[n] and
               all(isinstance(q, str) and q.strip() for q in levels[n]) for n in ("2", "3", "4"))


def resources(now=None):
    # Only fixed, public assets. No room codes, credentials or participant data.
    files = {
        "catalog": ("画面/データベース/database.html", "database.js"),
        "custom": ("画面/選択/custom-select.html", "custom-select.js"),
        "cards": ("画面/対話/question.html", "question.js"),
        "worksheet": ("画面/対話/worksheet.html", "worksheet.js"),
        "printCards": ("画面/印刷/print-cards.html", "print-cards.js"),
        "school": ("画面/選択/student-select.html", "student-select.js"),
        "teacher": ("画面/選択/teacher-dashboard.html", "purpose=live"),
        "preview": ("画面/選択/student-preview.html", "student-preview.js"),
        "entry": ("/", "roomCodeForm"),
        "room": ("/room.js", "new WebSocket("),
        "dashboard": ("/teacher-dashboard.js", "export function createTeacherDashboard"),
        "classTools": ("/classroom-tools.js", "export function createClassroomTools"),
        "groups": ("/group-discussion.js", "export function createGroupDiscussion"),
        "present": ("/presentation.js", "presentationQuestion"),
        "exportAnswers": ("/classroom-export.js", "export function downloadClassroomAnswers"),
    }
    if (now or datetime.now(timezone.utc)) >= OMOI_31_START:
        files.update({
            "kids": ("kids/", "kids.js"),
            "kidsCards": ("kids/cards.js", "const kidsDecks = ["),
            "schoolHome": ("school/", "kids-school-link"),
            "kidsSchool": ("school/kids/", "classroom.js"),
        })
    for key, (path, marker) in files.items():
        url = "https://omoi-live.omoi-live.workers.dev" + path if path.startswith("/") else OMOI + quote(path)
        media = "text/javascript" if path.endswith(".js") else "text/html"
        yield key, (url, media, lambda body, expected=marker.encode(): expected in body)


def lesson_resources():
    files = {
        "lessonLibrary": ("school/library/", "library.js"),
        "lessonTemplates": ("school/library/library.js", "setOrderedDeckIds"),
        "lessonCards": ("スクリプト/lesson-cards.js", "window.OmoiLessonCards"),
        "lessonEditor": ("スクリプト/student-preview.js", "window.OmoiSharedLessons"),
        "lessonDecks": ("スクリプト/teacher-decks.js", "window.OmoiTeacherDecks"),
        "sharedLessons": ("スクリプト/shared-lessons.js", "window.OmoiSharedLessons"),
        "kidsPreparation": ("school/kids/classroom.js", "window.OmoiSharedLessons"),
    }
    for key, (path, marker) in files.items():
        media = "text/javascript" if path.endswith(".js") else "text/html"
        yield key, (OMOI + quote(path), media, lambda body, expected=marker.encode(): expected in body)
    yield "lessonStorage", ("https://omoi-live.omoi-live.workers.dev/api/health/lessons",
                            "application/json", json_matches(lambda x: x.get("ok") is True))


def series_live(opener=urlopen):
    # Compare with the published client on every attempt, without executing the module.
    protocol = None

    def specification(body):
        nonlocal protocol
        matches = re.findall(rb"^export const LIVE_PROTOCOL = ([0-9]+);\r?$", body, re.MULTILINE)
        if len(matches) != 1:
            return False
        protocol = int(matches[0])
        return 0 < protocol < 2**53

    state = probe(SERIES + "shared/live-spec.mjs", "text/javascript", specification, None, opener)
    if state != "operational":
        return state
    return probe("https://omoi-for-us-online.omoi-live.workers.dev/api/config", "application/json",
                 json_matches(lambda x: type(x.get("liveProtocol")) is int and x["liveProtocol"] == protocol
                              and x.get("turnstileEnabled") is True), SERIES.rstrip("/"), opener)


def teens():
    return combined([
        probe(SERIES + "teens/", "text/html", lambda body: b"teens.mjs" in body),
        probe(SERIES + "teens/stories.mjs", "text/javascript",
              lambda body: re.search(rb"export const stories\s*=\s*\[\s*\{", body)),
    ])


def timed_probe(check, *args):
    # Record one verdict per slot and only the final attempt's response time.
    for delay in (0, 2, 5):
        if delay:
            sleep(delay)
        start = monotonic()
        state = check(*args)
        elapsed = round((monotonic() - start) * 1000)
        if state != "degraded":
            break
    return state, elapsed


def history(previous, keys, now):
    # Compact, fixed-key time series. Only carry over timestamp and verdict.
    rows = {}
    cutoff = ((now + 9 * 3600) // 86400 - 89) * 86400 - 9 * 3600
    for stamp, states in previous.get("history", []):
        if type(stamp) is int and cutoff <= stamp < now and isinstance(states, dict):
            rows[stamp] = {k: states[k] for k in keys if states.get(k) in ("+", "-")}
    if previous.get("checkedAt"):
        stamp = int(datetime.fromisoformat(previous["checkedAt"].replace("Z", "+00:00")).timestamp())
        if cutoff <= stamp < now:
            codes = {"operational": "+", "degraded": "-"}
            checks = previous["checks"]
            rows[stamp] = {k: codes[checks[k]] for k in keys if checks.get(k) in codes}
    return sorted(rows.items())


def snapshot(previous=None, now=None):
    started = now or datetime.now(timezone.utc)
    past = (previous or {}).get("checks", {})
    teens_published = "teens" in past
    lessons_published = "lessonStorage" in past

    def teacher(body):
        nonlocal lessons_published
        if b"shared-lessons.js" in body or b"school/library/" in body:
            lessons_published = True
        return b"purpose=live" in body and (not lessons_published or all(
            value in body for value in (b"shared-lessons.js", b"school/library/", b"classroom=1")
        ))

    def manifest(data):
        nonlocal teens_published
        entry = data.get("series", {}).get("teens", {})
        if entry.get("status") == "published":
            teens_published = True
        return series_manifest(data) and (not teens_published or (
            entry.get("status") == "published" and entry.get("storyFile") == "teens/stories.mjs"
        ))

    endpoints = {
        **dict(resources(started)),
        "pickup": (OMOI + quote("データ/ピックアップ/questions.json"), "application/json", json_matches(pickup)),
        "website": (SITE, "text/html", page_named("VIUK-Light")),
        "omoi": (OMOI, "text/html", page_named("Omoi")),
        "omoiFor": (SERIES, "text/html", page_named("Omoi for Series")),
        "omoiForData": (SERIES + "shared/series-manifest.json", "application/json", json_matches(manifest)),
        "omoiLive": ("https://omoi-live.omoi-live.workers.dev/api/health", "application/json",
                     json_matches(lambda x: x.get("ok") is True and x.get("testMode") is False
                                  and x.get("turnstileConfigured") is True and x.get("rateLimiterOk") is True)),
        **{key: (SERIES + "shared/questions/" + name + ".json", "application/json",
                 json_matches(question_file("us" if key == "usEveryone" else name)))
           for key, name in (("couples", "couples"), ("us", "us"), ("usEveryone", "us-everyone"),
                             ("adults", "adults"), ("selfCare", "self-care"))},
        **{f"level{level}": (OMOI + quote(f"データ/質問/level{level}.json"), "application/json",
                            json_matches(omoi_questions)) for level in (2, 3, 4)},
    }
    endpoints["teacher"] = (*endpoints["teacher"][:2], teacher)
    with ThreadPoolExecutor(max_workers=8) as pool:
        jobs = {key: pool.submit(timed_probe, probe, *args) for key, args in endpoints.items()}
        jobs["omoiForLive"] = pool.submit(timed_probe, series_live)
        jobs["teacher"].result()
        if started >= OMOI_31_START and lessons_published:
            for key, args in lesson_resources():
                jobs[key] = pool.submit(timed_probe, probe, *args)
        jobs["omoiForData"].result()
        if teens_published:
            jobs["teens"] = pool.submit(timed_probe, teens)
        results = {key: job.result() for key, job in jobs.items()}
    checks = {key: result[0] for key, result in results.items()}
    now = (now or datetime.now(timezone.utc)).replace(microsecond=0)
    return {
        "schemaVersion": 2,
        "checkedAt": now.isoformat().replace("+00:00", "Z"),
        "checks": checks,
        "elapsedMs": {k: ms for k, (state, ms) in results.items() if state != "unknown"},
        "history": history(previous or {}, checks, int(now.timestamp())),
    }


if __name__ == "__main__":
    previous = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else None
    print(json.dumps(snapshot(previous), separators=(",", ":")))
