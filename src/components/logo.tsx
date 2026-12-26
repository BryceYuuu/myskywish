'use client';
import { useId } from 'react';

/** 灯夜 mark: a paper sky lantern held inside a tilted planetary ring; the flame flickers via CSS. */
export function LanternMark({ size = 30 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return <svg className="lantern-mark" width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`mark-paper-${id}`} x1="13" y1="7" x2="27" y2="29" gradientUnits="userSpaceOnUse"><stop stopColor="#fff1cf"/><stop offset=".55" stopColor="#ffc872"/><stop offset="1" stopColor="#d9792f"/></linearGradient>
      <radialGradient id={`mark-glow-${id}`} cx="20" cy="22" r="15" gradientUnits="userSpaceOnUse"><stop stopColor="#ffc872" stopOpacity=".55"/><stop offset="1" stopColor="#ffc872" stopOpacity="0"/></radialGradient>
    </defs>
    <circle className="lantern-mark-glow" cx="20" cy="21" r="15" fill={`url(#mark-glow-${id})`}/>
    {/* Back half of the ring passes behind the lantern */}
    <path className="lantern-mark-ring" d="M5.2 23.6C3.7 20.4 10.4 16.6 20 15.6s16.9.9 15.2 4.4" stroke="#b9c7ff" strokeOpacity=".45" strokeWidth="1.1" strokeLinecap="round"/>
    <path d="M14 8.6C17.7 6.8 22.3 6.8 26 8.6C27.6 13.7 27.4 21.4 25.4 27.2C22 28.6 18 28.6 14.6 27.2C12.6 21.4 12.4 13.7 14 8.6Z" fill={`url(#mark-paper-${id})`}/>
    <path d="M14 8.6C17.7 10.2 22.3 10.2 26 8.6M17.4 7.6C16.4 13.4 16.6 21.6 17.8 28M22.6 7.6C23.6 13.4 23.4 21.6 22.2 28" stroke="#8a4a1c" strokeOpacity=".32" strokeWidth=".8"/>
    <path className="lantern-mark-flame" d="M20 21.2C18.4 23.2 18.6 25.3 20 25.3S21.6 23.2 20 21.2Z" fill="#fffbe8"/>
    {/* Front half of the ring crosses in front of the lantern */}
    <path className="lantern-mark-ring" d="M35.2 20C36.6 23.3 29.6 27.1 20 28.1S3.6 27.2 5.2 23.6" stroke="#ffe2a8" strokeOpacity=".85" strokeWidth="1.3" strokeLinecap="round"/>
    <circle className="lantern-mark-moon" cx="34.6" cy="17.6" r="1.4" fill="#fff4dc"/>
  </svg>;
}
