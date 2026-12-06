import { buildMfdsSql, decodeCsv, parseCsv } from './import-mfds';

const CSV = [
  '식품코드,식품명,식품대분류명,에너지(kcal),단백질(g)',
  'R101,"양파, 생것",채소류,34,1',
  'R202,감자 생것,서류,66,2',
  'R303,대파 생것,채소류,27,1.6',
].join('\r\n');

test('parses quoted fields', () => {
  expect(parseCsv(CSV)[1]).toEqual(['R101', '양파, 생것', '채소류', '34', '1']);
});

test('one update per mapped ingredient found in csv', () => {
  const r = buildMfdsSql(CSV, { 양파: 'R101', 감자: 'R202' });
  expect(r.sql).toContain("update ingredients set kcal_per_100g = 34, nutrition_source = 'mfds:R101' where name = '양파';");
  expect(r.sql).toContain("update ingredients set kcal_per_100g = 66, nutrition_source = 'mfds:R202' where name = '감자';");
  expect(r.sql.match(/^update /gm)).toHaveLength(2);
  expect(r.updated).toEqual(['양파', '감자']);
});

test('mapped code missing from csv writes nothing for it', () => {
  const r = buildMfdsSql(CSV, { 양파: 'R101', 달걀: 'R999' });
  expect(r.sql).not.toContain('달걀');
  expect(r.missing).toEqual(['달걀']);
});

test('clear error when column missing', () => {
  const bad = CSV.replace('에너지(kcal)', '열량');
  expect(() => buildMfdsSql(bad, { 양파: 'R101' })).toThrow("CSV에 '에너지(kcal)' 열이 없어요");
});

test('decodes euc-kr files', () => {
  // '양파' in EUC-KR
  const buf = Buffer.from([0xbe, 0xe7, 0xc6, 0xc4]);
  expect(decodeCsv(buf)).toBe('양파');
  expect(decodeCsv(Buffer.from('﻿양파', 'utf8'))).toBe('양파');
});
