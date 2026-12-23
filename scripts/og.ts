// 공유 미리보기 이미지(og:image, 1200x630)를 빌드 때 만든다. 카톡·쓰레드·검색 결과에 링크를 올리면 이 그림이 보인다.
// 그림은 SVG 로 그리고 resvg 로 PNG 로 바꾼다(로컬, 외부 서비스 없음). 글꼴은 Pretendard(OFL), 도형은 앱의 재료 도형 그대로.
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ShapeKind } from '../apps/web/src/domain/types';
import { Shape } from '../apps/web/src/shapes/Shape';

// 스크립트(tsx)는 앱과 달리 JSX 를 React.createElement 로 바꾸므로, 앱의 도형 파일을 쓰려면 React 가 전역에 있어야 한다
(globalThis as { React?: typeof React }).React ??= React;

export const OG_W = 1200;
export const OG_H = 630;

const C = { frost: '#E6EFED', ink: '#18223A', muted: '#56627A', herb: '#2F7D4A', yolk: '#FFC23C', glass: '#C3D9D4' };

export interface OgCard {
  /** 제목 위 작은 줄(예: "한식 · 1인분 약 350kcal") */
  kicker: string;
  title: string;
  /** 제목 아래 한 줄(예: 메뉴 이름 몇 개) */
  sub?: string;
  shapes: { kind: ShapeKind; color: string }[];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 글자 폭 어림(Pretendard 굵은 글씨): 한글은 글자 크기만큼, 영문·숫자·기호는 그보다 좁다
const charW = (ch: string) => (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(ch) ? 1 : ch === ' ' ? 0.3 : /[A-Z0-9]/.test(ch) ? 0.66 : 0.56);
export const textWidth = (s: string, size: number) => [...s].reduce((w, ch) => w + charW(ch) * size, 0);

function fitText(s: string, max: number, sizes: number[]): number | null {
  return sizes.find((size) => textWidth(s, size) <= max) ?? null;
}

/** 제목을 한 줄(가능하면 크게) 또는 두 줄로 나눈다. 두 줄로도 안 되면 뒤를 줄임표로 자른다 */
export function layoutTitle(title: string, max = 1000): { size: number; lines: string[] } {
  const one = fitText(title, max, [92, 84, 76, 68]);
  if (one) return { size: one, lines: [title] };
  const words = title.split(' ');
  // 들어가는 가장 큰 글자에서 고른다. 쉼표 뒤나 '추천' 앞처럼 말이 끊기는 자리를 먼저,
  // 그런 자리가 없으면 두 줄 길이가 가장 비슷한 곳(낱말 묶음 "설 음식" 이 갈라지지 않게)
  const natural = (k: number) => words[k - 1].endsWith(',') || words[k] === '추천';
  let best: { size: number; lines: string[]; nat: boolean; wide: number } | null = null;
  for (let k = 1; k < words.length; k++) {
    const lines = [words.slice(0, k).join(' '), words.slice(k).join(' ')];
    const wide = Math.max(...lines.map((l) => textWidth(l, 1)));
    const size = fitText(lines[textWidth(lines[0], 1) >= textWidth(lines[1], 1) ? 0 : 1], max, [72, 64, 56]);
    if (!size) continue;
    const nat = natural(k);
    const better = !best || size > best.size
      || (size === best.size && nat && !best.nat)
      || (size === best.size && nat === best.nat && wide < best.wide);
    if (better) best = { size, lines, nat, wide };
  }
  if (best) return { size: best.size, lines: best.lines };
  let cut = title;
  while (cut.length > 1 && textWidth(`${cut}…`, 56) > max) cut = cut.slice(0, -1);
  return { size: 56, lines: [`${cut}…`] };
}

function clip(s: string, size: number, max: number): string {
  if (textWidth(s, size) <= max) return s;
  let cut = s;
  while (cut.length > 1 && textWidth(`${cut}…`, size) > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

const shapeSvg = (kind: ShapeKind, color: string, x: number, y: number, size: number) =>
  renderToStaticMarkup(React.createElement(Shape, { kind, color, size }))
    .replace(/^<svg/, `<svg x="${x}" y="${y}"`);

export function ogSvg(card: OgCard): string {
  const t = layoutTitle(card.title);
  const top = 232;
  const titleY = t.lines.length === 1 ? top + 108 : top + 88;
  const lineGap = Math.round(t.size * 1.18);
  const afterTitle = titleY + lineGap * (t.lines.length - 1);
  // 두 줄 제목이면 아래 줄 글과 도형이 겹치므로 도형은 뺀다
  const shapes = t.lines.length === 1 ? card.shapes.slice(0, 6) : [];
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">`,
    `<rect width="${OG_W}" height="${OG_H}" fill="${C.frost}"/>`,
    `<rect x="48" y="48" width="${OG_W - 96}" height="${OG_H - 96}" rx="40" fill="#fff" stroke="${C.ink}" stroke-width="6"/>`,
    `<text x="96" y="140" font-family="Pretendard" font-weight="900" font-size="48" fill="${C.ink}">먹픽</text>`,
    `<text x="212" y="136" font-family="Pretendard" font-weight="600" font-size="26" fill="${C.muted}">냉장고에 있는 걸로 뭐 해 먹지?</text>`,
    `<text x="96" y="${top}" font-family="Pretendard" font-weight="700" font-size="34" fill="${C.herb}">${esc(clip(card.kicker, 34, 1000))}</text>`,
    ...t.lines.map((line, n) =>
      `<text x="92" y="${titleY + lineGap * n}" font-family="Pretendard" font-weight="900" font-size="${t.size}" fill="${C.ink}">${esc(line)}</text>`),
    card.sub ? `<text x="96" y="${afterTitle + 58}" font-family="Pretendard" font-weight="600" font-size="30" fill="${C.muted}">${esc(clip(card.sub, 30, 1000))}</text>` : '',
    ...shapes.map((s, n) => shapeSvg(s.kind, s.color, 92 + n * 100, 456, 84)),
    `<rect x="${OG_W - 96 - 316}" y="470" width="316" height="76" rx="38" fill="${C.yolk}" stroke="${C.ink}" stroke-width="4"/>`,
    `<text x="${OG_W - 96 - 158}" y="520" text-anchor="middle" font-family="Pretendard" font-weight="800" font-size="30" fill="${C.ink}">냉장고 재료로 찾기</text>`,
    '</svg>',
  ];
  return parts.filter(Boolean).join('');
}

const require = createRequire(import.meta.url);
let fontFiles: string[] | null = null;
function fonts(): string[] {
  if (!fontFiles) {
    const dir = join(dirname(require.resolve('pretendard/package.json')), 'dist/public/static');
    fontFiles = ['Black', 'ExtraBold', 'Bold', 'SemiBold'].map((w) => join(dir, `Pretendard-${w}.otf`));
  }
  return fontFiles;
}

export function renderOgPng(card: OgCard): Buffer {
  const r = new Resvg(ogSvg(card), {
    fitTo: { mode: 'original' },
    font: { fontFiles: fonts(), loadSystemFonts: false, defaultFontFamily: 'Pretendard' },
  });
  return r.render().asPng();
}

/** dist 아래 file(예: og/dish/김치찌개.png)에 그림을 쓴다 */
export function writeOgImages(dist: string, jobs: { file: string; card: OgCard }[]): number {
  for (const { file, card } of jobs) {
    const out = join(dist, file);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, renderOgPng(card));
  }
  return jobs.length;
}
