export const R2_PUBLIC_ORIGIN = 'https://assets.zyreny.com';
export const DEFAULT_IMAGE_WIDTHS = [480, 960, 1600] as const;

export interface ImageTransformOptions {
  width: number;
  quality?: number;
  fit?: 'scale-down' | 'contain' | 'cover' | 'crop';
}

export function isR2AssetUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.origin === R2_PUBLIC_ORIGIN;
  } catch {
    return false;
  }
}

export function isSvgOrGif(url: string): boolean {
  return /\.(svg|gif)(\?.*)?$/i.test(url);
}

/**
 * 將 R2 自訂網域圖片 URL 轉為 Cloudflare Image Transformations URL。
 * 非 R2 網域或 SVG/GIF 則原樣回傳，確保本地開發與外部圖片皆可正常運作。
 */
export function getTransformedImageUrl(
  src: string,
  options: ImageTransformOptions
): string {
  if (!isR2AssetUrl(src) || isSvgOrGif(src)) {
    return src;
  }
  const parsed = new URL(src);
  const path = parsed.pathname.replace(/^\/+/, '');
  const quality = options.quality ?? 82;
  const fit = options.fit ?? 'scale-down';
  const params = `width=${options.width},quality=${quality},format=auto,fit=${fit}`;
  return `${R2_PUBLIC_ORIGIN}/cdn-cgi/image/${params}/${path}`;
}

export interface ResponsiveImageProps {
  src: string;
  srcset?: string;
  sizes?: string;
  zoomSrc: string;
}

export function buildResponsiveImageProps(
  src: string,
  opts?: {
    widths?: readonly number[];
    sizes?: string;
    quality?: number;
    zoomWidth?: number;
  }
): ResponsiveImageProps {
  const widths = opts?.widths ?? DEFAULT_IMAGE_WIDTHS;
  const sizes = opts?.sizes ?? '(max-width: 768px) 100vw, 960px';
  const quality = opts?.quality ?? 82;

  if (!isR2AssetUrl(src) || isSvgOrGif(src)) {
    return {
      src,
      zoomSrc: src,
    };
  }

  const srcset = widths
    .map((w) => `${getTransformedImageUrl(src, { width: w, quality })} ${w}w`)
    .join(', ');

  const defaultWidth = widths.includes(960) ? 960 : widths[widths.length - 1];

  return {
    src: getTransformedImageUrl(src, { width: defaultWidth, quality }),
    srcset,
    sizes,
    zoomSrc: getTransformedImageUrl(src, {
      width: opts?.zoomWidth ?? 2000,
      quality: 88,
    }),
  };
}
