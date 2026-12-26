'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { nightPoster } from '@/lib/city-continents';

// Native lazy loading alone can request several screens of posters on a slow connection.
// A single observer also respects clipping inside the scrollable tour modal.
let observer: IntersectionObserver | undefined;
const pending = new WeakMap<Element, () => void>();

export default function CityPoster({ id, firstRow, drawer = false }: {
  id: string; firstRow: boolean; drawer?: boolean;
}) {
  const placeholder = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(firstRow);
  const [original, setOriginal] = useState(false);
  useEffect(() => {
    const target = placeholder.current;
    if (!target || visible) return;
    if (firstRow || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) pending.get(entry.target)?.();
    }, { rootMargin: '220px 0px' });
    pending.set(target, () => setVisible(true));
    observer.observe(target);
    return () => {
      observer?.unobserve(target);
      pending.delete(target);
    };
  }, [firstRow, visible]);

  if (!visible) return <span ref={placeholder} aria-hidden="true" style={{ position: 'absolute', inset: 0 }} />;
  return <Image src={nightPoster(id)} width={600} height={366} alt=""
    sizes={drawer
      ? '(max-width: 767px) calc(100vw - 72px), (max-width: 980px) 45vw, 300px'
      : '(max-width: 720px) 48vw, (max-width: 990px) 32vw, (max-width: 1220px) 24vw, 276px'}
    unoptimized={original} onError={() => setOriginal(true)} />;
}
