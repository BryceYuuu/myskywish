'use client';
import type { CSSProperties } from 'react';
import { Check, Snowflake } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import { LANTERN_COLORS, LANTERN_COLOR_IDS, type LanternColor } from '@/lib/lantern-colors';
import PaperLantern from '../globe/paper-lantern';
import './lantern-color-picker.css';

export default function LanternColorPicker({ value, onChange, disabled }: { value: LanternColor; onChange: (value: LanternColor) => void; disabled?: boolean }) {
  const { t } = useLocale();
  const current = LANTERN_COLORS[value];
  return <fieldset className="lantern-color-picker" disabled={disabled}>
    <legend className="sr-only">{t('灯的颜色')}</legend>
    <div className="lantern-color-caption" aria-hidden="true"><span>{t('灯的颜色')}</span><small>{t(current.label)}</small></div>
    <div className="lantern-color-options">{LANTERN_COLOR_IDS.map(color => {
      const meta = LANTERN_COLORS[color];
      const selected = value === color;
      return <label key={color} className={`lantern-color-option${meta.seasonal ? ' is-seasonal' : ''}`} title={t(meta.label)} style={{ '--paper-swatch': meta.swatch } as CSSProperties}>
        <input type="radio" name="lantern-color" value={color} checked={selected} onChange={() => onChange(color)} aria-label={t(meta.label)}/>
        <span aria-hidden="true">{selected ? <Check size={13} strokeWidth={2.2}/> : meta.seasonal ? <Snowflake size={12} strokeWidth={2}/> : null}</span>
      </label>;
    })}</div>
    <div className="lantern-color-preview" data-testid="lantern-color-preview" role="img" aria-label={t('{color}灯笼预览', { color: t(current.label) })}><PaperLantern index={0} color={value}/></div>
  </fieldset>;
}
