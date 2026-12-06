// 식약처 식품영양성분 DB(공공데이터포털 "전국통합식품영양성분정보(원재료성식품)표준데이터") CSV
//   → 재료 100g당 칼로리 마이그레이션.
// 실행: npx tsx scripts/import-mfds.ts <csv경로>
// CSV는 저장소에 넣지 않는다(출처 표시 조건: /sources 화면). 매핑은 scripts/mfds-map.json { "재료 이름": "식품코드" }.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const OUT = 'supabase/migrations/20261206000007_mfds_kcal.sql';
const COL_CODE = '식품코드';
const COL_KCAL = '에너지(kcal)';

/** UTF-8(BOM 포함)이면 그대로, 깨지면 EUC-KR 로 읽는다(공공데이터 CSV는 둘 다 있다) */
export function decodeCsv(buf: Buffer): string {
  const utf8 = new TextDecoder('utf-8').decode(buf);
  const text = utf8.includes('�') ? new TextDecoder('euc-kr').decode(buf) : utf8;
  return text.replace(/^﻿/, '');
}

/** 따옴표("...", "" 이스케이프)를 지원하는 CSV 읽기 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function buildMfdsSql(csv: string, map: Record<string, string>): { sql: string; updated: string[]; missing: string[] } {
  const [header, ...rows] = parseCsv(csv);
  const col = (name: string) => {
    const i = (header ?? []).findIndex((h) => h.trim() === name);
    if (i < 0) throw new Error(`CSV에 '${name}' 열이 없어요. 공공데이터포털의 표준데이터 CSV인지 확인해 주세요.`);
    return i;
  };
  const iCode = col(COL_CODE);
  const iKcal = col(COL_KCAL);
  const kcalByCode = new Map<string, number>();
  for (const r of rows) {
    const kcal = Number(r[iKcal]?.trim());
    if (r[iCode] && Number.isFinite(kcal) && r[iKcal]?.trim() !== '') kcalByCode.set(r[iCode].trim(), kcal);
  }

  const updated: string[] = [];
  const missing: string[] = [];
  let sql = '-- 생성 파일: scripts/import-mfds.ts (직접 고치지 마세요)\n-- 출처: 식품의약품안전처 식품영양성분 데이터베이스(공공데이터포털)\n\n';
  for (const [name, code] of Object.entries(map)) {
    const kcal = kcalByCode.get(code);
    if (kcal === undefined) { missing.push(name); continue; }
    sql += `update ingredients set kcal_per_100g = ${kcal}, nutrition_source = ${q(`mfds:${code}`)} where name = ${q(name)};\n`;
    updated.push(name);
  }
  return { sql, updated, missing };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = process.argv[2];
  if (!path) { console.error('사용법: npx tsx scripts/import-mfds.ts <csv경로>'); process.exit(1); }
  const map = JSON.parse(readFileSync('scripts/mfds-map.json', 'utf8')) as Record<string, string>;
  const r = buildMfdsSql(decodeCsv(readFileSync(path)), map);
  writeFileSync(OUT, r.sql);
  console.log(`${OUT}: ${r.updated.length}개 반영${r.missing.length ? `, CSV에 없는 코드: ${r.missing.join(', ')}` : ''}`);
}
