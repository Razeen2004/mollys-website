/**
 * Certification and compliance documents — presented as factual information
 * cards, never as badges, and never as downloadable certificate scans.
 *
 * Every document below is held by the FACTORY entity, Huizhou Kai Yi Chen
 * Packaging Materials Co., Ltd. (Boluo County, Huizhou) — not by Guangzhou
 * Shuoyou Technology Co., Ltd. Wording on cards must keep that attribution.
 *
 * `published: false` keeps a card out of the rendered page (e.g. GRS, whose
 * scope appendix — pages 2–3 — has not been delivered; no recycled-content
 * claim may be made from page 1 alone).
 *
 * Source documents live in `_asset-audit/extracted/` OUTSIDE the site build;
 * raw PDFs and scans are never copied under `public/`.
 */
export interface CertificationCard {
  id: string;
  /** Card heading. */
  title: string;
  /** What kind of document this actually is. */
  kind: string;
  /** Legal holder of the document. */
  holder: string;
  published: boolean;
  fields: { label: string; value: string }[];
  /** Honest-scope sentence rendered under the fields. */
  note: string;
}

export const certifications: CertificationCard[] = [
  {
    id: 'iso9001',
    title: 'ISO 9001:2015',
    kind: 'Quality management system certificate',
    holder: 'Huizhou Kaiyichen Packaging Materials Co., Ltd.',
    published: true,
    fields: [
      { label: 'Certificate no.', value: '87525Q0289R1M' },
      { label: 'Issued by', value: 'Guangdong KunZe International Certification Co., Ltd. (KZIC)' },
      { label: 'Standard', value: 'GB/T 19001-2016 / ISO 9001:2015' },
      {
        label: 'Certified scope',
        value: 'Production of plastic packaging materials and packaging machinery equipment',
      },
      { label: 'Certified since', value: 'October 20, 2022' },
      { label: 'Current certificate', value: 'Issued September 15, 2026 · valid until October 19, 2028' },
    ],
    note: 'The certificate covers the quality management system of the manufacturing facility in Boluo County, Huizhou. It is held by the factory, not by Guangzhou Shuoyou Technology Co., Ltd.',
  },
  {
    id: 'ce-machinery',
    title: 'Machinery Directive compliance (CE)',
    kind: 'SGS Verification of MD Compliance',
    holder: 'Huizhou Kai Yi Chen Packaging Materials Co., Ltd.',
    published: true,
    fields: [
      { label: 'Document no.', value: 'MD GZES2406011697MD (SGS-CSTC, July 10, 2024)' },
      {
        label: 'Standards tested',
        value: 'Machinery Directive 2006/42/EC Annex I; EN 60204-1:2018; EN ISO 12100:2010',
      },
      {
        label: 'Models covered',
        value: 'XYD-H045, XYD-H045PLUS, XYD-H035, XYD-C10, XYD-T30, XYD-T30S (and the H045, C10, T30, T30S designations)',
      },
    ],
    note: 'SGS tested samples of the listed air cushion machine models against the standards above. This verification supports the manufacturer’s own EC Declaration of Conformity — it is not an independent product certification, and it applies only to the models listed. Machine models not listed here are quoted without CE claims.',
  },
  {
    id: 'rohs-pa-pe',
    title: 'RoHS test report — PA/PE air-column film',
    kind: 'SGS test report on a submitted sample',
    holder: 'Sample submitted by Huizhou Kaiyichen Packaging Materials Co., Ltd.',
    published: true,
    fields: [
      { label: 'Report no.', value: 'SZXPC26000922309 (SGS-CSTC Shenzhen, March 4, 2026)' },
      { label: 'Sample tested', value: 'PA/PE multi-layer co-extruded film (air column material)' },
      {
        label: 'Result',
        value: 'All ten RoHS substances (heavy metals, PBB, PBDE, four phthalates): not detected',
      },
    ],
    note: 'A test report on one submitted film sample, tested to the IEC 62321 series — not a product-line certification. The full report is available on request with a quotation.',
  },
  {
    id: 'rohs-hdpe',
    title: 'RoHS test report — HDPE cushion/void-fill film',
    kind: 'SGS test report on a submitted sample',
    holder: 'Sample submitted by Huizhou Kaiyichen Packaging Materials Co., Ltd.',
    published: true,
    fields: [
      { label: 'Report no.', value: 'SZXPC26000922303 (SGS-CSTC Shenzhen, March 2026)' },
      { label: 'Sample tested', value: 'HDPE film (air cushion and void-fill material)' },
      {
        label: 'Result',
        value: 'All ten RoHS substances (heavy metals, PBB, PBDE, four phthalates): not detected',
      },
    ],
    note: 'A separate test report on one submitted HDPE film sample — the air cushion and void-fill line uses a different film from the PA/PE air-column material, so the two reports are listed separately. Full report available on request.',
  },
  {
    id: 'grs',
    title: 'Global Recycled Standard (GRS) v4.0',
    kind: 'Scope certificate — NOT PUBLISHED',
    holder: 'Huizhou Kai Yi Chen Packaging Materials Co., Ltd.',
    // UNPUBLISHED: only page 1 of 3 was delivered. The product/scope appendix
    // is missing, so no statement about which products (if any) carry recycled
    // content can be made. Do not flip to true until pages 2–3 arrive and are
    // reviewed. A GRS scope certificate alone does not permit recycled-content
    // product claims.
    published: false,
    fields: [
      { label: 'Certificate no.', value: 'SGC-GRC01990-GRS-2026-06' },
      { label: 'Standard', value: 'Global Recycled Standard v4.0' },
      { label: 'Valid until', value: 'July 7, 2027' },
    ],
    note: 'Prepared but unpublished: the scope appendix (pages 2–3) has not been provided, so the certified product scope is unknown.',
  },
];
