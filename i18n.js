/*!
 * KO/EN bilingual switch — dictionary overlay, zero network requests.
 *
 *   <script src="i18n.js" data-theme="light" data-slot=".topbar__inner" defer></script>
 *
 * Reads ?lang=en · writes <html lang="en" data-lang="en"> so hub-nav.js follows.
 * The KO/EN control sits in the page header (data-slot) and falls back to a fixed pill.
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"(삭제된 조문 — 개정 후 문서에 없음)": "(removed article — not in the revised document)",
"(해당 조문 없음)": "(no such article)",
"(현행과 같음)": "(same as current)",
"0 전송 문서가 브라우저를 떠나지 않음": "0 bytes sent — the document never leaves the browser",
"01 — 입력": "01 — Input",
"02 — 대조표": "02 — Redline",
"03 — 점검": "03 — Checks",
"04 — 내보내기": "04 — Export",
"05 — 점검 기준": "05 — How it matches",
"15항 법정 필수 기재사항 점검": "15 statutory disclosures checked",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Redline 개인정보 처리방침 신·구 대조표 생성기. 조문 정렬·문장 대조·법정 기재사항 점검을 브라우저 안에서 수행합니다. 자동 대조 결과는 최종 문구 검토를 대신하지 않습니다.": "Redline builds a before-and-after table of privacy policies, aligning articles, comparing sentences and checking the statutory disclosures inside the browser. An automatic comparison does not replace the final review of the wording.",
"Redline 홈": "Redline home",
"STEP 1": "STEP 1",
"STEP 2": "STEP 2",
"STEP 3": "STEP 3",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data processed (no server)",
"· 외부 CDN 0 · 정적 페이지": "· 0 external CDNs · static page",
"② 수탁자: (주)누리스 / 위탁 업무: 교육 접수 홈페이지 운영": "② Processor: Nuris Co. / outsourced work: running the training application site",
"③ 수탁자: (주)데이터온 / 위탁 업무: 교육 만족도 조사 및 통계 분석": "③ Processor: Dataon Co. / outsourced work: training satisfaction surveys and statistical analysis",
"「개인정보 보호법」 시행령이 요구하는 기재사항을 개정 후 문서에서 확인합니다. 자동 판정이 확정할 수 없는 항목은 「확인 필요」로 남기고, 사라진 항목은 따로 표시합니다.": "It looks for the disclosures the Enforcement Decree of the Personal Information Protection Act requires in the revised document. Items an automatic check cannot settle are left as “needs review”, and items that disappeared are marked separately.",
"가명정보 처리 (해당 시)": "Pseudonymised data (where applicable)",
"개인정보 보호책임자": "Privacy officer",
"개인정보 처리방침 신·구 대조": "Privacy policy redline",
"개인정보 처리방침 신·구 대조표": "Privacy policy before-and-after table",
"개인정보 처리의 위탁": "Outsourcing of processing",
"개인정보의 국외 이전 (해당 시)": "Transfers abroad (where applicable)",
"개인정보의 안전성 확보조치": "Safeguards for personal data",
"개인정보의 제3자 제공": "Provision to third parties",
"개인정보의 처리 목적": "Purpose of processing",
"개인정보의 파기 절차·방법·기간": "Destruction procedure, method and period",
"개정 문장 대조에서 이어가기": "carry on from the redline",
"개정 전": "Before",
"개정 전 문서가 비어 있습니다.": "The current document is empty.",
"개정 전 처리방침 본문": "Text of the current policy",
"개정 전·후 개인정보 처리방침을 붙여넣으면 조문을 맞추고, 조문 안에서는 문장을 맞춰 바뀐 곳만 표시합니다. 법정 필수 기재사항 점검과 인쇄용 대조표까지 한 번에.": "Paste the privacy policy before and after the revision and Redline pairs the articles, then pairs the sentences inside each article and shows only what changed. The statutory disclosure checks and a printable redline come with it.",
"개정 전과 개정 후를 나란히": "Before and after, side by side",
"개정 후": "After",
"개정 후 문서가 비어 있습니다.": "The revised document is empty.",
"개정 후 처리방침 본문": "Text of the revised policy",
"결재에 붙일 형태로": "In the form you attach to sign-off",
"고충처리 및 권익침해 구제방법": "Complaints and remedies for rights infringements",
"기재사항 점검": "Disclosure checks",
"기준": "Method",
"내 문서 넣기": "Use my document",
"다른 시스템으로 이관.json": "move to another system.json",
"대조": "Compare",
"대조 입력으로 바로 가기": "Skip to the comparison input",
"대조표": "Redline",
"대조표 HTML": "Redline HTML",
"대조표 만들기": "Build the redline",
"동일": "Same",
"두 문서 모두 비어 있습니다.": "Both documents are empty.",
"두 문서를 붙여넣거나 파일을 선택하세요. 모든 처리는 이 브라우저 안에서 끝납니다.": "Paste both documents or choose the files. All of it runs inside this browser.",
"두 판을 겹쳐, 바뀐 문장만 남깁니다": "Two drafts overlaid,<br><em>only the changed sentences kept</em>",
"만든 사람": "Made by",
"머리말": "Preamble",
"먼저 대조표를 만들어 주세요.": "Build the redline first.",
"문서가 브라우저를 떠나지 않음": "the document never leaves the browser",
"문서는 서버로 전송되지 않습니다 — 전부 이 브라우저에서 계산됩니다.": "Documents are never sent to a server — everything is computed in this browser.",
"문장 · 어절 대조": "Sentence and word comparison",
"문장 기준 — 변경": "by sentence — changed",
"바뀐 곳만 남긴 결과": "Only what changed",
"바뀐 문장 없음": "no sentence changed",
"바뀐 부분": "Changed parts",
"바뀐 조문 비율": "share of articles changed",
"버전": "version",
"버전 v1.0.0 · 외부 CDN 0 · 정적 페이지": "version v1.0.0 · 0 external CDNs · static page",
"번호·순서 변경": "number or order changed",
"변경": "Changed",
"변경 2문장": "2 sentences changed",
"변경 없는 조문은 접어 두기": "Collapse articles with no change",
"보고용 Markdown": "Reporting Markdown",
"복사 권한이 없어 MD 내보내기를 사용해 주세요.": "Clipboard permission was refused — please use the MD export.",
"붉은 밑줄은 신설·변경, 푸른 취소선은 삭제입니다. 같은 문장은 회색으로 접어 두어 맥락을 잃지 않습니다.": "A red underline is new or changed text, a blue strike-through is deleted text. Unchanged sentences are folded in grey so the context is not lost.",
"비어 있음": "empty",
"비우기": "Clear",
"빠뜨린 기재사항은 없는지": "Nothing left out?",
"사용 안내": "How to use",
"삭제": "Removed",
"삭제 0문장": "0 sentences removed",
"샘플로 체험하기": "Try the sample",
"소스": "Source",
"수탁자를 연 1회 이상 점검하며, 변경 시 홈페이지에 공개합니다.": "The processor is inspected at least once a year, and any change is published on the website.",
"수탁자를 정기적으로 점검합니다.": "The processor is inspected regularly.",
"신·구 대조표": "Redline table",
"신설": "Added",
"신설 1문장": "1 sentence added",
"어떻게 맞추는가": "How two versions are paired",
"엑셀에서 이어 작업.csv · UTF-8 BOM": "continue in Excel.csv · UTF-8 BOM",
"영상정보처리기기 운영·관리 (해당 시)": "CCTV operation and management (where applicable)",
"요약 + 조문별 변경.md": "summary + changes by article.md",
"요약 복사": "Copy summary",
"요약과 조문별 변경을 마크다운으로 복사했습니다.": "Copied the summary and per-article changes as Markdown.",
"원문 대조 JSON": "Raw comparison JSON",
"인쇄 / PDF로 저장": "Print / save as PDF",
"인쇄·PDF용 한 파일.html": "one file for print or PDF.html",
"인쇄용 대조표 HTML은 스스로 열리는 한 파일입니다. CSV는 조문별 목록, MD는 보고 문장, JSON은 원문 대조 결과 전체를 담습니다.": "The printable redline HTML is one self-contained file. CSV holds the article list, MD the reporting sentences, and JSON the whole comparison.",
"자동 수집 장치(쿠키) 설치·운영 및 거부": "Automatic collection devices (cookies) and how to refuse them",
"전체": "All",
"점검": "Checks",
"점검 기준": "Method",
"정보주체의 권리·의무 및 행사 방법": "Data-subject rights and how to exercise them",
"제6조 · 위탁": "Art. 6 · Outsourcing",
"제6조 개인정보 처리의 위탁": "Article 6 — Outsourcing of personal data processing",
"제N조 번호가 같고 제목이 같은 계열이면 같은 조로 잇습니다. 번호가 밀렸거나 조가 새로 끼어든 경우에는 제목 유사도로 짝을 찾고, 「번호·순서 변경」으로 표시합니다.": "When the “Article N” number matches and the titles belong to the same family, the articles are joined. If numbers shifted or an article was inserted, it pairs by title similarity and marks it “number or order changed”.",
"조 → 문장 2단계 대조": "two passes: article → sentence",
"조건에 맞는 조문이 없습니다. 필터나 검색어를 바꿔 보세요.": "No article matches. Try a different filter or search term.",
"조문 검색": "Search articles",
"조문 목록 CSV": "Article list CSV",
"조문 번호가 그대로인 개정은 쉽습니다. 어려운 쪽은 조를 재배열하거나 번호를 다시 매긴 개정입니다. 그래서 번호와 제목을 함께 봅니다.": "A revision that keeps the article numbers is easy. The hard case is a revision that reorders articles or renumbers them, so Redline looks at number and title together.",
"조문 안에서 문장을 순서대로 맞춘 뒤, 짝지어진 문장만 어절 단위로 다시 비교합니다. 「수집합니다」→「처리합니다」처럼 한 어절이 바뀐 경우 그 어절만 강조합니다.": "Inside an article the sentences are aligned in order, then only the paired sentences are compared word by word. When a single word changes — “collects” to “processes” — only that word is highlighted.",
"조문 정렬": "Article alignment",
"주요 섹션": "Main sections",
"처리 목적·항목·보유 기간·제3자 제공·위탁·파기·권리·보호책임자·안전조치·쿠키·고충·변경 고지 등 15항목을 개정 후 문서에서 확인하고, 개정 전에만 있던 항목을 따로 짚습니다.": "It checks 15 items in the revised document — purpose, items collected, retention, third-party provision, outsourcing, destruction, data-subject rights, the privacy officer, safeguards, cookies, complaints and change notices — and flags separately anything that existed only before.",
"처리 및 보유 기간": "Processing and retention period",
"처리방침에는 담당자 이름과 연락처가 들어 있습니다. 이 도구는 파일을 올리지 않고, 붙여넣은 글자를 네트워크로 보내지 않으며, 결과도 사용자가 내보내기 전까지 이 탭에만 남습니다.": "A privacy policy carries the name and contact details of the person responsible. This tool uploads nothing, never sends the pasted text over a network, and keeps the result only in this tab until you export it.",
"처리방침의 변경 및 고지": "Changes to the policy and notice of them",
"처리하는 개인정보의 항목": "Items of personal data processed",
"파일 선택": "Choose file",
"홈페이지에서 긁어온 HTML, 배포용 한글·워드 문서의 본문, 손으로 정리한 텍스트 모두 그대로 붙여넣으면 됩니다. 제N조 형식이 있으면 조문으로 나누고, 없으면 문단 단위로 대조합니다.": "Paste it as it comes: HTML copied from the website, the body of a distributed HWP or Word file, or text typed by hand. If the “Article N” form is present it splits by article; otherwise it compares paragraph by paragraph.",
"확인 필요 — 해당하지 않으면 사유를 적습니다": "Needs review — if it does not apply, state the reason",
"📄 PDF 일괄 분석 ↗": "📄 PDF batch analysis ↗",
"🔗 이어서": "🔗 Continue",
"🛡️ aic 무결성 검사 ↗": "🛡️ Integrity check with aic ↗",
"인쇄·PDF용 한 파일": "one file for print / PDF",
"엑셀에서 이어 작업": "carry on in Excel",
"요약 + 조문별 변경": "summary + changes by article",
"다른 시스템으로 이관": "hand over to another system",
"개정 전 개인정보 처리방침 전문을 붙여넣으세요. 제1조 목적 이 방침은 …": "Paste the full current policy here. Article 1 — Purpose. This policy …",
"개정 후 개인정보 처리방침 전문을 붙여넣으세요. 제1조 목적 이 방침은 …": "Paste the full revised policy here. Article 1 — Purpose. This policy …",
"조문·문구 검색": "search articles and wording",
"대조 결과 예시": "Example redline",
"조문 필터": "Article filters",
"바닥글 링크": "Footer links",
"전체 조문": "Articles",
"글자 수": "characters",
"새로 생긴 조문": "articles added",
"사라진 조문": "articles removed",
"· 신설": "· added",
"· 삭제": "· removed",
"전·후 모두 기재": "in both",
"개정 후 신설": "new in the revision",
"조건부 항목 — 해당 시 기재": "conditional — where applicable",
"개정 전에만 있었음": "only in the current policy"
};
  var RULES = [["제(\\d+)조의(\\d+)", "g", "Art. $1($2)"], ["제(\\d+)조", "g", "Art. $1"], ["제(\\d+)장", "g", "Chapter $1"], ["제(\\d+)절", "g", "Section $1"], ["변경 (\\d+)", "g", "changed $1"], ["신설 (\\d+)", "g", "added $1"], ["삭제 (\\d+)", "g", "removed $1"], ["동일 (\\d+)", "g", "same $1"], ["문장 (\\d+)건", "g", "$1 sentences"], ["^([\\d,]+)자$", "g", "$1 chars"], ["^조문 (\\d+)개를 대조했습니다\\. 바뀐 조문 (\\d+)개\\.$", "g", "Compared $1 articles. $2 changed."], ["^(\\d+) sentences 대조$", "g", "$1 sentences compared"],
  ["개인정보의 처리 목적", "g", "Purpose of processing"], ["처리하는 개인정보의 항목", "g", "Items of personal data processed"], ["처리 및 보유 기간", "g", "Processing and retention period"], ["개인정보의 제3자 제공", "g", "Provision to third parties"], ["개인정보 처리의 위탁", "g", "Outsourcing of processing"], ["개인정보의 파기 절차·방법·기간", "g", "Destruction procedure, method and period"], ["정보주체의 권리·의무 및 행사 방법", "g", "Data-subject rights and how to exercise them"], ["개인정보 보호책임자", "g", "Privacy officer"], ["개인정보의 안전성 확보조치", "g", "Safeguards for personal data"], ["자동 수집 장치\\(쿠키\\) 설치·운영 및 거부", "g", "Automatic collection devices (cookies) and how to refuse them"], ["고충처리 및 권익침해 구제방법", "g", "Complaints and remedies for rights infringements"], ["처리방침의 변경 및 고지", "g", "Changes to the policy and notice of them"], ["가명정보 처리 \\(해당 시\\)", "g", "Pseudonymised data (where applicable)"], ["개인정보의 국외 이전 \\(해당 시\\)", "g", "Transfers abroad (where applicable)"], ["영상정보처리기기 운영·관리 \\(해당 시\\)", "g", "CCTV operation and management (where applicable)"],["^\\(현행과 같음 · (\\d+)문장\\)$", "g", "(same as current · $1 sentences)"], ["^법정 기재사항 (\\d+)개가 개정 후 문서에서 확인되지 않습니다: (.+)$", "g", "$1 statutory disclosures are not found in the revised document: $2"], ["^개정 전에는 있던 기재사항 (\\d+)개가 사라졌습니다: (.+)$", "g", "$1 disclosure(s) in the current policy have disappeared: $2"]];
  var TITLE_EN = "Redline — privacy policy before-and-after comparison";
  var META_EN = {"description": "Paste the current and revised privacy policies and Redline pairs the articles, compares them sentence by sentence and builds a redline table. Checks the 15 statutory disclosures and exports HTML, CSV and MD. Everything runs in the browser.", "og:title": "Redline — two drafts overlaid, only the changed sentences kept", "og:description": "Article alignment · sentence comparison · statutory disclosure checks · a printable redline. Documents are never sent to a server.", "twitter:title": "Redline — privacy policy comparison", "twitter:description": "Paste the current and revised policies and Redline pairs articles and sentences into a redline table, including the 15 statutory disclosure checks."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var theme = ds.theme || 'light';
  var slotSel = ds.slot || '';

  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  /* ── 접속 환경 자동 언어 (2026-12-08) ──────────────────────────────────────
     우선순위: ① ?lang=ko|en  ② KO|EN 을 직접 눌러 저장한 localStorage  ③ 자동 판별.
     시간대가 Asia/Seoul 이거나 브라우저 언어가 ko* 이면 한국어, 그 외(해외 시간대 +
     비한국어 브라우저)면 영어. 외부 네트워크 요청 없음 — Intl·localStorage 만 쓴다. */
  var LKEY = 'ls-lang:' + (location.pathname.split('/')[1] || 'root');
  var qLang = '', savedLang = '';
  try { qLang = String((params && params.get('lang')) || '').toLowerCase(); } catch (e) { qLang = ''; }
  try { savedLang = String(localStorage.getItem(LKEY) || '').toLowerCase(); } catch (e) { savedLang = ''; }

  function autoLang() {
    try {
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nl = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nl.indexOf('ko') === 0) return 'ko';
    } catch (e) { /* noop */ }
    return 'en';
  }

  var LANG = (qLang === 'ko' || qLang === 'en') ? qLang
           : (savedLang === 'ko' || savedLang === 'en') ? savedLang
           : autoLang();
  var isEN = LANG === 'en';

  /* 자동으로 정한 언어도 주소에 반영한다 — 일부 앱 스크립트가 ?lang= 을 직접 읽어
     데이터 라벨·영문 스냅샷을 고르기 때문(예: regional-balance-finder·semi-dashboard).
     방문 기록을 늘리지 않도록 replaceState 로만 바꾼다. */
  if (!qLang) {
    try {
      var u0 = new URL(location.href);
      u0.searchParams.set('lang', LANG);
      history.replaceState(null, '', u0.pathname + (u0.search || '') + u0.hash);
    } catch (e) { /* noop */ }
  }

  /* KO|EN 을 직접 누르면 그 선택을 저장한다 — 해외에서도 한국어로 고정되고 다음 방문에도 유지된다 */
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('.ls a[lang], #lang-switch a[lang]') : null;
    if (!a) return;
    var v = String(a.getAttribute('hreflang') || a.getAttribute('lang') || '').toLowerCase();
    if (v !== 'ko' && v !== 'en') return;
    try { localStorage.setItem(LKEY, v); } catch (e) { /* noop */ }
  }, true);

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Interactive or media descendants are never replaced unless the EN edition carries
     its own <a> markup, so links, buttons, images and players keep working. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  function applyAll() {
    applyBlocks(document.body);
    applyTextNodes(document.body);
    applyAttrs(document.body);
    setMeta();
    document.documentElement.lang = 'en';
    document.documentElement.setAttribute('data-lang', 'en');
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.30);--ls-hover:rgba(255,255,255,.12);--ls-on:rgba(255,255,255,.18)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 좁은 화면: 헤더 흐름에서 빠져 왼쪽 아래에 떠 있는다 (사이트 내비가 세로로 접히지 않게).
       backdrop-filter 가 걸린 헤더 안에서는 position:fixed 의 기준이 헤더가 되므로 body 로 옮겨 단다. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:12px;z-index:2147483000;--ls-ink:#f8fafc;' +
    '--ls-line:rgba(255,255,255,.30);--ls-hover:rgba(255,255,255,.14);--ls-on:rgba(255,255,255,.20);' +
    'background:rgba(18,22,30,.86);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed{position:fixed;left:12px;bottom:12px;z-index:2147483000;background:rgba(18,22,30,.82);' +
    'color:#f8fafc;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.9);color:#0f172a}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(lang) {
    var u;
    try { u = new URL(location.href); } catch (e) { return lang === 'en' ? '?lang=en' : '?'; }
    /* KO 도 ?lang=ko 로 남긴다 — 해외 접속자가 링크를 복사·북마크해도 한국어로 고정된다 */
    u.searchParams.set('lang', lang === 'en' ? 'en' : 'ko');
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' hreflang="' + (isEN ? 'ko' : 'en') + '" aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    function place() {
      if (!host) { box.id = 'ls-fixed'; box.setAttribute('data-placed', 'float'); document.body.appendChild(box); return; }
      var float = narrow();
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
