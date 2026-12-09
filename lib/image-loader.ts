/**
 * next/image loader for derivatives made at build time by scripts/media.mjs (sharp, WebP).
 * No runtime optimizer: the public preview runs on Cloudflare Workers, where the paid Images product would be
 * the alternative. Every width below exists for every picture, so any width next/image asks for resolves.
 */
export const MEDIA_WIDTHS = [320, 480, 640, 768, 960, 1280, 1600, 1920, 2560] as const;

export default function loader({ src, width }: { src: string; width: number; quality?: number }): string {
  if (!src.startsWith('/media/')) return src;
  const w = MEDIA_WIDTHS.find((m) => m >= width) ?? MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];
  return `${src}-${w}.webp`;
}
