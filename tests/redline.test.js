import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeText,
  htmlToText,
  parsePolicy,
  splitSentences,
  diffTokens,
  alignArticles,
  titleSimilarity,
  comparePolicies,
  complianceCheck,
  toCSV,
  toMarkdown,
  toStandaloneHTML,
  articleLabel,
  matchKey,
  VERSION,
} from '../assets/redline.js';

const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const OLD = read('data/sample-old.txt');
const NEW = read('data/sample-new.txt');

describe('문자 정규화', () => {
  it('HTML을 조문 읽기 좋은 평문으로 바꾼다', () => {
    const html = '<div><p>제1조 목적</p><p>이 방침은&nbsp;테스트입니다.</p></div>';
    const text = htmlToText(html);
    expect(text).toContain('제1조 목적');
    expect(text).toContain('이 방침은 테스트입니다.');
    expect(text).not.toContain('<p>');
  });

  it('BOM·CRLF·연속 빈 줄·앞뒤 공백을 정리한다', () => {
    const raw = '\uFEFF제1조 목적\r\n\r\n\r\n본문   입니다.  \r\n';
    const text = normalizeText(raw);
    expect(text.startsWith('제1조')).toBe(true);
    expect(text).not.toContain('\r');
    expect(text).not.toContain('\n\n\n');
    expect(text).toContain('본문 입니다.');
  });

  it('HTML 조각은 자동으로 감지해 태그를 걷어낸다', () => {
    expect(normalizeText('<p>제1조 목적</p>')).toBe('제1조 목적');
  });
});

describe('문서 구조 파싱', () => {
  const doc = parsePolicy(OLD);

  it('조문 수와 제목을 센다', () => {
    expect(doc.stats.articles).toBe(14);
    const third = doc.articles.find((a) => a.key === '3');
    expect(third.title).toBe('처리하는 개인정보의 항목');
  });

  it('제N조의N 형식을 별도 조문으로 센다', () => {
    const doc2 = parsePolicy('제1조 목적\n본문\n제5조의2 위탁\n본문2');
    const keys = doc2.articles.filter((a) => a.type === 'article').map((a) => a.key);
    expect(keys).toEqual(['1', '5-2']);
  });

  it('조문 앞 머리말을 버리지 않는다', () => {
    expect(doc.articles[0].type).toBe('preamble');
    expect(doc.articles[0].lines.join(' ')).toContain('한빛시 기록원');
  });

  it('장·절을 읽고 소속을 붙인다', () => {
    const d = parsePolicy('제1장 총칙\n제1조 목적\n본문\n제2장 처리\n제2조 항목\n본문');
    const a1 = d.articles.find((a) => a.key === '1');
    expect(a1.chapter).toBe('총칙');
    const a2 = d.articles.find((a) => a.key === '2');
    expect(a2.chapter).toBe('처리');
  });

  it('긴 줄은 문장 단위로 나눈다', () => {
    const line = '기록원은 개인정보를 보호합니다. 처리 목적은 다음과 같습니다. ' + '가'.repeat(60) + '.';
    expect(splitSentences(line).length).toBeGreaterThan(1);
    expect(splitSentences('짧은 문장입니다.').length).toBe(1);
  });
});

describe('어절 대조', () => {
  it('같은 문장은 변경이 없다', () => {
    const ops = diffTokens('기록원은 개인정보를 보호합니다.', '기록원은 개인정보를 보호합니다.');
    expect(ops.every((o) => o.t === '=')).toBe(true);
  });

  it('바뀐 어절만 표시한다', () => {
    const ops = diffTokens('열람 기록은 3년간 보관합니다.', '열람 기록은 5년간 보관합니다.');
    const minus = ops.filter((o) => o.t === '-').map((o) => o.v).join('');
    const plus = ops.filter((o) => o.t === '+').map((o) => o.v).join('');
    expect(minus).toBe('3');
    expect(plus).toBe('5');
  });

  it('한 어절 안에서 겹치는 글자는 남기고 다른 글자만 강조한다', () => {
    const ops = diffTokens('개인정보를 수집합니다.', '개인정보를 처리합니다.');
    const minus = ops.filter((o) => o.t === '-').map((o) => o.v).join('');
    const plus = ops.filter((o) => o.t === '+').map((o) => o.v).join('');
    expect(minus).toBe('수집');
    expect(plus).toBe('처리');
  });

  it('문장부호·공백만 다른 경우는 변경으로 보지 않는다', () => {
    expect(matchKey('제3조 (목적)')).toBe(matchKey('제3조 목적'));
    const ops = diffTokens('가나다  라마바.', '가나다 라마바');
    expect(ops.some((o) => o.t !== '=')).toBe(false);
  });
});

describe('조문 정렬', () => {
  it('제목이 크게 다른데 번호만 같은 조는 잇지 않는다', () => {
    const d = parsePolicy('제1조 목적\n가\n제2조 영상정보처리기기\n나');
    const e = parsePolicy('제1조 목적\n가\n제2조 가명정보의 처리\n나');
    const { pairs, removed, added } = alignArticles(d.articles, e.articles);
    const matched2 = pairs.find((p) => d.articles[p.oldIndex].key === '2');
    expect(matched2).toBeUndefined();
    expect(removed.length).toBe(1);
    expect(added.length).toBe(1);
  });

  it('번호가 밀린 조문은 제목으로 잇는다', () => {
    const d = parsePolicy('제1조 목적\n가\n제2조 보유 기간\n나');
    const e = parsePolicy('제1조 목적\n가\n제2조 신설 조문\n다\n제3조 보유 기간\n나');
    const { pairs } = alignArticles(d.articles, e.articles);
    const p = pairs.find((x) => d.articles[x.oldIndex].key === '2');
    expect(p).toBeDefined();
    expect(e.articles[p.newIndex].key).toBe('3');
    expect(p.matchedBy).toBe('title');
  });

  it('제목 유사도는 자기 자신 1, 무관한 제목 0에 가깝다', () => {
    expect(titleSimilarity('개인정보의 제3자 제공', '개인정보의 제3자 제공')).toBe(1);
    expect(titleSimilarity('개인정보의 제3자 제공', '영상정보처리기기 운영')).toBeLessThan(0.3);
  });
});

describe('샘플 두 판 대조', () => {
  const report = comparePolicies(OLD, NEW);

  it('대조에 성공하고 요약이 맞는다', () => {
    expect(report.ok).toBe(true);
    expect(report.summary.total).toBe(16);
    expect(report.summary.changed).toBe(12);
    expect(report.summary.added).toBe(1);
    expect(report.summary.removed).toBe(1);
    expect(report.summary.same).toBe(2);
  });

  it('신설 조문은 가명정보, 삭제 조문은 영상정보처리기기다', () => {
    const added = report.rows.filter((r) => r.status === 'added');
    const removed = report.rows.filter((r) => r.status === 'removed');
    expect(added).toHaveLength(1);
    expect(added[0].newTitle).toBe('가명정보의 처리');
    expect(removed).toHaveLength(1);
    expect(removed[0].oldTitle).toBe('영상정보처리기기 운영·관리');
  });

  it('삭제 조문은 개정 전 순서 자리에 놓인다', () => {
    const idx = report.rows.findIndex((r) => r.status === 'removed');
    expect(report.rows[idx - 1].no).toBe('9');
  });

  it('바뀐 문장은 문장 단위로 짝지어진다 (통째 신설/삭제로 흩어지지 않는다)', () => {
    expect(report.summary.sentences.changed).toBeGreaterThanOrEqual(12);
    expect(report.summary.sentences.added).toBeLessThan(20);
  });

  it('보유 기간 3년 → 5년 변경을 잡아낸다', () => {
    const row = report.rows.find((r) => r.no === '4' && r.newKey);
    const text = row.diff.newView.map((s) => s.tokens.map((t) => t.v).join('')).join(' ');
    expect(text).toContain('5년간');
    expect(row.diff.counts.changed).toBeGreaterThanOrEqual(1);
  });

  it('같은 조문은 status same 이다', () => {
    const cookie = report.rows.find((r) => r.title.startsWith('개인정보 자동 수집'));
    expect(cookie.status).toBe('same');
    expect(cookie.diff.counts.changed).toBe(0);
  });

  it('필수 기재사항 점검 — 가명정보는 신설, 영상기기는 삭제됨', () => {
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
    expect(byId.purpose).toBe('kept');
    expect(byId.pseudonym).toBe('added');
    expect(byId.cctv).toBe('dropped');
    expect(byId.overseas).toBe('optional');
  });

  it('사라진 기재사항을 경고로 올린다', () => {
    expect(report.warnings.some((w) => w.text.includes('영상정보처리기기'))).toBe(true);
  });

  it('빈 문서는 실패로 돌려준다', () => {
    const r = comparePolicies('', NEW);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('개정 전');
  });
});

describe('기재사항 점검 단독', () => {
  it('기재가 없으면 missing, 조건부 항목은 optional', () => {
    const checks = complianceCheck('제1조 목적\n이 방침은 개인정보를 처리합니다.');
    const byId = Object.fromEntries(checks.map((c) => [c.id, c.status]));
    expect(byId.purpose).toBe('missing');
    expect(byId.overseas).toBe('optional');
  });

  it('전·후 모두 있으면 kept', () => {
    const checks = complianceCheck('개인정보 보호책임자 연락처', '개인정보 보호책임자 연락처');
    expect(checks.find((c) => c.id === 'officer').status).toBe('kept');
  });
});

describe('내보내기', () => {
  const report = comparePolicies(OLD, NEW);

  it('CSV는 머리글과 조문 행을 담고 쉼표를 이스케이프한다', () => {
    const csv = toCSV(report);
    expect(csv.split('\n')[0]).toBe('장,조,제목,상태,변경 문장,신설 문장,삭제 문장,변경 전,변경 후');
    expect(csv).toContain('가명정보의 처리,신설');
    expect(csv).not.toContain('undefined');
  });

  it('Markdown 요약에 수치와 신설 조문이 들어간다', () => {
    const md = toMarkdown(report, { title: '테스트', oldLabel: 'v1', newLabel: 'v2', date: '2026-12-08' });
    expect(md).toContain('# 테스트');
    expect(md).toContain('- 조문 16개');
    expect(md).toContain('가명정보의 처리 — 신설');
  });

  it('독립 HTML은 스스로 열리고 강조 태그를 쓴다', () => {
    const html = toStandaloneHTML(report, { title: '대조표' });
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<ins>');
    expect(html).toContain('개정 전');
    expect(html).not.toContain('<script');
  });

  it('조문 이름표는 삭제 조문을 — 로 표시한다', () => {
    const removed = report.rows.find((r) => r.status === 'removed');
    expect(articleLabel(removed, 'new')).toBe('—');
    expect(articleLabel(removed, 'old')).toContain('영상정보처리기기');
  });

  it('버전을 노출한다', () => {
    expect(VERSION).toBe('1.0.0');
  });
});
