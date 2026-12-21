/**
 * 数据入口：优先读 build_site.py 注入的 window.CB_EXPLORE_DATA。
 * 没注入时给一份极小兜底，保证页面不会白屏（也方便单独调试模块）。
 */
const FALLBACK = {
  series: [
    { cat: 'ai', name: '示例系列', theme: '#c9a227', books: [{ t: '示例书', o: '数据未注入时的占位', c: 3, u: '#' }] },
  ],
};

export function readData() {
  const raw = window.CB_EXPLORE_DATA;
  if (raw && Array.isArray(raw.series) && raw.series.length) return raw;
  return FALLBACK;
}

export function countByCat(series) {
  const out = {};
  for (const s of series) {
    out[s.cat] = (out[s.cat] || 0) + (s.books ? s.books.length : 0);
  }
  return out;
}
