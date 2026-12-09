import type { Metadata } from 'next';
import type { Picture } from './content/types';

/** Per page metadata: canonical, description, share picture. The share picture defaults to app/opengraph-image. */
export function pageMetadata({ title, description, path, image }: { title?: string; description: string; path: string; image?: Picture | null }): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      url: path,
      description,
      ...(title ? { title } : {}),
      ...(image ? { images: [{ url: `/media/${image.name}-1280.webp`, width: 1280, height: Math.round((image.height / image.width) * 1280), alt: image.alt }] } : {}),
    },
  };
}
