'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Languages, Snowflake } from 'lucide-react';
import { LOCALES, useLocale, type Locale } from '@/lib/i18n';
import { fetchStaticAsset } from '@/lib/static-asset';
import { isSetForCity, type Greeting } from '@/lib/holiday/greetings';
import Modal from './modal';
import './holiday-lanterns.css';

const empty: Greeting[] = [];
const copy = {
  'zh-CN': ['圣诞寄语', '灵感星球', '原文', '译文', '上一盏', '下一盏', '3 盏圣诞灯', '阅读祝福'],
  'zh-TW': ['聖誕寄語', '靈感星球', '原文', '譯文', '上一盞', '下一盞', '3 盞聖誕燈', '閱讀祝福'],
  en: ['Christmas wishes', 'MySkyWish', 'Original', 'Translation', 'Previous lantern', 'Next lantern', '3 Christmas lanterns', 'Read greeting'],
  ja: ['クリスマスの願い', 'MySkyWish', '原文', '翻訳', '前の灯り', '次の灯り', '3 つのクリスマス灯', 'メッセージを読む'],
};
const languageNames: Record<Locale, string> = { 'zh-CN': '简体中文', 'zh-TW': '繁體中文', en: 'English', ja: '日本語' };

export function useHolidayLanterns(city?: string) {
  const { locale } = useLocale();
  const [loaded, setLoaded] = useState<{ city: string; cards: Greeting[] }>();
  const [opened, open] = useState<string>();
  useEffect(() => {
    if (!city) return;
    const controller = new AbortController();
    fetchStaticAsset(`/holiday/${encodeURIComponent(city)}`, async response => {
      const cards: unknown = await response.json();
      if (!isSetForCity(cards, city)) throw new Error('Invalid greeting data');
      return cards;
    }, {signal: controller.signal}).then(cards => {
      if (!controller.signal.aborted) setLoaded({city, cards});
    }).catch(() => { /* User lanterns and scenery remain usable during network failures. */ });
    return () => controller.abort();
  }, [city]);
  useEffect(() => { open(undefined); }, [city]);
  const cards = loaded?.city === city ? loaded?.cards ?? empty : empty;
  // Hover, touch previews and accessible names use the current UI language.
  // Only the explicit original/translation reader receives the unmodified source.
  const previews = useMemo(() => cards.map(card => ({
    id: card.id, language: locale, body: card.translations[locale], lanternColor: card.lanternColor,
  })), [cards, locale]);
  const current = cards.find(card => card.id === opened);
  const [title, , , , , , count, read] = copy[locale];
  const caption = cards.length ? <button type="button" className="noel-link" onClick={() => open(cards[0].id)}
    onPointerDown={e => e.stopPropagation()} aria-haspopup="dialog"><Snowflake size={13} aria-hidden/>{count}<ChevronRight size={12} aria-hidden/></button> : null;
  return {cards, previews, open, current, caption, title, read};
}

export function GreetingDialog({ city, cards, current, open }: {
  city: string; cards: Greeting[]; current: Greeting; open: (id?: string) => void;
}) {
  const { locale } = useLocale();
  const [title, signature, original, translation, prev, next] = copy[locale];
  const [target, setTarget] = useState<Locale>(locale);
  const [source, setSource] = useState(false);
  const index = cards.indexOf(current);
  const translated = !source && target !== current.language;
  const originalName = new Intl.DisplayNames([locale], {type: 'language'}).of(current.language);
  const focus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    focus.current = document.querySelector<HTMLElement>(`[data-idea-id="${CSS.escape(current.id)}"]`);
  }, [current.id]);
  return <Modal portal returnFocusRef={focus} title={title} visibleTitle={<><Snowflake size={16} aria-hidden/>{title}</>}
    className="noel-card" backdropClassName="noel-veil" panelTestId="greeting-dialog" onClose={() => open()}>
    <div className="noel-place"><span>{city}</span><i aria-hidden/> {signature}</div>
    <div aria-live="polite" aria-atomic="true" className="noel-message">
      <p key={current.id} dir="auto" lang={translated ? target : current.language}
        data-view={translated ? 'translated' : 'original'}>{translated ? current.translations[target] : current.body}</p>
    </div>
    <div className="noel-langs">
      <button type="button" aria-pressed={!translated} onClick={() => setSource(true)}>{original} · {originalName}</button>
      <label data-active={translated}><Languages size={15} aria-hidden/>{translation}{translated && ' · '+languageNames[target]}
        <select aria-label={translation} value={translated ? target : ''} onChange={event => {
          setTarget(event.currentTarget.value as Locale); setSource(false);
        }}>
          <option disabled value="">{translation}</option>
          {LOCALES.filter(lang => lang !== current.language).map(lang => <option key={lang} value={lang}>{languageNames[lang]}</option>)}
        </select>
      </label>
    </div>
    <div className="noel-pages">
      <button type="button" aria-label={prev} onClick={() => open(cards[(index + cards.length - 1) % cards.length].id)}><ChevronLeft size={18}/></button>
      <span dir="ltr">{index + 1} <i>/</i> {cards.length}</span>
      <button type="button" aria-label={next} onClick={() => open(cards[(index + 1) % cards.length].id)}><ChevronRight size={18}/></button>
    </div>
  </Modal>;
}
