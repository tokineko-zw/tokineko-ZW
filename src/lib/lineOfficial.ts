export const LINE_OFFICIAL_ID = '@712dpojf';
const friendUrl = (id: string) => 'https://line.me/R/ti/p/' + encodeURIComponent(id);
export const LINE_FRIEND_URL = friendUrl(LINE_OFFICIAL_ID);

type Contact = { lineHandle: string; lineQrUrl: string };

export function resolveLineContact(settings?: Partial<Contact> | null): Contact {
  const lineHandle = settings?.lineHandle?.trim() || '';
  const lineQrUrl = settings?.lineQrUrl?.trim() || '';
  // Preserve custom CMS links and uploaded images, even when no ID was supplied.
  if (lineQrUrl && !['/assets/qr-line-song.png', 'https://line.me/ti/p/ufJW9wygCq'].includes(lineQrUrl)) {
    return { lineHandle: lineHandle || (lineQrUrl === LINE_FRIEND_URL ? LINE_OFFICIAL_ID : ''), lineQrUrl };
  }
  if (!lineHandle || ['@tokineko', '@tokineko_ai'].includes(lineHandle)) {
    return { lineHandle: LINE_OFFICIAL_ID, lineQrUrl: LINE_FRIEND_URL };
  }
  return { lineHandle, lineQrUrl: /^@[a-z0-9._-]+$/i.test(lineHandle) ? friendUrl(lineHandle) : '' };
}
