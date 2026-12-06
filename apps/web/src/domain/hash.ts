/** FNV-1a 32비트, 코드 포인트 단위. SQL fnv1a32()와 같은 값을 내야 한다. */
export function fnv1a32(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h >>> 0;
}
