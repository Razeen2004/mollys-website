/**
 * Minimal i18n helpers. English lives at the site root (unprefixed, unchanged
 * URLs); Simplified Chinese lives under /zh/. The language is derived from the
 * request path so shared components need no extra props.
 */
export type Lang = 'en' | 'zh';

export const getLang = (url: URL | string): Lang => {
  const path = typeof url === 'string' ? url : url.pathname;
  return /^\/zh(\/|$)/.test(path) ? 'zh' : 'en';
};

/** Prefix an internal site path for the given language ("/about/" -> "/zh/about/"). */
export const localePath = (path: string, lang: Lang): string => {
  if (lang === 'en' || !path.startsWith('/')) return path;
  return path === '/' ? '/zh/' : `/zh${path}`;
};

/** The same page in the other language. */
export const counterpartPath = (pathname: string, lang: Lang): string => {
  if (/^\/404(\/|\.html)?$/.test(pathname)) return lang === 'zh' ? '/' : '/zh/';
  if (lang === 'zh') return pathname.replace(/^\/zh(?=\/|$)/, '') || '/';
  return pathname === '/' ? '/zh/' : `/zh${pathname}`;
};

/** Pick a string by language. */
export const t = <T>(lang: Lang, en: T, zh: T): T => (lang === 'zh' ? zh : en);

/** Recursively overlay translated values onto English data (arrays merge by index). */
export function overlay<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base)) {
    const o = over as unknown[];
    return base.map((item, i) => overlay(item, o[i])) as unknown as T;
  }
  if (base && typeof base === 'object') {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
      out[k] = overlay((base as Record<string, unknown>)[k], v);
    }
    return out as T;
  }
  return over as T;
}
