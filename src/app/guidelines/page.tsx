import type { Metadata } from 'next';
import GuidelinesContent from './policy-content';

export const metadata: Metadata = {
  title: '社区规则',
  description: '让普通人的梦想、创意和需求被认真看见。',
  alternates: { canonical: '/guidelines' },
};

export default function GuidelinesPage() {
  return <GuidelinesContent />;
}
