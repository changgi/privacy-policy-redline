/*!
 * redline.js v1.0.0 — 개인정보 처리방침 신·구 대조 엔진
 *
 * 브라우저(index.html)와 Node 테스트(vitest)가 같은 파일을 쓴다.
 * 외부 의존 0 — 파싱·정렬·문장 대조·필수항목 점검·내보내기가 모두 여기 있다.
 *
 * 설계 원칙
 *  1) 조문 단위로 먼저 맞춘다. 조 번호가 바뀐 개정은 제목 유사도로 잇는다.
 *  2) 조문 안에서는 문장 단위로 맞추고, 맞은 문장만 어절 단위로 다시 대조한다.
 *  3) 강조는 "바뀐 부분"에만 준다. 같은 문장은 회색으로 남겨 맥락을 잃지 않게 한다.
 *  4) 판정은 사실만 말한다. 자동 점검이 확정할 수 없는 것은 "확인 필요"로 둔다.
 */

const CIRCLE_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';

/* ── 문자 정규화 ─────────────────────────────────────────────────────────── */

const ENTITIES = {
  '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"',
  '&#39;': "'", '&apos;': "'", '&middot;': '·', '&hellip;': '…', '&lsquo;': '‘',
  '&rsquo;': '’', '&ldquo;': '“', '&rdquo;': '”', '&copy;': '©',
};

export function decodeEntities(text) {
  return String(text ?? '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeFromCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeFromCode(parseInt(dec, 10)))
    .replace(/&[a-z]+;/gi, (m) => (ENTITIES[m.toLowerCase()] !== undefined ? ENTITIES[m.toLowerCase()] : m));
}

function safeFromCode(code) {
  try {
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  } catch {
    return '';
  }
}

/** 붙여넣은 HTML을 조문을 읽을 수 있는 평문으로 바꾼다. */
export function htmlToText(html) {
  let s = String(html ?? '');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<(script|style|noscript|template)[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/(p|div|li|tr|td|th|h[1-6]|section|article|table|ul|ol|dl|dt|dd|blockquote)>/gi, '\n');
  s = s.replace(/<\/t[dh]>/gi, ' ');
  s = s.replace(/<[^>]+>/g, '');
  return decodeEntities(s);
}

export function normalizeText(raw) {
  let s = String(raw ?? '');
  if (/<\/?(p|div|br|li|h[1-6]|span|table|tr|td)\b/i.test(s)) s = htmlToText(s);
  s = s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  s = s.replace(/\u00A0/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '');
  s = s.normalize('NFC');
  s = s
    .split('\n')
    .map((line) => line.replace(/[ \t\f\v]+/g, ' ').replace(/^ +| +$/g, ''))
    .join('\n');
  s = s.replace(/\n{3,}/g, '\n\n');
  /* 영문판 문서: 「Article 12 — Privacy officer」를 같은 조문 표기로 옮긴다.
     파서·대조·내보내기가 한 벌로 동작하도록. */
  s = s.replace(/^[ \t]*Article[ \t]+(\d+)(?:[ \t]*[-–—.:][ \t]*|[ \t]+)(.*)$/gim,
                (m, n, rest) => `제${n}조 ${rest}`);
  return s.trim();
}

/* ── 문서 구조 파싱 ──────────────────────────────────────────────────────── */

const CHAPTER_RE = /^제\s*(\d+)\s*장\s*(.*)$/;
const SECTION_RE = /^제\s*(\d+)\s*절\s*(.*)$/;
const ARTICLE_RE = /^제\s*(\d+)\s*조(?:\s*의\s*(\d+))?\s*(.*)$/;

function cleanTitle(rest) {
  let t = String(rest || '').trim();
  if (!t) return '';
  const bracket = t.match(/^[<[(（]\s*([^>\]）)]+?)\s*[>\]）)]/);
  if (bracket) return bracket[1].trim();
  t = t.replace(/^[-–:·]\s*/, '');
  return t.slice(0, 80).trim();
}

/** 조문으로 나눈다. 장·절은 순서를 보존하는 구분자로 남긴다. */
export function parsePolicy(text) {
  const src = normalizeText(text);
  const units = [];
  let current = null;
  let buffer = [];
  let pre = [];

  const flush = () => {
    if (current) {
      if (buffer.length) current.lines.push(...buffer.filter((l) => l.length));
      buffer = [];
    }
  };

  for (const line of src.split('\n')) {
    const chapter = line.match(CHAPTER_RE);
    const section = line.match(SECTION_RE);
    const article = line.match(ARTICLE_RE);
    if (chapter && line.length <= 90) {
      flush();
      current = { type: 'chapter', key: `ch${chapter[1]}`, no: chapter[1], title: cleanTitle(chapter[2]), lines: [] };
      units.push(current);
      continue;
    }
    if (section && line.length <= 90) {
      flush();
      current = { type: 'section', key: `sc${section[1]}`, no: section[1], title: cleanTitle(section[2]), lines: [] };
      units.push(current);
      continue;
    }
    if (article) {
      flush();
      const sub = article[2] || '';
      current = {
        type: 'article',
        key: sub ? `${article[1]}-${sub}` : `${article[1]}`,
        no: article[1],
        sub,
        title: cleanTitle(article[3]),
        lines: [],
      };
      units.push(current);
      continue;
    }
    if (!current) {
      if (line.trim()) pre.push(line);
      continue;
    }
    buffer.push(line.trim());
  }
  flush();

  if (pre.length) units.unshift({ type: 'preamble', key: 'pre', no: '0', title: '머리말', lines: pre });

  // 장·절은 뒤따르는 조문에 소속을 붙인다 (표에서 위치를 알기 위해).
  let chapter = '';
  let section = '';
  for (const u of units) {
    if (u.type === 'chapter') { chapter = u.title || `제${u.no}장`; section = ''; }
    else if (u.type === 'section') { section = u.title || `제${u.no}절`; }
    else { u.chapter = chapter; u.section = section; }
  }

  const articles = units.filter((u) => u.type === 'article' || u.type === 'preamble');
  return { units, articles, text: src, stats: documentStats(src, units) };
}

export function documentStats(text, units) {
  const chars = text.replace(/\s/g, '').length;
  const articles = units.filter((u) => u.type === 'article').length;
  const lines = text ? text.split('\n').length : 0;
  return { chars, articles, lines };
}

/* ── 문장·어절 단위 ──────────────────────────────────────────────────────── */

const SENTENCE_SPLIT = /(?<=[.!?。])\s+(?=[가-힣A-Za-z0-9①-⑳「『“‘(])/;

export function splitSentences(line) {
  const t = String(line || '').trim();
  if (!t) return [];
  if (t.length < 70) return [t];
  return t
    .split(SENTENCE_SPLIT)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function articleSentences(unit) {
  const out = [];
  for (const line of unit.lines || []) for (const s of splitSentences(line)) out.push(s);
  return out;
}

/** 대조용 열쇠 — 공백·문장부호·조문 기호 차이를 무시한다. */
export function matchKey(text) {
  return String(text || '')
    .normalize('NFC')
    .replace(/[\s\u00A0]/g, '')
    .replace(/[「」『』“”‘’"'’(),.·:;·…\-–—<>[\]{}]/g, '')
    .toLowerCase();
}

export function tokenize(text) {
  return String(text || '').match(/\S+\s*|\s+/g) || [];
}

/** LCS 기반 어절 대조. 결과는 [{t:'='|'-'|'+', v}] */
export function diffTokens(oldText, newText) {
  const a = tokenize(oldText);
  const b = tokenize(newText);
  const ka = a.map((t) => matchKey(t));
  const kb = b.map((t) => matchKey(t));
  const n = a.length;
  const m = b.length;

  // 길이가 큰 조문도 안전하게 — 공통 접두·접미를 먼저 걷어낸다.
  let start = 0;
  while (start < n && start < m && ka[start] === kb[start]) start++;
  let endA = n;
  let endB = m;
  while (endA > start && endB > start && ka[endA - 1] === kb[endB - 1]) { endA--; endB--; }

  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const midKa = ka.slice(start, endA);
  const midKb = kb.slice(start, endB);

  let ops = [];
  if (midA.length === 0) {
    ops = midB.map((v) => ({ t: '+', v }));
  } else if (midB.length === 0) {
    ops = midA.map((v) => ({ t: '-', v }));
  } else {
    const rows = midA.length + 1;
    const cols = midB.length + 1;
    const table = new Uint16Array(rows * cols);
    for (let i = midA.length - 1; i >= 0; i--) {
      for (let j = midB.length - 1; j >= 0; j--) {
        table[i * cols + j] = midKa[i] === midKb[j]
          ? table[(i + 1) * cols + (j + 1)] + 1
          : Math.max(table[(i + 1) * cols + j], table[i * cols + (j + 1)]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < midA.length && j < midB.length) {
      if (midKa[i] === midKb[j]) { ops.push({ t: '=', v: midA[i] }); i++; j++; }
      else if (table[(i + 1) * cols + j] >= table[i * cols + (j + 1)]) { ops.push({ t: '-', v: midA[i] }); i++; }
      else { ops.push({ t: '+', v: midB[j] }); j++; }
    }
    while (i < midA.length) ops.push({ t: '-', v: midA[i++] });
    while (j < midB.length) ops.push({ t: '+', v: midB[j++] });
  }

  const head = a.slice(0, start).map((v) => ({ t: '=', v }));
  const tail = a.slice(endA).map((v) => ({ t: '=', v }));
  return [...head, ...pairRun(ops), ...tail];
}

/**
 * 바뀐 어절 묶음에서 겹치는 앞·뒤 글자를 찾아 강조를 좁힌다.
 * 「수집합니다」→「처리합니다」가 통째로 칠해지지 않고 「수집」/「처리」만 칠해진다.
 */
function pairRun(ops) {
  const out = [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i].t === '=') { out.push(ops[i]); i++; continue; }
    let j = i;
    const dels = [];
    const ins = [];
    while (j < ops.length && ops[j].t !== '=') {
      if (ops[j].t === '-') dels.push(ops[j].v);
      else ins.push(ops[j].v);
      j++;
    }
    if (dels.length && ins.length) {
      const pairs = Math.min(dels.length, ins.length);
      for (let k = 0; k < pairs; k++) {
        const a = dels[k];
        const b = ins[k];
        if (a.length <= 40 && b.length <= 40 && matchKey(a).length > 1 && matchKey(b).length > 1) {
          const { prefix, suffix, aMid, bMid } = tighten(a, b);
          if (prefix) out.push({ t: '=', v: prefix });
          if (aMid) out.push({ t: '-', v: aMid });
          if (bMid) out.push({ t: '+', v: bMid });
          if (suffix) out.push({ t: '=', v: suffix });
        } else {
          out.push({ t: '-', v: a });
          out.push({ t: '+', v: b });
        }
      }
      for (let k = pairs; k < dels.length; k++) out.push({ t: '-', v: dels[k] });
      for (let k = pairs; k < ins.length; k++) out.push({ t: '+', v: ins[k] });
    } else {
      for (const v of dels) out.push({ t: '-', v });
      for (const v of ins) out.push({ t: '+', v });
    }
    i = j;
  }
  return out;
}

function tighten(a, b) {
  let p = 0;
  const maxP = Math.min(a.length, b.length) - 1;
  while (p < maxP && a[p] === b[p]) p++;
  let s = 0;
  const maxS = Math.min(a.length - p, b.length - p) - 1;
  while (s < maxS && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return {
    prefix: a.slice(0, p),
    suffix: s ? a.slice(a.length - s) : '',
    aMid: a.slice(p, a.length - s),
    bMid: b.slice(p, b.length - s),
  };
}

export function hasChange(ops) {
  return ops.some((o) => o.t !== '=');
}

/* ── 조문 정렬 ───────────────────────────────────────────────────────────── */

function bigrams(s) {
  const t = matchKey(s);
  const out = [];
  for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
  return out;
}

/** 제목 유사도 (Dice). 조 번호가 밀린 개정에서 같은 조를 잇는 데 쓴다. */
export function titleSimilarity(a, b) {
  const A = bigrams(a);
  const B = bigrams(b);
  if (!A.length || !B.length) return matchKey(a) && matchKey(a) === matchKey(b) ? 1 : 0;
  const count = new Map();
  for (const g of A) count.set(g, (count.get(g) || 0) + 1);
  let hit = 0;
  for (const g of B) {
    const c = count.get(g) || 0;
    if (c > 0) { hit++; count.set(g, c - 1); }
  }
  return (2 * hit) / (A.length + B.length);
}

export function alignArticles(oldArticles, newArticles) {
  const pairs = [];
  const usedOld = new Set();
  const usedNew = new Set();

  // 1차 — 조 번호(+의N)가 같고 제목도 같은 계열이면 같은 조.
  //      번호만 같고 제목이 전혀 다르면(예: 조문 재배열) 2차 제목 대조로 넘긴다.
  const byKey = new Map();
  oldArticles.forEach((a, i) => { if (!byKey.has(a.key)) byKey.set(a.key, i); });
  newArticles.forEach((a, j) => {
    const i = byKey.get(a.key);
    if (i === undefined || usedOld.has(i)) return;
    const sim = titleSimilarity(oldArticles[i].title, a.title);
    const titleOpen = !oldArticles[i].title || !a.title;
    if (!titleOpen && sim < 0.34) return;
    usedOld.add(i); usedNew.add(j);
    pairs.push({ oldIndex: i, newIndex: j, matchedBy: 'number' });
  });

  // 2차 — 남은 조는 제목 유사도 0.62 이상이면 잇는다 (번호 재정렬 대응).
  const restOld = oldArticles.map((a, i) => i).filter((i) => !usedOld.has(i));
  const restNew = newArticles.map((a, j) => j).filter((j) => !usedNew.has(j));
  const candidates = [];
  for (const i of restOld) {
    for (const j of restNew) {
      const sim = titleSimilarity(oldArticles[i].title, newArticles[j].title);
      if (sim >= 0.62) candidates.push({ i, j, sim });
    }
  }
  candidates.sort((x, y) => y.sim - x.sim);
  for (const c of candidates) {
    if (usedOld.has(c.i) || usedNew.has(c.j)) continue;
    usedOld.add(c.i); usedNew.add(c.j);
    pairs.push({ oldIndex: c.i, newIndex: c.j, matchedBy: 'title', similarity: Math.round(c.sim * 100) / 100 });
  }

  pairs.sort((x, y) => x.newIndex - y.newIndex);
  return {
    pairs,
    removed: oldArticles.map((a, i) => i).filter((i) => !usedOld.has(i)),
    added: newArticles.map((a, j) => j).filter((j) => !usedNew.has(j)),
  };
}

/* ── 조문 대조 ───────────────────────────────────────────────────────────── */

/**
 * 문장 정렬 — 같은 순서를 지키면서, 비슷한 문장은 짝지어 어절 대조로 넘긴다.
 * Needleman–Wunsch: 완전 일치 3점, 유사 문장 최대 2.2점, 짝 없는 문장은 -1.2점.
 */
export function alignSegments(oldS, newS) {
  const n = oldS.length;
  const m = newS.length;
  const cols = m + 1;
  const dp = new Float32Array((n + 1) * cols);
  const bt = new Uint8Array((n + 1) * cols); // 0 대각 · 1 위(삭제) · 2 왼쪽(신설)
  const GAP = -1.2;
  for (let i = 1; i <= n; i++) { dp[i * cols] = dp[(i - 1) * cols] + GAP; bt[i * cols] = 1; }
  for (let j = 1; j <= m; j++) { dp[j] = dp[j - 1] + GAP; bt[j] = 2; }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const ka = matchKey(oldS[i - 1]);
      const kb = matchKey(newS[j - 1]);
      let pair;
      if (ka === kb) pair = 3;
      else {
        const sim = titleSimilarity(oldS[i - 1], newS[j - 1]);
        pair = sim >= 0.45 ? 1.0 + 1.2 * sim : -1.5;
      }
      const diag = dp[(i - 1) * cols + (j - 1)] + pair;
      const up = dp[(i - 1) * cols + j] + GAP;
      const left = dp[i * cols + (j - 1)] + GAP;
      let best = diag;
      let dir = 0;
      if (up > best) { best = up; dir = 1; }
      if (left > best) { best = left; dir = 2; }
      dp[i * cols + j] = best;
      bt[i * cols + j] = dir;
    }
  }
  const matched = [];
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const dir = bt[i * cols + j];
    if (dir === 0) { matched.push([i - 1, j - 1]); i--; j--; }
    else if (dir === 1) i--;
    else j--;
  }
  matched.reverse();
  return matched;
}

export function diffArticle(oldUnit, newUnit) {
  const oldS = oldUnit ? articleSentences(oldUnit) : [];
  const newS = newUnit ? articleSentences(newUnit) : [];
  const n = oldS.length;
  const m = newS.length;
  const matched = alignSegments(oldS, newS);

  const oldView = [];
  const newView = [];
  const counts = { same: 0, changed: 0, added: 0, removed: 0 };
  let oi = 0;
  let nj = 0;
  for (const [mi, mj] of [...matched, [n, m]]) {
    while (oi < mi) { oldView.push({ op: '-', tokens: [{ t: '-', v: oldS[oi] }] }); counts.removed++; oi++; }
    while (nj < mj) { newView.push({ op: '+', tokens: [{ t: '+', v: newS[nj] }] }); counts.added++; nj++; }
    if (mi >= n || mj >= m) break;
    const ops = diffTokens(oldS[mi], newS[mj]);
    if (hasChange(ops)) {
      counts.changed++;
      oldView.push({ op: '~', tokens: ops.filter((o) => o.t !== '+') });
      newView.push({ op: '~', tokens: ops.filter((o) => o.t !== '-') });
    } else {
      counts.same++;
      oldView.push({ op: '=', tokens: [{ t: '=', v: oldS[mi] }] });
      newView.push({ op: '=', tokens: [{ t: '=', v: newS[mj] }] });
    }
    oi = mi + 1;
    nj = mj + 1;
  }
  return { oldView, newView, counts };
}

/* ── 전체 대조 ───────────────────────────────────────────────────────────── */

export function comparePolicies(oldText, newText, options = {}) {
  const opts = { includeChapters: true, ...options };
  const oldDoc = parsePolicy(oldText);
  const newDoc = parsePolicy(newText);

  if (!oldDoc.text || !newDoc.text) {
    return {
      ok: false,
      reason: !oldDoc.text && !newDoc.text ? '두 문서 모두 비어 있습니다.' : (!oldDoc.text ? '개정 전 문서가 비어 있습니다.' : '개정 후 문서가 비어 있습니다.'),
      oldDoc, newDoc, rows: [], summary: null, checks: [], warnings: [],
    };
  }

  const { pairs, removed, added } = alignArticles(oldDoc.articles, newDoc.articles);
  const rows = [];

  const makeRow = (oldUnit, newUnit, matchedBy) => {
    const diff = diffArticle(oldUnit, newUnit);
    let status;
    if (oldUnit && newUnit) {
      const changed = diff.counts.changed + diff.counts.added + diff.counts.removed;
      status = changed === 0 && matchKey(oldUnit.title) === matchKey(newUnit.title) ? 'same' : 'changed';
    } else if (oldUnit) status = 'removed';
    else status = 'added';
    const row = {
      key: newUnit ? newUnit.key : oldUnit.key,
      oldKey: oldUnit ? oldUnit.key : null,
      newKey: newUnit ? newUnit.key : null,
      no: (newUnit || oldUnit).no,
      sub: (newUnit || oldUnit).sub || '',
      oldTitle: oldUnit ? oldUnit.title : '',
      newTitle: newUnit ? newUnit.title : '',
      title: newUnit ? newUnit.title : oldUnit.title,
      chapter: (newUnit || oldUnit).chapter || '',
      section: (newUnit || oldUnit).section || '',
      oldChapter: oldUnit ? oldUnit.chapter : '',
      type: (newUnit || oldUnit).type,
      status,
      matchedBy: matchedBy || null,
      moved: false,
      diff,
      changed: diff.counts.changed + diff.counts.added + diff.counts.removed,
      snippets: collectSnippets(diff),
    };
    if (oldUnit && newUnit && oldUnit.no !== newUnit.no) row.moved = true;
    return row;
  };

  const byNew = new Map();
  for (const p of pairs) byNew.set(p.newIndex, makeRow(oldDoc.articles[p.oldIndex], newDoc.articles[p.newIndex], p.matchedBy));
  for (const idx of added) byNew.set(idx, makeRow(null, newDoc.articles[idx], null));
  const ordered = [...byNew.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);

  // 삭제된 조문은 개정 전 순서상 바로 앞 조문 뒤에 놓는다.
  for (const idx of removed) {
    const row = makeRow(oldDoc.articles[idx], null, null);
    let insertAt = 0;
    ordered.forEach((r, k) => {
      if (!r.oldKey) return;
      if (indexOfOld(oldDoc, r.oldKey) < idx) insertAt = k + 1;
    });
    ordered.splice(insertAt, 0, row);
  }
  rows.push(...ordered);

  // 순서 변경 표시 — 짝지어진 조문의 개정 전 순서가 뒤집힌 경우.
  let lastOld = -1;
  for (const r of rows) {
    if (!r.oldKey) continue;
    const oi = indexOfOld(oldDoc, r.oldKey);
    if (oi < lastOld) r.moved = true;
    lastOld = Math.max(lastOld, oi);
  }

  const summary = buildSummary(rows, oldDoc, newDoc);
  const checks = complianceCheck(newDoc.text, oldDoc.text);
  const warnings = buildWarnings(rows, oldDoc, newDoc, checks);
  return { ok: true, oldDoc, newDoc, rows, summary, checks, warnings, options: opts };
}

function indexOfOld(doc, key) {
  return doc.articles.findIndex((a) => a.key === key);
}

function collectSnippets(diff) {
  const added = [];
  const removed = [];
  const changed = [];
  for (const s of diff.newView) {
    if (s.op === '+') added.push(plain(s.tokens));
    else if (s.op === '~') changed.push(plain(s.tokens));
  }
  for (const s of diff.oldView) if (s.op === '-') removed.push(plain(s.tokens));
  return { added, removed, changed };
}

export function plain(tokens) {
  return tokens.map((t) => t.v).join('').replace(/\s+/g, ' ').trim();
}

function buildSummary(rows, oldDoc, newDoc) {
  const count = (s) => rows.filter((r) => r.status === s).length;
  const sentences = { changed: 0, added: 0, removed: 0 };
  let oldChars = 0;
  let newChars = 0;
  for (const r of rows) {
    sentences.changed += r.diff.counts.changed;
    sentences.added += r.diff.counts.added;
    sentences.removed += r.diff.counts.removed;
    oldChars += r.diff.oldView.reduce((acc, s) => acc + plain(s.tokens).length, 0);
    newChars += r.diff.newView.reduce((acc, s) => acc + plain(s.tokens).length, 0);
  }
  const changedRows = rows.filter((r) => r.status !== 'same');
  const chapters = [...new Set(rows.map((r) => r.chapter).filter(Boolean))];
  return {
    same: count('same'),
    changed: count('changed'),
    added: count('added'),
    removed: count('removed'),
    total: rows.length,
    touched: changedRows.length,
    sentences,
    oldChars,
    newChars,
    deltaChars: newChars - oldChars,
    oldArticles: oldDoc.stats.articles,
    newArticles: newDoc.stats.articles,
    chapters,
    rate: rows.length ? Math.round((changedRows.length / rows.length) * 1000) / 10 : 0,
  };
}

/* ── 필수 기재사항 점검 (개인정보 보호법 시행령 제31조 취지) ─────────────── */

export const COMPLIANCE_ITEMS = [
  { id: 'purpose', label: '개인정보의 처리 목적', re: /처리\s*목적|이용\s*목적|수집\s*[·,]?\s*이용\s*목적|purpose of (processing|use)/i, required: true },
  { id: 'items', label: '처리하는 개인정보의 항목', re: /(처리|수집)(하는|한)?\s*(개인)?정보(의)?\s*항목|수집\s*항목|처리\s*항목|items of personal data|personal data (that is )?collected/i, required: true },
  { id: 'period', label: '처리 및 보유 기간', re: /보유\s*기간|보유\s*[·,]?\s*이용\s*기간|처리\s*및\s*보유|retention period|processing and retention/i, required: true },
  { id: 'third', label: '개인정보의 제3자 제공', re: /제\s*3\s*자\s*제공|제삼자\s*제공|third part(y|ies)/i, required: true },
  { id: 'entrust', label: '개인정보 처리의 위탁', re: /위탁|outsourc|processor/i, required: true },
  { id: 'destroy', label: '개인정보의 파기 절차·방법·기간', re: /파기|destruction|destroyed|erasure/i, required: true },
  { id: 'rights', label: '정보주체의 권리·의무 및 행사 방법', re: /정보주체.{0,30}권리|권리.{0,20}행사|열람.{0,20}(정정|삭제)|rights of (a )?data subject|exercise (their|the) rights/i, required: true },
  { id: 'officer', label: '개인정보 보호책임자', re: /보호\s*책임자|privacy officer|data protection officer/i, required: true },
  { id: 'safety', label: '개인정보의 안전성 확보조치', re: /안전성\s*확보\s*조치|안전성\s*확보를\s*위(하|해)|safeguards for personal data|security measures/i, required: true },
  { id: 'cookie', label: '자동 수집 장치(쿠키) 설치·운영 및 거부', re: /자동\s*수집\s*장치|쿠키|cookie/i, required: true },
  { id: 'grievance', label: '고충처리 및 권익침해 구제방법', re: /고충\s*처리|권익\s*침해\s*구제|침해\s*구제|complaints? and remedies|redress/i, required: true },
  { id: 'notice', label: '처리방침의 변경 및 고지', re: /처리\s*방침.{0,12}변경|변경\s*(사항)?\s*공지|개정|changes to this policy/i, required: true },
  { id: 'pseudonym', label: '가명정보 처리 (해당 시)', re: /가명\s*정보|pseudonym/i, required: false },
  { id: 'overseas', label: '개인정보의 국외 이전 (해당 시)', re: /국외\s*(이전|제3자\s*제공|보관)|transfer(red)? abroad|overseas transfer/i, required: false },
  { id: 'cctv', label: '영상정보처리기기 운영·관리 (해당 시)', re: /영상\s*정보\s*처리\s*기기|CCTV/i, required: false },
];

export function complianceCheck(newText, oldText = '') {
  const nText = normalizeText(newText);
  const oText = normalizeText(oldText);
  return COMPLIANCE_ITEMS.map((item) => {
    const inNew = item.re.test(nText);
    const inOld = item.re.test(oText);
    let status;
    if (inNew && inOld) status = 'kept';
    else if (inNew) status = 'added';
    else if (inOld) status = 'dropped';
    else status = item.required ? 'missing' : 'optional';
    return { ...item, inNew, inOld, status };
  });
}

function buildWarnings(rows, oldDoc, newDoc, checks) {
  const out = [];
  const text = newDoc.text;
  if (/보유\s*기간[^\n]{0,80}(영구|무기한|반영구)/.test(text)) {
    out.push({ level: 'high', text: '보유 기간에 「영구·무기한」 표기가 있습니다. 법령상 근거와 목적 달성 시 파기 원칙을 함께 적는지 확인하세요.' });
  }
  if (/국외\s*(이전|제공)/.test(text) && !/(이전|제공)\s*(받는|받는 자|국가|시기|방법)/.test(text)) {
    out.push({ level: 'high', text: '국외 이전 항목이 있으나 이전받는 자·국가·시기·방법이 보이지 않습니다. 시행령 제31조 기재사항을 확인하세요.' });
  }
  if (/보호\s*책임자/.test(text) && !/(전화|☎|연락처|이메일|@)/.test(text)) {
    out.push({ level: 'medium', text: '개인정보 보호책임자의 연락처(전화·이메일)가 확인되지 않습니다.' });
  }
  if (/위탁/.test(text) && !/(수탁|위탁\s*받는)/.test(text)) {
    out.push({ level: 'medium', text: '위탁 항목에 수탁자 표기가 보이지 않습니다. 위탁 업무와 수탁자를 함께 적는 것이 일반적입니다.' });
  }
  const missing = checks.filter((c) => c.status === 'missing');
  if (missing.length) {
    out.push({ level: 'high', text: `법정 기재사항 ${missing.length}개가 개정 후 문서에서 확인되지 않습니다: ${missing.map((m) => m.label).join(', ')}` });
  }
  const dropped = checks.filter((c) => c.status === 'dropped');
  if (dropped.length) {
    out.push({ level: 'high', text: `개정 전에는 있던 기재사항 ${dropped.length}개가 사라졌습니다: ${dropped.map((m) => m.label).join(', ')}` });
  }
  const { oldArticles, newArticles } = { oldArticles: oldDoc.stats.articles, newArticles: newDoc.stats.articles };
  if (newArticles === 0) out.push({ level: 'high', text: '개정 후 문서에서 「제N조」 형식의 조문을 찾지 못했습니다. 조문 번호가 없으면 문서 전체가 한 덩어리로 대조됩니다.' });
  if (oldArticles && Math.abs(newArticles - oldArticles) / oldArticles >= 0.3) {
    out.push({ level: 'medium', text: `조문 수가 ${oldArticles}개 → ${newArticles}개로 30% 이상 변했습니다. 문서 전체 교체인지 확인하세요.` });
  }
  const untouched = rows.filter((r) => r.status === 'same').length;
  if (rows.length && untouched === rows.length) {
    out.push({ level: 'low', text: '바뀐 조문이 없습니다. 두 문서가 같은 판본인지 확인하세요.' });
  }
  return out;
}

/* ── 내보내기 ────────────────────────────────────────────────────────────── */

export function articleLabel(row, side = 'new') {
  if (!row) return '—';
  if (row.type === 'preamble') return '머리말';
  const no = row.no;
  const sub = row.sub ? `의${row.sub}` : '';
  const title = side === 'old' ? row.oldTitle : row.newTitle;
  const exists = side === 'old' ? row.oldKey : row.newKey;
  if (!exists) return '—';
  return `제${no}조${sub}${title ? ` ${title}` : ''}`;
}

export function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(report) {
  const head = ['장', '조', '제목', '상태', '변경 문장', '신설 문장', '삭제 문장', '변경 전', '변경 후'];
  const lines = [head.map(csvCell).join(',')];
  for (const r of report.rows) {
    lines.push([
      r.chapter || '',
      rowLabelPlain(r),
      r.title || '',
      statusLabel(r.status),
      r.diff.counts.changed,
      r.diff.counts.added,
      r.diff.counts.removed,
      r.diff.oldView.filter((s) => s.op !== '=').map((s) => plain(s.tokens)).join(' / '),
      r.diff.newView.filter((s) => s.op !== '=').map((s) => plain(s.tokens)).join(' / '),
    ].map(csvCell).join(','));
  }
  return lines.join('\n');
}

export function rowLabelPlain(r) {
  if (r.type === 'preamble') return '머리말';
  return `제${r.no}조${r.sub ? `의${r.sub}` : ''}`;
}

export function statusLabel(status) {
  return { same: '동일', changed: '변경', added: '신설', removed: '삭제' }[status] || status;
}

export function toMarkdown(report, meta = {}) {
  const s = report.summary;
  const out = [];
  out.push(`# ${meta.title || '개인정보 처리방침 신·구 대조표'}`);
  out.push('');
  out.push(`- 개정 전: ${meta.oldLabel || '개정 전 문서'}`);
  out.push(`- 개정 후: ${meta.newLabel || '개정 후 문서'}`);
  out.push(`- 대조일: ${meta.date || new Date().toISOString().slice(0, 10)}`);
  out.push('');
  out.push('## 요약');
  out.push('');
  out.push(`- 조문 ${s.total}개 · 변경 ${s.changed} · 신설 ${s.added} · 삭제 ${s.removed} · 동일 ${s.same}`);
  out.push(`- 문장: 변경 ${s.sentences.changed} · 신설 ${s.sentences.added} · 삭제 ${s.sentences.removed}`);
  out.push(`- 글자 수: ${s.oldChars.toLocaleString('ko-KR')} → ${s.newChars.toLocaleString('ko-KR')} (${s.deltaChars >= 0 ? '+' : ''}${s.deltaChars.toLocaleString('ko-KR')})`);
  out.push('');
  out.push('## 조문별 변경');
  out.push('');
  for (const r of report.rows) {
    if (r.status === 'same') continue;
    out.push(`### ${rowLabelPlain(r)} ${r.title} — ${statusLabel(r.status)}`);
    out.push('');
    for (const snip of r.snippets.changed) out.push(`- 변경: ${snip}`);
    for (const snip of r.snippets.added) out.push(`- 신설: ${snip}`);
    for (const snip of r.snippets.removed) out.push(`- 삭제: ${snip}`);
    out.push('');
  }
  out.push('## 필수 기재사항 점검');
  out.push('');
  for (const c of report.checks) {
    out.push(`- [${checkMark(c.status)}] ${c.label} — ${checkLabel(c.status)}`);
  }
  if (report.warnings.length) {
    out.push('');
    out.push('## 확인 필요');
    out.push('');
    for (const w of report.warnings) out.push(`- (${w.level}) ${w.text}`);
  }
  return out.join('\n');
}

export function checkMark(status) {
  return { kept: '유지', added: '신설', dropped: '삭제됨', missing: '미확인', optional: '해당 없음' }[status] || status;
}

export function checkLabel(status) {
  return {
    kept: '전·후 모두 기재',
    added: '개정 후 신설',
    dropped: '개정 전에만 있었음',
    missing: '확인 필요 — 해당하지 않으면 사유를 적습니다',
    optional: '조건부 항목 — 해당 시 기재',
  }[status] || status;
}

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function marksToHTML(tokens) {
  return tokens
    .map((t) => {
      const v = esc(t.v).replace(/\n/g, '<br>');
      if (t.t === '+') return `<ins>${v}</ins>`;
      if (t.t === '-') return `<del>${v}</del>`;
      return v;
    })
    .join('');
}

export function toStandaloneHTML(report, meta = {}) {
  const s = report.summary;
  const rows = report.rows
    .map((r) => {
      const head = `<tr class="art ${r.status}"><td>${articleLabel(r, 'old')}</td><td>${articleLabel(r, 'new')}</td></tr>`;
      const body = `<tr class="body ${r.status}"><td>${renderSide(r.diff.oldView)}</td><td>${renderSide(r.diff.newView)}</td></tr>`;
      return `${head}${body}`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(meta.title || '개인정보 처리방침 신·구 대조표')}</title>
<style>
  :root{--ink:#1b1a17;--mut:#5d574d;--line:#a99f8d;--line2:#d8d0c0;--paper:#fffdf9;--head:#1f3a5f;--headbg:#e9eef5;--add:#b3261e;--del:#1e5aa8;}
  *{box-sizing:border-box}
  body{margin:0;background:#f2efe8;color:var(--ink);font:15px/1.75 "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif}
  .sheet{max-width:1180px;margin:24px auto;background:var(--paper);padding:44px 48px 56px;box-shadow:0 1px 6px rgba(0,0,0,.12)}
  h1{text-align:center;font-size:24px;color:var(--head);margin:0 0 6px}
  .meta{text-align:center;color:var(--mut);font-size:13.5px;margin-bottom:18px}
  .sum{margin:0 0 18px;padding:12px 16px;background:#f6f3ec;border:1px solid var(--line2);font-size:14px}
  .legend{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;font-size:13px;margin-bottom:16px}
  ins{color:var(--add);font-weight:600;text-decoration:underline;text-underline-offset:2px}
  del{color:var(--del);font-weight:600}
  .same{color:var(--mut)}
  table{width:100%;border-collapse:collapse;table-layout:fixed}
  th,td{border:1px solid var(--line2);padding:10px 14px;vertical-align:top;text-align:left;word-break:keep-all;overflow-wrap:break-word}
  thead th{background:var(--head);color:#fff;text-align:center;font-size:14.5px}
  tr.art td{background:var(--headbg);color:var(--head);font-weight:700;text-align:center;border-color:var(--line)}
  tr.art.added td:last-child{background:#fdeceb}
  tr.art.removed td:first-child{background:#eef3fb}
  .body p{margin:3px 0}
  .foot{margin-top:26px;border-top:2px solid var(--line);padding-top:14px;font-size:13px;color:var(--mut)}
  @media print{body{background:#fff}.sheet{box-shadow:none;margin:0;padding:0}thead{display:table-header-group}}
</style>
</head>
<body>
<div class="sheet">
  <h1>${esc(meta.title || '개인정보 처리방침 신·구 대조표')}</h1>
  <div class="meta">${esc(meta.oldLabel || '개정 전')} → ${esc(meta.newLabel || '개정 후')} · ${esc(meta.date || new Date().toISOString().slice(0, 10))}</div>
  <div class="sum">조문 ${s.total}개 · 변경 ${s.changed} · 신설 ${s.added} · 삭제 ${s.removed} · 동일 ${s.same} — 문장 기준 변경 ${s.sentences.changed}건</div>
  <div class="legend"><span><ins>빨간 밑줄</ins> = 신설·변경</span><span><del>파란 취소선</del> = 삭제</span><span class="same">회색 = 현행 유지</span></div>
  <table><colgroup><col style="width:50%"><col style="width:50%"></colgroup>
  <thead><tr><th>개정 전</th><th>개정 후</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="foot">개인정보 처리방침 신·구 대조표 · 생성 도구: Redline (changgi.github.io/privacy-policy-redline) · 문장 대조는 자동 결과이므로 최종 문구는 담당자 검토가 필요합니다.</div>
</div>
</body>
</html>`;
}

function renderSide(view) {
  const parts = [];
  let sameRun = 0;
  const flushRun = () => {
    if (sameRun > 2) parts.push(`<p class="same">(현행과 같음 · ${sameRun}문장)</p>`);
    sameRun = 0;
  };
  for (const seg of view) {
    if (seg.op === '=') { sameRun++; continue; }
    flushRun();
    parts.push(`<p>${marksToHTML(seg.tokens)}</p>`);
  }
  flushRun();
  return parts.join('') || '<p class="same">(내용 없음)</p>';
}

export const VERSION = '1.0.0';
