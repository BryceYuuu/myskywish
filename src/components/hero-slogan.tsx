'use client';
import type { CSSProperties } from 'react';

/** Splits a line for the ink reveal: one span per character for CJK, per word for Latin scripts. */
function reveal(text: string, offset: number) {
  const parts = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text) ? Array.from(text) : text.split(/(\s+)/);
  let index = offset;
  return parts.map((part, key) => /^\s+$/.test(part) ? part : <span key={key} className="hero-char" style={{ '--i': index++ } as CSSProperties}>{part}</span>);
}

const EMBERS = [0, 1, 2, 3, 4, 5, 6];

export default function HeroSlogan({ label, opening, before, light, after }: { label: string; opening: string; before: string; light: string; after?: string }) {
  const openingLength = Array.from(opening).length;
  return <h1 className="hero-slogan" aria-label={label}>
    <span className="hero-slogan-line hero-slogan-opening">{reveal(opening, 0)}</span>
    <span className="hero-slogan-line hero-slogan-ending">
      <span className="hero-slogan-context">{reveal(before, openingLength)}</span>
      <span className="hero-slogan-light">
        <span className="hero-slogan-text">{light}</span>
        <span className="hero-embers" aria-hidden="true">{EMBERS.map(index => <i key={index} style={{ '--e': index } as CSSProperties}/>)}</span>
        <span className="hero-slogan-orbit" aria-hidden="true"><i/></span>
      </span>
      {after && <span className="hero-slogan-context">{reveal(after, openingLength + Array.from(before).length)}</span>}
    </span>
  </h1>;
}
