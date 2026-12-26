'use client';
import { useLocale } from '@/lib/i18n';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { TYPE_SHORT, type Idea } from '@/lib/types';
export function IdeaCard({ idea, onClick }: {idea:Idea;onClick:()=>void}) {
  const { t, locale, localizeType, localizeTag, localizeProgress, localizePlace, formatDate } = useLocale();
  return <button className="idea-card" onClick={onClick}>
    <span className="idea-card-head"><span className={`type-label type-${idea.type}`}>{localizeType(idea.type)}</span>{idea.example&&<span className="example-label">{t("示例")}</span>}</span>
    <p className="wish-excerpt">{idea.body}</p>
    <span className="idea-card-bottom"><span><MapPin size={13}/>{idea.location?localizePlace(idea.location):t('世界的某个角落')}</span><ArrowUpRight size={17}/></span>
  </button>;
}
