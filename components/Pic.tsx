import Image from 'next/image';
import type { Picture } from '@/lib/content/types';

/** A CMS picture through the build-time derivatives (lib/image-loader.ts). `sizes` is required on purpose. */
export function Pic({ pic, sizes, priority = false, className }: { pic: Picture; sizes: string; priority?: boolean; className?: string }) {
  return (
    <Image
      src={`/media/${pic.name}`}
      alt={pic.alt}
      width={pic.width}
      height={pic.height}
      sizes={sizes}
      priority={priority}
      className={className}
    />
  );
}
