// 브라우저마다 다른 "네트워크 안 됨" 메시지 (Chrome, Firefox, Safari, Node)
const NETWORK_PATTERNS = ['Failed to fetch', 'NetworkError', 'Load failed', 'fetch failed', 'Network request failed'];

export function isNetworkError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : '';
  return NETWORK_PATTERNS.some((p) => msg.includes(p));
}

export class ServerError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) { super(message); this.name = 'ServerError'; this.code = code; }
}
