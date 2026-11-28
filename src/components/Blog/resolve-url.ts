import { defaultUrlTransform } from 'react-markdown';

/** Markdown imports have no runtime file location; the caller supplies its public directory. */
export function resolveBlogUrl(url: string, basePath: string): string {
  const safeUrl = defaultUrlTransform(url);
  if (!safeUrl || /^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(safeUrl)) return safeUrl;

  const origin = 'https://blog.invalid';
  const base = new URL(basePath.endsWith('/') ? basePath : `${basePath}/`, `${origin}/`);
  const resolved = new URL(safeUrl, base);
  return base.origin === origin
    ? `${resolved.pathname}${resolved.search}${resolved.hash}`
    : resolved.href;
}
