#!/usr/bin/env python3
"""배포본 실조작 점검 — 라이브 주소에서 샘플을 대조해 결과·넘침·허브 내비를 확인한다.

사용법: python scripts/live_check.py [URL]
"""
from __future__ import annotations

import os
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402

URL = sys.argv[1] if len(sys.argv) > 1 else "https://changgi.github.io/privacy-policy-redline/"
SHOTS = ROOT / "snapshots"


def main() -> int:
    SHOTS.mkdir(exist_ok=True)
    errors: list[str] = []
    results: list[tuple[str, bool, str]] = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        resp = page.goto(URL, wait_until="load")
        page.wait_for_timeout(600)
        check("라이브 응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "no response"))
        check("라이브 h1", page.locator("h1").count() == 1)

        page.click("#load-sample")
        page.wait_for_function("document.querySelector('#old-text').value.length > 1000", timeout=15000)
        page.click("#run-compare")
        page.wait_for_selector("#rows .row", timeout=15000)
        page.wait_for_timeout(400)
        check("라이브 샘플 대조", page.locator("#rows .row").count() == 14, f"{page.locator('#rows .row').count()}행")
        check("라이브 점검 15항목", page.locator("#check-grid .chk").count() == 15)
        check("라이브 넘침 0 (1920)", page.evaluate("document.documentElement.scrollWidth") <= 1920)
        page.screenshot(path=str(SHOTS / "live-report-1920.png"))

        hub = page.evaluate("!!window.__hubNavLoaded")
        check("허브 내비 로드", bool(hub))

        mobile = browser.new_page(viewport={"width": 390, "height": 844})
        mobile.goto(URL, wait_until="load")
        mobile.click("#load-sample")
        mobile.wait_for_function("document.querySelector('#old-text').value.length > 1000", timeout=15000)
        mobile.click("#run-compare")
        mobile.wait_for_selector("#rows .row", timeout=15000)
        mobile.wait_for_timeout(300)
        check("라이브 넘침 0 (390)", mobile.evaluate("document.documentElement.scrollWidth") <= 390)
        mobile.screenshot(path=str(SHOTS / "live-report-390.png"))

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:2]))
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n  {passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
