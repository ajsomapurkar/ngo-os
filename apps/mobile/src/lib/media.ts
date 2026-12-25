import type { PostMedia } from '../data/sample';

/** Limits for Community media. Kept in one place so the API can enforce the same numbers. */
export const MEDIA_LIMITS = {
  maxItems: 10,
  maxVideoSec: 60,
  maxVideoBytes: 100 * 1024 * 1024,
  maxPhotoBytes: 25 * 1024 * 1024,
  /** Photos are re-encoded so their longest side is at most this many pixels. */
  maxPhotoEdge: 1600,
  photoQuality: 0.8,
} as const;

/** Narrowest (portrait) and widest (landscape) shapes the feed shows, as width / height. */
export const ASPECT = { min: 4 / 5, max: 1.91 } as const;

/** What the image picker hands back, reduced to the fields we use (keeps this file free of native imports). */
export interface PickedAsset {
  uri: string;
  width: number;
  height: number;
  type?: 'image' | 'video' | 'livePhoto' | 'pairedVideo' | null;
  mimeType?: string;
  /** Milliseconds, videos only. */
  duration?: number | null;
  fileSize?: number;
}

export type AssetResult = { ok: true; media: PostMedia } | { ok: false; error: string };

/** Width / height for laying out a carousel, clamped to the shapes the feed allows. */
export function feedAspect(items: Pick<PostMedia, 'width' | 'height'>[]): number {
  const first = items[0];
  if (!first || first.width <= 0 || first.height <= 0) return 1;
  return Math.min(ASPECT.max, Math.max(ASPECT.min, first.width / first.height));
}

/** Size to resize a photo to so its longest side fits `maxEdge`; never upscales. */
export function fitWithin(width: number, height: number, maxEdge: number = MEDIA_LIMITS.maxPhotoEdge): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge || longest <= 0) return { width, height };
  const k = maxEdge / longest;
  return { width: Math.round(width * k), height: Math.round(height * k) };
}

/** 0:07, 1:05, 12:00 */
export function formatDuration(sec: number | undefined): string {
  const s = Math.max(0, Math.round(sec ?? 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function isVideo(a: PickedAsset): boolean {
  return a.type === 'video' || a.type === 'pairedVideo' || !!a.mimeType?.startsWith('video/');
}

let seq = 0;
const newId = () => `media-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** Checks one picked file and turns it into post media, or says why it can't be used. */
export function assetToMedia(a: PickedAsset, index: number): AssetResult {
  if (!a.uri) return { ok: false, error: 'That file could not be opened.' };
  if (isVideo(a)) {
    const sec = (a.duration ?? 0) / 1000;
    if (sec > MEDIA_LIMITS.maxVideoSec + 0.5) return { ok: false, error: `Videos can be up to ${MEDIA_LIMITS.maxVideoSec} seconds. Trim it and try again.` };
    if ((a.fileSize ?? 0) > MEDIA_LIMITS.maxVideoBytes) return { ok: false, error: 'That video is over 100 MB. Record a shorter one.' };
    return {
      ok: true,
      media: { id: newId(), kind: 'video', source: { uri: a.uri }, width: a.width || 1080, height: a.height || 1920, durationSec: sec || undefined, alt: `Video ${index + 1}` },
    };
  }
  if (a.type && a.type !== 'image' && a.type !== 'livePhoto') return { ok: false, error: 'Only photos and videos can be posted.' };
  if ((a.fileSize ?? 0) > MEDIA_LIMITS.maxPhotoBytes) return { ok: false, error: 'That photo is too large to post.' };
  return { ok: true, media: { id: newId(), kind: 'photo', source: { uri: a.uri }, width: a.width || 1080, height: a.height || 1080, alt: `Photo ${index + 1}` } };
}

/**
 * Adds picked files to what's already attached, up to the limit.
 * Returns the new list plus one message for anything that was left out.
 */
export function addAssets(current: PostMedia[], picked: PickedAsset[]): { media: PostMedia[]; error: string | null } {
  const media = [...current];
  const errors: string[] = [];
  let dropped = 0;
  for (const a of picked) {
    if (media.length >= MEDIA_LIMITS.maxItems) { dropped++; continue; }
    const r = assetToMedia(a, media.length);
    if (r.ok) media.push(r.media);
    else errors.push(r.error);
  }
  if (dropped) errors.unshift(`A post can have up to ${MEDIA_LIMITS.maxItems} photos and videos.`);
  return { media, error: errors[0] ?? null };
}

/** Final check before publishing; the store calls it too, so no screen can skip it. */
export function validateMedia(media: PostMedia[]): string | null {
  if (media.length > MEDIA_LIMITS.maxItems) return `A post can have up to ${MEDIA_LIMITS.maxItems} photos and videos.`;
  for (const m of media) {
    if (m.kind === 'video' && (m.durationSec ?? 0) > MEDIA_LIMITS.maxVideoSec + 0.5) return `Videos can be up to ${MEDIA_LIMITS.maxVideoSec} seconds.`;
  }
  return null;
}

/** "3 photos and 1 video" for screen readers. */
export function describeMedia(media: PostMedia[]): string {
  const p = media.filter((m) => m.kind === 'photo').length;
  const v = media.length - p;
  const parts = [p ? `${p} photo${p > 1 ? 's' : ''}` : '', v ? `${v} video${v > 1 ? 's' : ''}` : ''].filter(Boolean);
  return parts.join(' and ');
}
