# Redline — 개인정보 처리방침 신·구 대조표

개정 전·후 **개인정보 처리방침**을 붙여넣으면 조문을 맞추고, 조문 안에서는 문장을 맞춰 **바뀐 문장만** 표시한 신·구 대조표를 만듭니다.
법정 필수 기재사항 15항목 점검과 인쇄·엑셀·마크다운 내보내기까지 한 화면에서 끝납니다.

- 라이브: <https://changgi.github.io/privacy-policy-redline/>
- 데모(샘플 자동 대조): <https://changgi.github.io/privacy-policy-redline/?demo=1>
- 외부 CDN 0 · 서버 0 · 정적 페이지 (문서는 브라우저를 떠나지 않습니다)

---

## 왜 만들었나

기관·기업은 처리방침을 개정할 때마다 결재용 **신·구 대조표**를 만듭니다. 지금까지는 두 문서를 나란히 놓고 손으로 표를 채우거나, 워드의 변경 내용 추적을 켜고 다시 정리했습니다. 그러면① 조 번호가 밀린 개정에서 짝이 어긋나고 ② 같은 문장이 조금만 바뀌어도 통째로 「변경」이 되고 ③ 빠뜨린 기재사항은 아무도 알려주지 않습니다.

이 도구는 그 세 가지를 순서대로 해결합니다.

| 단계 | 하는 일 | 근거 |
| --- | --- | --- |
| 1. 조문 정렬 | 번호가 같고 제목이 같은 계열이면 같은 조. 번호만 같고 제목이 전혀 다르면 잇지 않고, 번호가 밀린 조는 제목 유사도(Dice)로 잇는다 | 조문 재배열 개정에서 번호만 믿으면 제10조(영상기기)가 제10조(가명정보)와 짝지어지는 오류가 난다 |
| 2. 문장 정렬 | 조문 안에서 문장을 순서 보존 정렬(Needleman–Wunsch)로 맞춘다. 완전 일치 3점, 유사 문장 최대 2.2점, 짝 없는 문장 −1.2점 | 문장이 통째로 「신설+삭제」로 흩어지지 않고 「변경」으로 남는다 |
| 3. 어절 대조 | 짝지어진 문장만 어절 LCS로 비교하고, 바뀐 어절은 앞·뒤 공통 글자를 걷어내 좁게 강조 | 「수집합니다」→「처리합니다」가 통째로 칠해지지 않는다 |
| 4. 기재사항 점검 | 처리 목적·항목·보유 기간·제3자 제공·위탁·파기·권리·보호책임자·안전조치·쿠키·고충·변경 고지 등 15항목을 개정 후 문서에서 확인 | 시행령이 요구하는 기재사항이 개정 과정에서 사라지는 사고를 막는다 |

## 쓰는 법

1. 두 문서를 붙여넣거나 파일(.txt·.md·.html)을 고릅니다. 홈페이지 HTML을 그대로 넣어도 태그를 걷어내고 조문을 읽습니다.
2. **대조표 만들기** (또는 `Ctrl/⌘ + Enter`).
3. 결과에서 상태별로 걸러 보거나 문구로 검색합니다. 같은 조문은 기본으로 접혀 있습니다.
4. **03 점검**에서 빠졌거나 사라진 기재사항을 확인합니다.
5. **04 내보내기**에서 결재에 붙일 형태를 고릅니다.

| 내보내기 | 내용 |
| --- | --- |
| 대조표 HTML | 스스로 열리는 한 파일, 인쇄·PDF용(A4 가로 2단) |
| 조문 목록 CSV | 장·조·제목·상태·변경/신설/삭제 문장 수·변경 전·후 문장 (UTF-8 BOM, 엑셀 바로 열림) |
| 보고용 Markdown | 요약 + 조문별 변경 + 기재사항 점검 + 확인 필요 |
| 원문 대조 JSON | 요약·점검·경고·조문별 변경 문장 전체 |

## 검증 (2026-12-08 실측)

| 항목 | 결과 |
| --- | --- |
| 단위 테스트 (vitest) | **31 passed** |
| 화면 실조작 (Playwright) | **27/27** — 샘플·대조·필터·검색·펼치기·점검·내보내기 4종·모바일·초기화·파일 업로드 |
| 디자인 17선 감사 | **100.0 A+** (초기 화면 · `?demo=1` 결과 화면 모두, P0 게이트 4/4) |
| 가로 넘침 | 1920px **0** · 390px **0** |
| 콘솔 오류 | **0** |
| 터치 타겟 | 44px 충족률 **100%** |
| 명도 대비 | WCAG AA **100%** |
| 외부 의존 | CDN **0** (허브 내비 1줄 제외) |

샘플 두 판(한빛시 기록원 v1.0 → v2.0)의 대조 결과: 조문 16개 중 변경 12 · 신설 1(가명정보) · 삭제 1(영상정보처리기기) · 동일 2, 문장 기준 변경 15·신설 13·삭제 1.

## 구조

```
index.html                 화면 (h1 1개, 섹션 5개, 푸터)
assets/redline.js          대조 엔진 — 파싱·정렬·문장/어절 대조·점검·내보내기 (의존 0)
assets/app.js              화면 조립 (엔진만 호출)
assets/app.css             디자인 토큰 · 반응형 · reduced-motion · 인쇄
data/sample-{old,new}.txt  합성 샘플 (가상 기관 「한빛시 기록원」)
tests/redline.test.js      vitest 31건
scripts/e2e_check.py       Playwright 실조작 27항목
scripts/live_check.py      배포본 실조작 점검
scripts/make_og.py         og.png·아이콘 (Pillow, 결정적 생성)
harness/check.py           H1~H7 출시 점검
skill/SKILL.md             다른 작업에서 엔진을 다시 쓰는 방법
```

## 엔진만 쓰기

```js
import { comparePolicies, toMarkdown, toStandaloneHTML } from './assets/redline.js';

const report = comparePolicies(oldText, newText);
report.summary;   // { changed, added, removed, same, sentences, deltaChars, ... }
report.rows;      // 조문별 { status, moved, diff: { oldView, newView, counts }, snippets }
report.checks;    // 15항목 { id, label, status: kept|added|dropped|missing|optional }
report.warnings;  // 확인 필요 항목
```

Node 18+ 에서 그대로 돌아갑니다(브라우저 API 없음). CLI 예:

```bash
node -e "
import('./assets/redline.js').then(async (m) => {
  const fs = await import('node:fs');
  const r = m.comparePolicies(fs.readFileSync('data/sample-old.txt','utf8'), fs.readFileSync('data/sample-new.txt','utf8'));
  console.log(r.summary);
});"
```

## 한계 (사실대로)

- 조문 번호(`제N조`)가 없는 문서는 문단 단위로 대조합니다. 조문 구조가 없으면 「조문별」이라는 말이 의미를 잃습니다.
- 제목 유사도 임계값(0.62)은 한국어 처리방침 제목 관례에 맞춘 값입니다. 제목이 「목적」·「총칙」처럼 짧고 흔하면 번호 우선 규칙이 먼저 적용됩니다.
- 자동 점검은 **기재 여부**를 봅니다. 그 내용이 법령상 충분한지는 판단하지 않습니다. 최종 문구는 담당자 검토가 필요합니다.
- 표 안의 표(중첩 표)는 평문으로 펴서 대조합니다. 셀 단위 대응이 필요하면 원문 HTML을 표 구조로 파싱하는 별도 작업이 필요합니다.
- 처리방침 전문에 담당자 이름·연락처가 들어 있는 것은 정상입니다. 이 도구는 그것을 서버로 보내지 않지만, 내보낸 파일에는 그대로 들어가므로 배포 범위를 확인하세요.

## 라이선스

MIT © 2026 송창기

<!-- handoff:start -->
## 이어서 분석 — 제품군 연계 (`hub-nav` · `?q=` · `?inspect=`)

이 사이트는 `hub/hub-nav.js`(제품군 **G4**)를 쓰고, 아래 형제 도구로 맥락을 넘긴다.
처리방침 신·구 대조 → 무결성 검사 · PDF 일괄 분석.

| 도구 | 주소 | 넘기는 값 |
|---|---|---|
| aic | https://aic.archives.ai.kr/ | `-` |
| pdf-batch-analyzer | https://pdf-batch-analyzer.archives.ai.kr/ | `-` |

받는 쪽 규칙은 같다 — `?q=<문구>`는 120자로 자르고 제어문자를 지운 뒤 화면에는 `textContent`로만 넣는다.
검색·필터가 있는 도구는 그 문구로 바로 좁히고, 없으면 「이어받은 질의」로만 남긴다.
`?inspect=<값>`은 그 도구의 특정 구역·샘플·실험실을 바로 연다.
<!-- handoff:end -->
