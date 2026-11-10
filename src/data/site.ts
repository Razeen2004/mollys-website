/**
 * Site-wide configuration — the single place where company identity and
 * contact data live. Fields that are `null` are unconfirmed: components
 * render a visible "to confirm" chip instead of the value.
 *
 * Values below were confirmed by the company via the questionnaire returned
 * 2026-07-20 (see docs/05-content-gaps.md for the remaining gaps).
 */
export interface SiteConfig {
  /** Public trading brand shown in the header/logo. */
  brand: string;
  /** Full legal name — footer, contact page, legal pages only. */
  legalName: string;
  /** Chinese registered name (business license). */
  legalNameZh: string;
  /** Spelling verified against the business license 2026-07-20. */
  legalNameConfirmed: boolean;
  city: string;
  country: string;
  salesEmail: string | null;
  /** International format without spaces, e.g. "+8618138735008". */
  whatsappNumber: string | null;
  phone: string | null;
  /** Registered address block. */
  address: string | null;
  /** Factory address (differs from registered address). */
  factoryAddress: string | null;
  /** Office hours, China Standard Time. */
  officeHours: string | null;
  /** Committed inquiry response time. */
  responseTime: string | null;
  foundedYear: number | null;
  /** Countries actually shipped to (company-confirmed; never invent). */
  exportMarkets: string[];
}

export const site: SiteConfig = {
  brand: 'Shuoyou Packaging',
  legalName: 'Guangzhou Shuoyou Technology Co., Ltd.',
  legalNameZh: '广州硕优科技有限公司',
  legalNameConfirmed: true,
  city: 'Guangzhou',
  country: 'China',
  salesEmail: 'mollyxu@gzshuoyou.com',
  whatsappNumber: '+8618138735008',
  phone: '+8618138735008',
  address: 'Second Floor, Commercial Building, Xingda Agricultural Market, Guangzhou, China',
  factoryAddress: 'Huizhou City, Guangdong Province, China',
  officeHours: 'Monday–Sunday, 8:30–22:00 (China time, UTC+8)',
  responseTime: 'within 12 hours',
  foundedYear: 2012,
  exportMarkets: ['Australia', 'Brazil', 'France', 'New Zealand'],
};

/** Product categories in business-priority order (flagship first). */
export const categoryOrder = [
  'air-column-bags',
  'air-cushion-film',
  'void-fill-air-bags',
  'air-bubble-film',
  'edge-corner-protection',
  'air-cushion-machines',
  'kraft-paper-packaging',
  'stretch-film-and-tape',
] as const;

/** Builds a wa.me link once the number is confirmed; null otherwise. */
export function whatsappLink(prefill?: string): string | null {
  if (!site.whatsappNumber) return null;
  const base = `https://wa.me/${site.whatsappNumber.replace(/[^0-9]/g, '')}`;
  return prefill ? `${base}?text=${encodeURIComponent(prefill)}` : base;
}
