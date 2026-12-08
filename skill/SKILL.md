# SKILL — 개인정보 처리방침 신·구 대조

두 판의 처리방침(또는 조문 구조가 있는 규정·약관)을 조문 → 문장 → 어절 순서로 대조해
신·구 대조표와 기재사항 점검을 만든다. 브라우저 화면 없이 엔진만 쓸 수 있다.

## 언제 쓰나

- 처리방침·이용약관 개정 결재용 신·구 대조표가 필요할 때
- 개정 과정에서 법정 기재사항이 빠졌는지 확인할 때
- 여러 기관의 방침을 같은 척도로 비교할 때(엔진은 조문 키·상태·문장 수를 구조로 돌려준다)

## 엔진 호출

```js
import { comparePolicies, toStandaloneHTML, toCSV, toMarkdown } from './assets/redline.js';

const report = comparePolicies(oldText, newText);
if (!report.ok) throw new Error(report.reason);

report.summary;  // changed / added / removed / same / sentences / oldChars / newChars / rate
report.rows;     // [{ no, title, status, moved, matchedBy, diff: { oldView, newView, counts }, snippets }]
report.checks;   // [{ id, label, status }] — kept | added | dropped | missing | optional
report.warnings; // [{ level, text }]
```

## 읽는 법

- `status` — `same`(바뀐 문장 없음) · `changed`(문장 변경) · `added`(신설 조문) · `removed`(삭제 조문)
- `moved` — 조 번호가 바뀌었거나 순서가 뒤집힘. 표에서 「번호·순서 변경」으로 표시된다.
- `matchedBy` — `number`(번호로 짝) 또는 `title`(제목 유사도로 짝). `title`이 많으면 조문 재배열 개정이다.
- `checks[].status` — `missing`은 **필수** 항목이 개정 후 문서에 없다는 뜻, `optional`은 조건부 항목(가명정보·국외이전·CCTV)이 해당하지 않는다는 뜻이다.

## 판단 규칙 (그대로 지킬 것)

1. `missing`이 나와도 바로 「누락」이라고 단정하지 않는다. 해당 기관이 그 항목을 처리하지 않으면 적지 않는 것이 정상일 수 있다. 보고에는 「확인 필요」로 쓴다.
2. 삭제된 조문(`removed`)은 개정 전 순서 자리에 놓인다. 표에서 위아래 조문을 함께 읽어야 맥락이 맞는다.
3. 자동 대조는 문구 후보를 만들 뿐이다. 결재 문서에는 「자동 대조 결과 — 최종 문구 담당자 검토」를 남긴다.
4. 처리방침 원문에는 담당자 이름·연락처가 들어 있다. 외부로 보낼 산출물(README·블로그·발표자료)에는 원문을 붙이지 않는다.

## 마무리 점검

```bash
python3 harness/check.py --with-e2e --with-audit
```

`H2`가 샘플 수치(변경 12·신설 1·삭제 1·동일 2)를 확인하고, `H6`이 디자인 17선 97점 이상을 요구한다.
