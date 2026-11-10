import { defineCollection, reference, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

/**
 * A specification row. `confirmed: false` means the value is a placeholder
 * or draft — it renders with a visible "to confirm" chip and is excluded
 * from structured data. Never flip to true without factory confirmation.
 */
const specRow = z.object({
  label: z.string(),
  value: z.string(),
  confirmed: z.boolean().default(false),
});

const faqEntry = z.object({
  question: z.string(),
  answer: z.string(),
  confirmed: z.boolean().default(false),
});

/** A real photograph placed on the site (path under /public). */
const photo = z.object({
  src: z.string(),
  alt: z.string(),
  width: z.number(),
  height: z.number(),
});

const categories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/categories' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    shortDescription: z.string(),
    /** Key of the inline SVG illustration in ProductArt.astro. */
    art: z.enum(['columns', 'film-roll', 'pillows', 'bubbles', 'edge', 'machine', 'kraft', 'stretch']),
    /** Main category photo (sidebar + homepage card); ProductArt renders when absent. */
    image: photo.optional(),
    /** Additional category photos rendered as a gallery on the category page. */
    photos: z.array(photo).default([]),
    formats: z.array(z.string()).default([]),
    applications: z.array(z.string()).default([]),
    advantages: z.array(z.string()).default([]),
    specs: z.array(specRow).default([]),
    faqs: z.array(faqEntry).default([]),
    related: z.array(z.string()).default([]),
    seo: z.object({
      title: z.string(),
      description: z.string(),
    }),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/products' }),
  schema: z.object({
    name: z.string(),
    category: reference('categories'),
    shortDescription: z.string(),
    /** Gallery slots; placeholder:true renders the required-shot frame. */
    gallery: z
      .array(
        z.object({
          shot: z.string(),
          alt: z.string(),
          src: z.string().optional(),
          width: z.number().optional(),
          height: z.number().optional(),
          placeholder: z.boolean().default(true),
        })
      )
      .default([]),
    factPills: z.array(z.string()).default([]),
    sizes: z.array(specRow).default([]),
    customization: z.array(z.string()).default([]),
    suitableFor: z.array(z.string()).default([]),
    advantages: z.array(z.string()).default([]),
    specs: z.array(specRow).default([]),
    packagingShipping: specRow.optional(),
    moq: specRow.optional(),
    sampleAvailability: specRow.optional(),
    leadTime: specRow.optional(),
    faqs: z.array(faqEntry).default([]),
    related: z.array(z.string()).default([]),
    seo: z.object({
      title: z.string(),
      description: z.string(),
    }),
  }),
});

const industries = defineCollection({
  loader: file('./src/content/industries/industries.json'),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    icon: z.enum([
      'chip',
      'bottle',
      'jar',
      'cart',
      'plate',
      'gear',
      'fridge',
      'box',
    ]),
    risk: z.string(),
    recommendation: z.string(),
    productLinks: z.array(z.object({ label: z.string(), href: z.string() })),
  }),
});

const faqs = defineCollection({
  loader: file('./src/content/faqs/faqs.json'),
  schema: z.object({
    id: z.string(),
    group: z.enum(['products', 'ordering', 'customization', 'shipping']),
    order: z.number(),
    question: z.string(),
    answer: z.string(),
    /** Only confirmed FAQs are emitted as FAQPage structured data. */
    confirmed: z.boolean().default(false),
  }),
});

export const collections = { categories, products, industries, faqs };
