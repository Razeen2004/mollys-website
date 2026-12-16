import { getCollection } from 'astro:content';
import { overlay, type Lang } from './index';
import { categoriesZh } from './zh/categories';
import { productsZh } from './zh/products';
import { faqsZh } from './zh/faqs';
import { industriesZh } from './zh/industries';
import { certificationsZh } from './zh/certifications';
import { certifications } from '../data/certifications';

/** Translated markdown body, as paragraphs (zh only). */
type WithBody<T> = T & { body?: string[] };

export async function getCategories(lang: Lang) {
  const all = (await getCollection('categories')).sort((a, b) => a.data.order - b.data.order);
  if (lang === 'en') return all as (typeof all[number] & { data: WithBody<typeof all[number]['data']> })[];
  return all.map((e) => ({ ...e, data: overlay(e.data, categoriesZh[e.id]) as WithBody<typeof e.data> }));
}

export async function getProducts(lang: Lang) {
  const all = await getCollection('products');
  if (lang === 'en') return all as (typeof all[number] & { data: WithBody<typeof all[number]['data']> })[];
  return all.map((e) => ({ ...e, data: overlay(e.data, productsZh[e.id]) as WithBody<typeof e.data> }));
}

export async function getFaqs(lang: Lang) {
  const all = await getCollection('faqs');
  if (lang === 'en') return all;
  return all.map((e) => ({ ...e, data: overlay(e.data, faqsZh[e.id]) }));
}

export async function getIndustries(lang: Lang) {
  const all = await getCollection('industries');
  if (lang === 'en') return all;
  return all.map((e) => ({ ...e, data: overlay(e.data, industriesZh[e.id]) }));
}

export function getCertifications(lang: Lang) {
  const list = certifications.filter((c) => c.published);
  if (lang === 'en') return list;
  return list.map((c) => overlay(c, certificationsZh[c.id]));
}
