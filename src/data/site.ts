/**
 * Site-wide configuration — the single place where company identity and
 * contact data live. Fields that are `null` are unconfirmed: components
 * render a visible "to confirm" chip instead of the value. Fill them in as
 * Molly confirms each item (see docs/05-content-gaps.md) — no other file
 * needs to change.
 */
export interface SiteConfig {
  /** Public trading brand shown in the header/logo. */
  brand: string;
  /** Full legal name — footer, contact page, legal pages only. */
  legalName: string;
  /**
   * ⚠️ Spelling of "Shouyou" vs "Shuoyou" is UNCONFIRMED against the
   * business license. Top blocking item before launch.
   */
  legalNameConfirmed: boolean;
  city: string;
  country: string;
  /** e.g. "sales@shouyoupackaging.com" — null until the domain exists. */
  salesEmail: string | null;
  /** International format without spaces, e.g. "+8613800000000". */
  whatsappNumber: string | null;
  phone: string | null;
  /** Registered/factory address block, null until confirmed. */
  address: string | null;
  /** Committed inquiry response time, e.g. "within 12 hours". */
  responseTime: string | null;
  foundedYear: number | null;
}

export const site: SiteConfig = {
  brand: 'Shouyou Packaging',
  legalName: 'Guangzhou Shouyou Technology Co., Ltd.',
  legalNameConfirmed: false,
  city: 'Guangzhou',
  country: 'China',
  salesEmail: null,
  whatsappNumber: null,
  phone: null,
  address: null,
  responseTime: null,
  foundedYear: null,
};

/** Product categories in business-priority order (flagship first). */
export const categoryOrder = [
  'air-column-bags',
  'air-cushion-film',
  'void-fill-air-bags',
  'air-bubble-film',
  'edge-corner-protection',
  'air-cushion-machines',
] as const;

/** Builds a wa.me link once the number is confirmed; null otherwise. */
export function whatsappLink(prefill?: string): string | null {
  if (!site.whatsappNumber) return null;
  const base = `https://wa.me/${site.whatsappNumber.replace(/[^0-9]/g, '')}`;
  return prefill ? `${base}?text=${encodeURIComponent(prefill)}` : base;
}
