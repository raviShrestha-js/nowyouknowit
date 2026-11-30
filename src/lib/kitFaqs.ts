import type { Product } from './products';
import { stateInfo } from './products';

type QA = { q: string; a: string };

/** FAQs for a kit or guide page. Only verified facts from the brief. */
export function productFaqs(p: Product): QA[] {
  const st = stateInfo(p.state);
  if (p.type === 'guide') {
    return [
      { q: 'What format is it?', a: `A ${p.pages}-page printable PDF. You can read it on screen or print it.` },
      { q: 'How do I get it after I pay?', a: 'It’s sold and delivered through Whop, our secure checkout. Your PDF is delivered electronically after payment, usually straight away.' },
      { q: 'Are the rules in it up to date?', a: 'We work to keep every guide current, but road rules, fines and test procedures change. Always check your state’s transport website before relying on a rule.' },
      { q: 'Can I share it?', a: 'The standard licence covers your own household. Please don’t share or upload the files.' },
    ];
  }
  const scoring: Record<string, QA> = {
    nsw: {
      q: 'How is the NSW driving test scored?',
      a: 'To pass, a learner needs 90% or more and no fail items. A fail item means a fail, however high the score, but the test continues. Only an immediate fail, such as obviously dangerous driving, ends the test on the spot. The kit explains all 19 fail items and shows a worked example where 91.7% still fails.',
    },
    vic: {
      q: 'How is the VicRoads drive test assessed?',
      a: 'The Victorian test tracks critical errors and immediate termination errors. Too many critical errors end the test, and an immediate termination error ends it on the spot. The kit illustrates both and includes a worked example where three small critical errors end a test.',
    },
  };
  return [
    {
      q: `Is this the real ${st.short} driving test?`,
      a: `No. It’s an independent practice resource, built on the published ${st.short} test standards. It isn’t affiliated with or endorsed by any state road authority, and a mock result doesn’t guarantee a test result.`,
    },
    ...(scoring[p.state] ? [scoring[p.state]] : []),
    {
      q: 'Who runs the mock test?',
      a: 'Any supervisor with a full licence, usually a parent. Your learner drives as they would on any supervised practice drive, with L plates and their usual learner conditions. The guided score sheet and examiner script tell you what to check and what to say.',
    },
    {
      q: 'Do I need to print it?',
      a: 'Yes, the score sheets are made to print. Print them as many times as you need for your own household, so you can run a mock every few weeks and track progress.',
    },
    {
      q: 'How do I get the kit after I pay?',
      a: 'It’s sold and delivered through Whop, our secure checkout. Your PDF is delivered electronically after payment, usually straight away.',
    },
  ];
}
