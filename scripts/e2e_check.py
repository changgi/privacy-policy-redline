#!/usr/bin/env python3
"""화면 실조작 검증 (Playwright) — 20개 항목.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 샘플 불러오기·대조·필터·검색·
파일 업로드·내보내기·초기화까지 눌러 확인한다. 실패하면 종료코드 1.

사용법: python scripts/e2e_check.py [--headed] [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed)
        page = browser.new_page(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="load")
        page.wait_for_timeout(300)

        # 1 랜딩
        check("랜딩 — h1 1개", page.locator("h1").count() == 1)
        check("랜딩 — 대조 버튼 잠김", page.is_disabled("#run-compare"))

        # 2 샘플 불러오기
        page.click("#load-sample")
        page.wait_for_function("document.querySelector('#old-text').value.length > 1000", timeout=5000)
        check(
            "샘플 — 두 문서 로드",
            page.eval_on_selector("#old-text", "e => e.value.includes('제1조')")
            and page.eval_on_selector("#new-text", "e => e.value.includes('가명정보')"),
        )
        check("샘플 — 버튼 활성화", page.is_enabled("#run-compare"))

        # 3 대조 실행
        page.click("#run-compare")
        page.wait_for_selector("#rows .row", timeout=10000)
        page.wait_for_timeout(200)
        check("대조 — 행 14개(동일 접힘)", page.locator("#rows .row").count() == 14, str(page.locator("#rows .row").count()))
        summary = page.inner_text("#summary")
        check("대조 — 요약 수치", all(x in summary for x in ["12", "1", "2"]), summary.replace("\n", " ")[:70])
        badges = page.locator("#rows .badge.changed").count()
        check("대조 — 변경 배지 12", badges == 12, str(badges))

        # 4 강조 표시
        ins = page.locator(".seg ins").count()
        check("대조 — 신설 문구 강조", ins >= 5, f"ins {ins}개")

        # 5 필터
        page.click('[data-filter="added"]')
        page.wait_for_timeout(150)
        check("필터 — 신설", page.locator("#rows .row").count() == 1)
        page.click('[data-filter="removed"]')
        page.wait_for_timeout(150)
        check("필터 — 삭제", page.locator("#rows .row").count() == 1)
        page.click('[data-filter="same"]')
        page.wait_for_timeout(150)
        check("필터 — 동일", page.locator("#rows .row").count() == 2)
        page.click('[data-filter="all"]')
        page.wait_for_timeout(150)

        # 6 검색
        page.fill("#row-search", "가명")
        page.wait_for_timeout(150)
        check("검색 — 가명", page.locator("#rows .row").count() == 1)
        page.fill("#row-search", "없는문구xyz")
        page.wait_for_timeout(150)
        check("검색 — 결과 없음 안내", page.locator("#rows .empty-note").count() == 1)
        page.fill("#row-search", "")

        # 7 동일 조문 펼치기
        page.uncheck("#hide-same")
        page.wait_for_timeout(150)
        check("동일 조문 펼치기 — 16행", page.locator("#rows .row").count() == 16, str(page.locator("#rows .row").count()))
        page.check("#hide-same")

        # 8 기재사항 점검
        checks = page.locator("#check-grid .chk").count()
        check("점검 — 15항목", checks == 15, str(checks))
        check("점검 — 영상기기 삭제 표시", page.locator("#check-grid .chk.dropped").count() == 1)
        check("점검 — 경고 1건", page.locator("#warn-list li").count() >= 1)

        # 9 내보내기 — CSV / HTML / JSON
        with page.expect_download() as dl:
            page.click("#exp-csv")
        csv_path = pathlib.Path(dl.value.path())
        text = csv_path.read_text(encoding="utf-8-sig")
        check("내보내기 — CSV", "가명정보의 처리,신설" in text and text.startswith("장,조,제목"), f"{len(text)}자")

        with page.expect_download() as dl2:
            page.click("#exp-html")
        html_text = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8")
        check("내보내기 — HTML", html_text.startswith("<!DOCTYPE html>") and "<ins>" in html_text)

        with page.expect_download() as dl3:
            page.click("#exp-json")
        import json

        payload = json.loads(pathlib.Path(dl3.value.path()).read_text(encoding="utf-8"))
        check("내보내기 — JSON", payload["summary"]["added"] == 1 and len(payload["rows"]) == 16)

        with page.expect_download() as dl4:
            page.click("#exp-md")
        md = pathlib.Path(dl4.value.path()).read_text(encoding="utf-8")
        check("내보내기 — Markdown", "# 개인정보 처리방침 신·구 대조표" in md and "신설" in md)

        if shots:
            page.screenshot(path=str(shots / "e2e-report-1440.png"))
            page.click("text=점검")
            page.wait_for_timeout(200)

        # 10 모바일 조작
        mobile = browser.new_page(viewport={"width": 390, "height": 844})
        mobile.goto(url, wait_until="load")
        mobile.click("#load-sample")
        mobile.wait_for_function("document.querySelector('#old-text').value.length > 1000", timeout=5000)
        mobile.click("#run-compare")
        mobile.wait_for_selector("#rows .row", timeout=10000)
        mobile.wait_for_timeout(300)
        check("모바일 — 넘침 0", mobile.evaluate("document.documentElement.scrollWidth") <= 390)
        check("모바일 — 행 렌더", mobile.locator("#rows .row").count() == 14)
        if shots:
            mobile.evaluate("document.querySelector('#report').scrollIntoView({block:'start'})")
            mobile.wait_for_timeout(300)
            mobile.screenshot(path=str(shots / "e2e-report-390.png"))

        # 11 초기화
        page.click("#reset-all")
        page.wait_for_timeout(200)
        check("초기화 — 입력 비움", page.eval_on_selector("#old-text", "e => e.value") == "")
        check("초기화 — 결과 숨김", page.is_hidden("#report"))

        # 12 파일 업로드
        page.set_input_files("#old-file", str(ROOT / "data" / "sample-old.txt"))
        page.wait_for_function("document.querySelector('#old-text').value.length > 1000", timeout=5000)
        check("파일 업로드 — 개정 전", "제1조" in page.eval_on_selector("#old-text", "e => e.value"))

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:2]))

        browser.close()

    httpd.shutdown()

    passed = sum(1 for _, ok, _ in results if ok)
    total = len(results)
    print(f"\n  {passed}/{total} 통과")
    failed = [name for name, ok, _ in results if not ok]
    if failed:
        print("  실패:", ", ".join(failed))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
