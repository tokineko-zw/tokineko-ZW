import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const qrDataUrlCache = new Map<string, string>();

/**
 * Returns true if the string points directly to an image asset rather than a web page / friend invite link.
 */
export function isDirectImageUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/')) {
    return /\.(png|jpe?g|webp|gif|svg|avif)(?:[?#].*)?$/i.test(trimmed);
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const u = new URL(trimmed);
      return /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(u.pathname);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Returns true if the value is a safe HTTP(S) URL suitable for encoding into a scannable QR code
 * (e.g., https://line.me/ti/p/..., https://u.wechat.com/...).
 */
export function isSafeQrTargetUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ResolvedQrResult {
  /** Image src to place in <img src={...} /> (either generated PNG data URL or direct image URL) */
  imgSrc: string | null;
  /** True when the QR image was generated client-side from a URL */
  isGenerated: boolean;
  /** If the configured value is a web/app link (like line.me or u.wechat.com), expose it for direct tap-to-open */
  directLinkUrl: string | null;
  /** True while QR generation is in flight */
  loading: boolean;
}

/**
 * Resolves a configured QR setting (`lineQrUrl` or `wechatQrUrl`):
 * - If it is a web link (e.g. `https://line.me/ti/p/...` or `https://u.wechat.com/...`),
 *   automatically generates a crisp, scannable 512x512 PNG QR code data URL on the client.
 * - If it is already a direct image URL (e.g. `/assets/qr-line-song.png` or `https://.../qr.png`),
 *   returns it directly.
 * - If empty/invalid, falls back to `fallbackImageUrl` if provided.
 */
export function useQrCodeSrc(
  configuredValue: string | undefined,
  fallbackImageUrl?: string,
  accentDarkColor = '#1A0F33'
): ResolvedQrResult {
  const raw = (configuredValue || '').trim();
  const isImage = isDirectImageUrl(raw);
  const isTargetLink = !isImage && isSafeQrTargetUrl(raw);
  const cacheKey = isTargetLink ? `${accentDarkColor}|${raw}` : '';

  const [generated, setGenerated] = useState<{ key: string; src: string } | null>(null);
  const generatedSrc = generated?.key === cacheKey ? generated.src : qrDataUrlCache.get(cacheKey);
  const [loading, setLoading] = useState<boolean>(() => Boolean(cacheKey && !qrDataUrlCache.has(cacheKey)));

  useEffect(() => {
    if (!isTargetLink) {
      setGenerated(null);
      setLoading(false);
      return;
    }

    const cached = qrDataUrlCache.get(cacheKey);
    if (cached) {
      setGenerated({ key: cacheKey, src: cached });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    QRCode.toDataURL(raw, {
      width: 512,
      margin: 4,
      errorCorrectionLevel: 'M',
      color: {
        dark: accentDarkColor,
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => {
        qrDataUrlCache.set(cacheKey, dataUrl);
        if (!cancelled) {
          setGenerated({ key: cacheKey, src: dataUrl });
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGenerated(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [raw, isTargetLink, cacheKey, accentDarkColor]);

  if (isTargetLink) {
    return {
      imgSrc: generatedSrc || fallbackImageUrl || null,
      isGenerated: Boolean(generatedSrc),
      directLinkUrl: raw,
      loading,
    };
  }

  if (isImage) {
    return {
      imgSrc: raw,
      isGenerated: false,
      directLinkUrl: null,
      loading: false,
    };
  }

  return {
    imgSrc: fallbackImageUrl && isDirectImageUrl(fallbackImageUrl) ? fallbackImageUrl : null,
    isGenerated: false,
    directLinkUrl: null,
    loading: false,
  };
}
