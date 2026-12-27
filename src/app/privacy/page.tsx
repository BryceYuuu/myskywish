import type { Metadata } from 'next';
import PrivacyContent from './policy-content';

export const metadata: Metadata = {
  title: '隐私说明',
  description: '了解匿名身份、公开内容、联系邮箱与数据处理边界。',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
