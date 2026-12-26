'use client';
import { memo, useId, type CSSProperties } from 'react';
import { LANTERN_COLORS, normalizeLanternColor, type LanternColor } from '@/lib/lantern-colors';
import './paper-lantern.css';

const PaperLantern = memo(function PaperLantern({ index, color }: { index: number; color?: LanternColor }) {
  const id = useId().replace(/:/g, '');
  const seed = index >>> 0;
  const colorId = normalizeLanternColor(color);
  const palette = LANTERN_COLORS[colorId];
  const festive = colorId === 'christmas';
  const flicker = {
    '--flicker-duration': `${2.85 + seed % 11 * .13}s`,
    '--flicker-delay': `${-(seed % 101) * .139}s`,
    '--flame-duration': `${1.55 + seed % 7 * .11}s`,
  } as CSSProperties;
  return <svg className={`sky-paper-lantern${festive ? ' is-christmas' : ''}`} data-testid="paper-lantern" data-lantern-color={colorId} style={flicker} viewBox="0 0 120 150" aria-hidden="true">
    <defs>
      <linearGradient id={`paper-${id}`} x1="0" y1="0" x2=".9" y2="1"><stop stopColor={palette.paper[0]}/><stop offset=".24" stopColor={palette.paper[1]}/><stop offset=".58" stopColor={palette.paper[2]}/><stop offset="1" stopColor={palette.paper[3]}/></linearGradient>
      <radialGradient id={`fire-${id}`} cx=".5" cy=".7" r=".81"><stop stopColor={palette.light[0]}/><stop offset=".42" stopColor={palette.light[1]}/><stop offset=".8" stopColor={palette.light[2]} stopOpacity=".72"/><stop offset="1" stopColor={palette.light[3]} stopOpacity=".3"/></radialGradient>
      <radialGradient id={`ember-${id}`}><stop stopColor="#fff1ac" stopOpacity=".95"/><stop offset=".45" stopColor="#ffc16a" stopOpacity=".6"/><stop offset="1" stopColor="#f39a40" stopOpacity="0"/></radialGradient>
      <linearGradient id={`flame-${id}`} x1="0" y1="1" x2=".35" y2="0"><stop stopColor="#fffce3"/><stop offset=".42" stopColor="#fff1ac"/><stop offset="1" stopColor="#ffa547"/></linearGradient>
      <linearGradient id={`shade-${id}`}><stop stopColor={palette.shade} stopOpacity=".42"/><stop offset=".26" stopColor="#875327" stopOpacity="0"/><stop offset=".72" stopColor="#fff8d8" stopOpacity=".17"/><stop offset="1" stopColor={palette.shade} stopOpacity=".48"/></linearGradient>
      <radialGradient id={`glow-${id}`}><stop stopColor={palette.halo} stopOpacity=".55"/><stop offset=".42" stopColor={palette.halo} stopOpacity=".35"/><stop offset=".73" stopColor={palette.halo} stopOpacity=".18"/><stop offset="1" stopColor={palette.halo} stopOpacity="0"/></radialGradient>
      {festive && <linearGradient id={`foil-${id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff4cf"/><stop offset=".5" stopColor="#e5be6d"/><stop offset="1" stopColor="#fff0be"/></linearGradient>}
    </defs>
    <ellipse className="lantern-aura" cx="60" cy="69" rx="51" ry="59" fill={`url(#glow-${id})`} opacity={festive ? '.28' : '.2'}/>
    <path className="sky-lantern-paper" d="M29 19Q59 6 91 19C99 41 99 78 86 107Q60 119 34 107C21 79 21 43 29 19Z" fill={`url(#paper-${id})`}/>
    <path d="M29 19Q59 6 91 19C99 41 99 78 86 107Q60 119 34 107C21 79 21 43 29 19Z" className="lantern-firelight" fill={`url(#fire-${id})`}/>
    <path d="M29 19Q59 6 91 19C99 41 99 78 86 107Q60 119 34 107C21 79 21 43 29 19Z" fill={`url(#shade-${id})`}/>
    <path d="M30 19Q59 30 90 19M34 106Q60 95 86 106M43 16C35 43 38 83 46 111M59 14C56 43 57 87 59 114M76 15C82 41 80 84 73 111M25 44Q61 56 96 44M26 72Q59 84 94 72" fill="none" stroke={palette.rib} strokeOpacity={festive ? '.55' : '.37'} strokeWidth={festive ? '.86' : '.72'}/>
    {festive && <g className="lantern-christmas-filigree" fill="none" stroke={`url(#foil-${id})`} strokeLinecap="round">
      {/* Champagne-gold top & bottom filigree collar bands */}
      <path d="M28 24Q60 35 92 24" strokeWidth="1.25" strokeOpacity=".86"/>
      <path d="M27 28Q60 39 93 28" strokeWidth=".65" strokeOpacity=".58" strokeDasharray="2.2 2.4"/>
      <path d="M33 101Q60 112 87 101" strokeWidth="1.25" strokeOpacity=".82"/>
      {/* Central 6-pointed golden snowflake emblem */}
      <g className="lantern-snowflake" transform="translate(60 58)">
        <path d="M0 -11V11M-9.5 -5.5L9.5 5.5M-9.5 5.5L9.5 -5.5" strokeWidth="1.15" strokeOpacity=".88"/>
        <path d="M-2.2 -8L0 -6.2L2.2 -8M-2.2 8L0 6.2L2.2 8M-8 -2.1L-5.4 -3.1L-5.9 -5.8M8 2.1L5.4 3.1L5.9 5.8M-8 2.1L-5.4 3.1L-5.9 5.8M8 -2.1L5.4 -3.1L5.9 -5.8" strokeWidth=".85" strokeOpacity=".78"/>
        <circle cx="0" cy="0" r="2.1" fill="#fff4cf" fillOpacity=".82" stroke="none"/>
      </g>
      {/* Flanking mini winter stars */}
      <path d="M39 67V73M36 70H42M81 64V70M78 67H84" strokeWidth=".9" strokeOpacity=".72"/>
      <circle cx="46" cy="44" r="1.2" fill="#fff4cf" fillOpacity=".7" stroke="none"/>
      <circle cx="75" cy="46" r="1.1" fill="#fff4cf" fillOpacity=".68" stroke="none"/>
      <circle cx="48" cy="84" r="1" fill="#ffe6a8" fillOpacity=".62" stroke="none"/>
      <circle cx="73" cy="83" r="1.1" fill="#ffe6a8" fillOpacity=".65" stroke="none"/>
      {/* Top pine-star finial */}
      <path d="M60 8.5V15.5M56.5 12H63.5" strokeWidth="1.1" strokeOpacity=".9"/>
      <circle cx="60" cy="12" r="1.5" fill="#fff6d6" stroke="none"/>
    </g>}
    <path d="M31 22C25 47 28 80 37 100" fill="none" stroke="#fff0c9" strokeOpacity=".43" strokeWidth="1.1"/>
    <ellipse cx="60" cy="108" rx="25" ry="6.5" fill={festive ? '#562124' : '#4a2b1c'} opacity=".82"/>
    <ellipse cx="60" cy="108" rx="19" ry="4" fill={festive ? '#f2c777' : '#e6aa64'} opacity=".8"/>
    <ellipse className="sky-lantern-ember" cx="60" cy="103" rx="27" ry="20" fill={`url(#ember-${id})`}/>
    <path className="sky-lantern-flame-side sky-lantern-flame-left" d="M54 109C45 105 45 98 49 91C48 98 55 98 56 103C57 105 57 108 54 109Z" fill="#ffc66d"/>
    <path className="sky-lantern-flame-side sky-lantern-flame-right" d="M64 110C72 108 77 101 70 87C71 98 63 98 63 104C62 107 62 109 64 110Z" fill="#ffd387"/>
    <path className="sky-lantern-flame" d="M55 110C44 103 51 94 58 86C62 81 61 77 60 74C72 86 59 92 65 99C69 103 68 109 64 112Q60 114 55 110Z" fill={`url(#flame-${id})`}/>
    <path className="sky-lantern-flame-core" d="M57 111C53 106 58 101 59 95C64 101 61 104 64 107C66 112 60 114 57 111Z" fill="#fffbe0"/>
    <path d="M38 108L59 119L83 108M60 114L60 123" stroke={festive ? '#e2bb6e' : '#bc9d72'} strokeWidth=".95" fill="none" opacity={festive ? '.85' : '.65'}/>
    {festive && <g className="lantern-christmas-tassel">
      <circle cx="60" cy="123.5" r="2.2" fill="#e5be6d"/>
      <path d="M60 125.5L57.5 136M60 125.5V138M60 125.5L62.5 136" stroke="#c84c52" strokeWidth="1.2" strokeLinecap="round" opacity=".9"/>
      <path d="M59.2 126.5L58.4 134M60.8 126.5L61.6 134" stroke="#f0cd80" strokeWidth=".7" strokeLinecap="round" opacity=".75"/>
    </g>}
    {!festive && index % 3 === 1 && <path d="M37 109Q37 124 42 131" stroke="#d6b385" strokeWidth=".8" fill="none" opacity=".55"/>}
  </svg>;
});

export default PaperLantern;
