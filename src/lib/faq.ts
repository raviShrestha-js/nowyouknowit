import faq from '../data/faq.json';
export type QA = { q: string; a: string };
export const allFaqs = (): QA[] => faq.groups.flatMap((g) => g.items);
export const homeFaqs = (): QA[] => faq.groups.flatMap((g) => g.items.filter((i: any) => i.home));
export const faqJsonLd = (items: QA[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
});
