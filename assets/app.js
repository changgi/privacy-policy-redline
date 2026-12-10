/* app.js — 화면 조립과 내보내기. 대조 로직은 redline.js 에만 있다. */
import {
  comparePolicies,
  esc,
  marksToHTML,
  plain,
  statusLabel,
  toCSV,
  toMarkdown,
  toStandaloneHTML,
  articleLabel,
  VERSION,
} from './redline.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const state = {
  report: null,
  filter: 'all',
  query: '',
  hideSame: true,
  labels: { old: '개정 전 문서', new: '개정 후 문서' },
};

const el = {
  oldText: $('#old-text'),
  newText: $('#new-text'),
  oldMeta: $('#old-meta'),
  newMeta: $('#new-meta'),
  run: $('#run-compare'),
  sample: $('#load-sample'),
  reset: $('#reset-all'),
  status: $('#run-status'),
  reportSection: $('#report'),
  summary: $('#summary'),
  sumLine: $('#sum-line'),
  filters: $('#filters'),
  search: $('#row-search'),
  hideSame: $('#hide-same'),
  rows: $('#rows'),
  checkGrid: $('#check-grid'),
  warnList: $('#warn-list'),
  checkEmpty: $('#check-empty'),
  checkSection: $('#check'),
  exportSection: $('#export'),
  copyNote: $('#copy-note'),
};

/* ── 입력 ───────────────────────────────────────────────── */

function countText() {
  const o = el.oldText.value.replace(/\s/g, '').length;
  const n = el.newText.value.replace(/\s/g, '').length;
  el.oldMeta.textContent = o ? `${o.toLocaleString('ko-KR')}자` : '비어 있음';
  el.newMeta.textContent = n ? `${n.toLocaleString('ko-KR')}자` : '비어 있음';
  el.run.disabled = !(el.oldText.value.trim() && el.newText.value.trim());
}

function setFile(input, target, side) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    target.value = String(reader.result || '');
    state.labels[side] = file.name;
    countText();
    setStatus(`${file.name} 을(를) 읽었습니다.`);
  };
  reader.readAsText(file, 'utf-8');
}

function setStatus(text) {
  el.status.textContent = text;
}

const EN = (() => {
  try {
    const d = document.documentElement;
    return (d.getAttribute('data-lang') || d.lang || 'ko') === 'en';
  } catch (e) { return false; }
})();

async function loadSample() {
  try {
    const oldPath = EN ? 'data/sample-old-en.txt' : 'data/sample-old.txt';
    const newPath = EN ? 'data/sample-new-en.txt' : 'data/sample-new.txt';
    const [oldRes, newRes] = await Promise.all([
      fetch(oldPath, { cache: 'no-store' }),
      fetch(newPath, { cache: 'no-store' }),
    ]);
    if (!oldRes.ok || !newRes.ok) throw new Error('sample');
    el.oldText.value = await oldRes.text();
    el.newText.value = await newRes.text();
    state.labels = EN
      ? { old: 'Hanbit Records Office policy v1.0', new: 'Hanbit Records Office policy v2.0' }
      : { old: '한빛시 기록원 방침 v1.0', new: '한빛시 기록원 방침 v2.0' };
    countText();
    setStatus('샘플 두 판을 불러왔습니다. 「대조표 만들기」를 누르세요.');
    el.oldText.focus();
  } catch (err) {
    setStatus('샘플을 불러오지 못했습니다. 파일을 직접 선택해 주세요.');
  }
}

/* ── 대조 실행 ───────────────────────────────────────────── */

function runCompare(opts = {}) {
  const scroll = opts.scroll !== false;
  const report = comparePolicies(el.oldText.value, el.newText.value);
  state.report = report;
  if (!report.ok) {
    setStatus(report.reason);
    el.rows.innerHTML = `<p class="empty-note">${esc(report.reason)}</p>`;
    return;
  }
  el.reportSection.hidden = false;
  el.checkSection.hidden = false;
  el.exportSection.hidden = false;
  renderSummary(report);
  renderFilters(report);
  renderRows();
  renderChecks(report);
  setStatus(`조문 ${report.summary.total}개를 대조했습니다. 바뀐 조문 ${report.summary.changed + report.summary.added + report.summary.removed}개.`);
  if (scroll) el.reportSection.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function renderSummary(report) {
  const s = report.summary;
  el.summary.innerHTML = `
    <div class="sum-cell changed"><span>변경</span><b>${s.changed}</b><em>문장 ${s.sentences.changed}건 대조</em></div>
    <div class="sum-cell added"><span>신설</span><b>${s.added}</b><em>새로 생긴 조문</em></div>
    <div class="sum-cell removed"><span>삭제</span><b>${s.removed}</b><em>사라진 조문</em></div>
    <div class="sum-cell"><span>동일</span><b>${s.same}</b><em>바뀐 문장 없음</em></div>`;
  const delta = s.deltaChars;
  el.sumLine.innerHTML = `
    <span>전체 조문 <b>${s.total}</b></span>
    <span>문장 기준 — 변경 <b>${s.sentences.changed}</b> · 신설 <b>${s.sentences.added}</b> · 삭제 <b>${s.sentences.removed}</b></span>
    <span>글자 수 <b>${s.oldChars.toLocaleString('ko-KR')}</b> → <b>${s.newChars.toLocaleString('ko-KR')}</b> (${delta >= 0 ? '+' : ''}${delta.toLocaleString('ko-KR')})</span>
    <span>바뀐 조문 비율 <b>${s.rate}%</b></span>`;
}

const FILTERS = [
  { id: 'all', label: '전체' },
  { id: 'changed', label: '변경' },
  { id: 'added', label: '신설' },
  { id: 'removed', label: '삭제' },
  { id: 'same', label: '동일' },
];

function renderFilters(report) {
  const counts = { all: report.rows.length, changed: report.summary.changed, added: report.summary.added, removed: report.summary.removed, same: report.summary.same };
  el.filters.innerHTML = FILTERS.map((f) => `
    <button class="chip" type="button" data-filter="${f.id}" aria-pressed="${state.filter === f.id}">
      ${f.label} <i>${counts[f.id]}</i>
    </button>`).join('');
}

function matches(row) {
  if (state.filter === 'same' && row.status !== 'same') return false;
  if (state.filter !== 'all' && state.filter !== 'same' && row.status !== state.filter) return false;
  if (state.hideSame && state.filter !== 'same' && row.status === 'same') return false;
  if (!state.query) return true;
  const q = state.query.toLowerCase();
  const hay = [row.title, row.oldTitle, row.newTitle, `제${row.no}조`,
    ...row.diff.oldView.map((s) => plain(s.tokens)),
    ...row.diff.newView.map((s) => plain(s.tokens))].join(' ').toLowerCase();
  return hay.includes(q);
}

function renderRows() {
  const report = state.report;
  if (!report || !report.ok) return;
  const visible = report.rows.filter(matches);
  if (!visible.length) {
    el.rows.innerHTML = '<p class="empty-note">조건에 맞는 조문이 없습니다. 필터나 검색어를 바꿔 보세요.</p>';
    return;
  }
  el.rows.innerHTML = visible.map(rowHTML).join('');
}

function rowHTML(row) {
  const badge = `<span class="badge ${row.status}">${statusLabel(row.status)}</span>${
    row.moved ? '<span class="badge moved">번호·순서 변경</span>' : ''
  }`;
  const where = [row.chapter, row.section].filter(Boolean).join(' · ');
  const titleOld = row.oldKey ? `제${row.no}조${row.sub ? `의${row.sub}` : ''} ${esc(row.oldTitle || '')}` : '';
  const titleNew = row.newKey ? `제${row.no}조${row.sub ? `의${row.sub}` : ''} ${esc(row.newTitle || '')}` : '';
  const headTitle = row.type === 'preamble' ? '머리말' : (esc(row.newTitle || row.oldTitle || '') || `제${row.no}조`);
  const stat = row.status === 'same'
    ? '바뀐 문장 없음'
    : `변경 ${row.diff.counts.changed} · 신설 ${row.diff.counts.added} · 삭제 ${row.diff.counts.removed}`;
  const movedNote = row.moved ? ` · ${esc(titleOld || '—')} → ${esc(titleNew || '—')}` : '';
  return `
    <article class="row" data-status="${row.status}">
      <header class="row-head">
        ${badge}
        <h3>${row.type === 'preamble' ? '머리말' : headTitle}</h3>
        ${where ? `<span class="where">${esc(where)}</span>` : ''}
        <span class="row-stat">${stat}${movedNote}</span>
      </header>
      <div class="cols">
        <div class="col old">
          <div class="col-label">개정 전</div>
          ${row.oldKey ? sideHTML(row.diff.oldView, 'old') : '<p class="seg muted">(해당 조문 없음)</p>'}
        </div>
        <div class="col new">
          <div class="col-label">개정 후</div>
          ${row.newKey ? sideHTML(row.diff.newView, 'new') : '<p class="seg muted">(삭제된 조문 — 개정 후 문서에 없음)</p>'}
        </div>
      </div>
    </article>`;
}

function sideHTML(view, side) {
  const parts = [];
  let grey = 0;
  const flush = () => {
    if (grey > 2) parts.push(`<p class="collapsed">(현행과 같음 · ${grey}문장)</p>`);
    grey = 0;
  };
  for (const seg of view) {
    if (seg.op === '=') { grey++; continue; }
    flush();
    if (seg.op === '~') {
      parts.push(`<p class="seg">${marksToHTML(seg.tokens)}</p>`);
    } else if (seg.op === '+') {
      parts.push(`<p class="seg added-mark">${marksToHTML(seg.tokens)}</p>`);
    } else if (seg.op === '-') {
      parts.push(`<p class="seg removed-mark">${marksToHTML(seg.tokens)}</p>`);
    }
  }
  flush();
  if (!parts.length) parts.push('<p class="collapsed">(현행과 같음)</p>');
  void side;
  return parts.join('');
}

function renderChecks(report) {
  el.checkGrid.innerHTML = report.checks.map((c) => `
    <div class="chk ${c.status}">
      <span class="dot" aria-hidden="true"></span>
      <div>
        <b>${esc(c.label)}</b>
        <small>${esc(checkText(c.status))}</small>
      </div>
    </div>`).join('');
  const warnings = report.warnings;
  el.warnList.innerHTML = warnings.length
    ? warnings.map((w) => `<li class="${w.level}">${esc(w.text)}</li>`).join('')
    : '';
}

function checkText(status) {
  return {
    kept: '전·후 모두 기재',
    added: '개정 후 신설',
    dropped: '개정 전에만 있었음',
    missing: '확인 필요 — 해당하지 않으면 사유를 적습니다',
    optional: '조건부 항목 — 해당 시 기재',
  }[status] || status;
}

/* ── 내보내기 ────────────────────────────────────────────── */

function download(name, text, mime) {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function meta() {
  return {
    title: '개인정보 처리방침 신·구 대조표',
    oldLabel: state.labels.old,
    newLabel: state.labels.new,
    date: new Date().toISOString().slice(0, 10),
  };
}

function requireReport() {
  if (!state.report || !state.report.ok) {
    setStatus('먼저 대조표를 만들어 주세요.');
    return null;
  }
  return state.report;
}

function exportJSON(report) {
  const payload = {
    generator: `Redline ${VERSION}`,
    generatedAt: new Date().toISOString(),
    ...meta(),
    summary: report.summary,
    checks: report.checks.map((c) => ({ id: c.id, label: c.label, status: c.status })),
    warnings: report.warnings,
    rows: report.rows.map((r) => ({
      article: articleLabel(r, 'new') === '—' ? articleLabel(r, 'old') : articleLabel(r, 'new'),
      status: r.status,
      moved: r.moved,
      counts: r.diff.counts,
      old: r.diff.oldView.filter((s) => s.op !== '=').map((s) => plain(s.tokens)),
      new: r.diff.newView.filter((s) => s.op !== '=').map((s) => plain(s.tokens)),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

function stamp() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

async function copySummary() {
  const report = requireReport();
  if (!report) return;
  const text = toMarkdown(report, meta());
  try {
    await navigator.clipboard.writeText(text);
    el.copyNote.textContent = '요약과 조문별 변경을 마크다운으로 복사했습니다.';
  } catch {
    el.copyNote.textContent = '복사 권한이 없어 MD 내보내기를 사용해 주세요.';
  }
}

/* ── 이벤트 ─────────────────────────────────────────────── */

function bind() {
  el.oldText.addEventListener('input', countText);
  el.newText.addEventListener('input', countText);
  $('#old-file').addEventListener('change', (e) => setFile(e.target, el.oldText, 'old'));
  $('#new-file').addEventListener('change', (e) => setFile(e.target, el.newText, 'new'));
  el.sample.addEventListener('click', loadSample);
  el.run.addEventListener('click', runCompare);

  el.reset.addEventListener('click', () => {
    el.oldText.value = '';
    el.newText.value = '';
    state.report = null;
    state.labels = { old: '개정 전 문서', new: '개정 후 문서' };
    el.reportSection.hidden = true;
    el.checkSection.hidden = true;
    el.exportSection.hidden = true;
    countText();
    setStatus('입력을 비웠습니다.');
    el.oldText.focus();
  });

  el.filters.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    state.filter = btn.dataset.filter;
    $$('[data-filter]', el.filters).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    renderRows();
  });

  el.search.addEventListener('input', () => {
    state.query = el.search.value.trim();
    renderRows();
  });

  el.hideSame.addEventListener('change', () => {
    state.hideSame = el.hideSame.checked;
    renderRows();
  });

  $('#exp-html').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`신구대조표-${stamp()}.html`, toStandaloneHTML(r, meta()), 'text/html');
  });
  $('#exp-csv').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`신구대조표-${stamp()}.csv`, `\uFEFF${toCSV(r)}`, 'text/csv');
  });
  $('#exp-md').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`신구대조표-${stamp()}.md`, toMarkdown(r, meta()), 'text/markdown');
  });
  $('#exp-json').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`신구대조표-${stamp()}.json`, exportJSON(r), 'application/json');
  });
  $('#exp-print').addEventListener('click', () => {
    const r = requireReport();
    if (r) window.print();
  });
  $('#exp-copy').addEventListener('click', copySummary);

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && document.activeElement && document.activeElement.tagName === 'TEXTAREA') {
      e.preventDefault();
      if (!el.run.disabled) runCompare();
    }
  });
}

bind();
countText();

// ?demo=1 — 샘플로 바로 대조한 상태 (공유·검사용)
if (new URLSearchParams(location.search).get('demo') === '1') {
  loadSample().then(() => runCompare({ scroll: false }));
}
setStatus('두 문서를 붙여넣거나 파일을 선택하세요. 모든 처리는 이 브라우저 안에서 끝납니다.');
