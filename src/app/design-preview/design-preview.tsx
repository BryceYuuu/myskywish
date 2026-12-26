'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Bookmark, Check, Flame, Globe, Layers, Mail, Map as MapIcon, MapPin, MessageCircle, Moon, RotateCcw, Search, Sparkles, Users, Volume2, Wind } from 'lucide-react';
import { LANTERN_COLOR_IDS, LANTERN_COLORS, type LanternColor } from '@/lib/lantern-colors';
import '@/components/night-theme.css';
import './design-preview.css';

const Lantern3D = dynamic(() => import('@/components/lantern/lantern-3d'), { ssr: false, loading: () => <div className="dp-lantern-loading" /> });

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(q.matches); update();
    q.addEventListener('change', update); return () => q.removeEventListener('change', update);
  }, []);
  return reduced;
}

const NIGHT = [
  ['--night-1', '#070B18', '夜幕', '页面底色'],
  ['--night-3', '#141B3A', '深靛', '面板、浮层'],
  ['--flame', '#FFC872', '灯火', '只给灯与主按钮'],
  ['--paper', '#F3E3C3', '宣纸', '书写与阅读'],
  ['--moon', '#B9C7FF', '月光', '链接、焦点、次要强调'],
  ['--ink-2', '#C7C2D6', '星尘', '正文文字'],
] as const;

function Section({ id, index, title, note, children }: { id: string; index: string; title: string; note: string; children: React.ReactNode }) {
  return <section className="dp-section" id={id}>
    <header className="dp-section-head"><span className="dp-index">{index}</span><h2>{title}</h2><p>{note}</p></header>
    {children}
  </section>;
}

function ColorPicker({ value, onChange }: { value: LanternColor; onChange: (c: LanternColor) => void }) {
  return <div className="dp-colors" role="radiogroup" aria-label="灯的颜色">
    {LANTERN_COLOR_IDS.map(id => <button key={id} type="button" role="radio" aria-checked={value === id} aria-label={LANTERN_COLORS[id].label}
      className="dp-color" style={{ '--swatch': LANTERN_COLORS[id].light[1], '--swatch-deep': LANTERN_COLORS[id].paper[1] } as CSSProperties}
      onClick={() => onChange(id)}><span /></button>)}
    <span className="dp-color-name">{LANTERN_COLORS[value].label}</span>
  </div>;
}

/* ---------- 06 放飞仪式 ---------- */
type Stage = 'write' | 'launch' | 'done';
function Ceremony({ reduced }: { reduced: boolean }) {
  const [text, setText] = useState('');
  const [color, setColor] = useState<LanternColor>('amber');
  const [stage, setStage] = useState<Stage>('write');
  const [hold, setHold] = useState(0);
  const raf = useRef(0), started = useRef(0);
  const chars = [...text.trim()].length;
  const ready = chars >= 5;
  const lit = stage !== 'write' ? 1 : ready ? .55 + Math.min(hold, 1) * .45 : .04 + chars / 5 * .3;

  const stop = useCallback(() => { cancelAnimationFrame(raf.current); started.current = 0; setHold(h => h >= 1 ? h : 0); }, []);
  const start = useCallback(() => {
    if (!ready || stage !== 'write') return;
    started.current = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - started.current) / 850);
      setHold(p);
      if (p >= 1) { setStage('launch'); navigator.vibrate?.(18); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [ready, stage]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const reset = () => { setText(''); setHold(0); setStage('write'); };

  return <div className={`dp-ceremony is-${stage}`}>
    <div className="dp-ceremony-sky">
      <Lantern3D className="dp-ceremony-lantern" color={color} lit={lit} launching={stage !== 'write'} onLaunched={() => setStage('done')} ambient={stage === 'write' ? 0 : 40} reducedMotion={reduced} />
      <div className={`dp-ceremony-done ${stage === 'done' ? 'show' : ''}`} aria-live="polite">
        {stage === 'done' && <>
          <Sparkles size={18} />
          <p className="dp-done-title">你的灯已经升空</p>
          <p className="dp-done-note">审核通过后，会出现在杭州的夜空里，被路过的人看见。</p>
          <button type="button" className="btn btn-glass" onClick={reset}><RotateCcw size={16} />再写一盏</button>
        </>}
      </div>
    </div>
    <div className="dp-letter m-paper" aria-hidden={stage !== 'write'}>
      <div className="dp-letter-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true">梦想</button><button type="button" role="tab" aria-selected="false">创意</button><button type="button" role="tab" aria-selected="false">需求</button>
      </div>
      <textarea value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder="一直想做的那件事，是什么？" aria-label="写下愿望" disabled={stage !== 'write'} />
      <div className="dp-wick" aria-live="polite">
        <span className="dp-wick-bar"><i style={{ width: `${Math.min(chars / 5, 1) * 100}%` }} /></span>
        <span>{ready ? '灯芯已经准备好了' : `再写 ${5 - chars} 个字，灯芯就能点燃`}</span>
      </div>
      <div className="dp-letter-row"><span className="dp-label">纸色</span><ColorPicker value={color} onChange={setColor} /></div>
      <details className="dp-letter-more"><summary>更多选项 · 领域、邮件提醒、社区约定</summary>
        <div className="dp-letter-more-body">
          <span className="dp-chip-paper">生活</span><span className="dp-chip-paper"><MapPin size={13} />按网络位置放飞</span>
          <label><input type="checkbox" /> 有新回应时用邮件提醒我</label>
          <label><input type="checkbox" defaultChecked /> 同意按社区规则审核后公开</label>
        </div>
      </details>
      <button type="button" className="dp-ignite" disabled={!ready || stage !== 'write'} style={{ '--hold': hold } as CSSProperties}
        onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }} onKeyUp={stop}>
        <span className="dp-ignite-ring" /><Flame size={18} />{hold > 0 && hold < 1 ? '正在点燃…' : '长按点燃'}
      </button>
      <p className="dp-demo-note">设计演示 · 不会真的发布</p>
    </div>
  </div>;
}

/* ---------- 07 地球上的灯 ---------- */
const CITIES = [
  { name: '杭州', lng: 120.2, lat: 30.3, n: 36, text: '想在西湖边开一家只卖旧书和热茶的小店，晚上十点才打烊。', color: 'amber' as LanternColor },
  { name: '上海', lng: 121.5, lat: 31.2, n: 8, text: '希望地铁换乘通道能标出步行时间。', color: 'mist' as LanternColor },
  { name: '北京', lng: 116.4, lat: 39.9, n: 6, text: '想找人一起在胡同里做一张手绘的老店地图。', color: 'rose' as LanternColor },
  { name: '东京', lng: 139.7, lat: 35.7, n: 8, text: '想学会一首完整的三味线曲子。', color: 'lilac' as LanternColor },
  { name: '首尔', lng: 127, lat: 37.5, n: 3, text: '希望字幕能标记专业词。', color: 'sage' as LanternColor },
  { name: '广州', lng: 113.3, lat: 23.1, n: 4, text: '天桥上有台阶却没电梯，希望路线能提醒。', color: 'amber' as LanternColor },
  { name: '台北', lng: 121.5, lat: 25, n: 2, text: '想办一场深夜的屋顶音乐会。', color: 'rose' as LanternColor },
  { name: '成都', lng: 104, lat: 30.6, n: 5, text: '想把奶奶的菜谱整理成一本书。', color: 'amber' as LanternColor },
  { name: '曼谷', lng: 100.5, lat: 13.7, n: 2, text: '想在雨季来临前学会游泳。', color: 'mist' as LanternColor },
];
const CENTER = { lng: 118, lat: 28 };
function GlobeLanterns() {
  const [mode, setMode] = useState<'now' | 'next'>('next');
  const [hover, setHover] = useState<number | null>(0);
  const pos = (lng: number, lat: number) => ({ left: `${(lng + 180) / 360 * 100}%`, top: `${(90 - lat) / 180 * 100}%` });
  return <div className="dp-earth-wrap">
    <div className="dp-seg" role="tablist" aria-label="对比">
      <button type="button" role="tab" aria-selected={mode === 'now'} onClick={() => setMode('now')}>现状</button>
      <button type="button" role="tab" aria-selected={mode === 'next'} onClick={() => setMode('next')}>升级</button>
    </div>
    <div className={`dp-earth is-${mode}`}>
      <div className="dp-earth-world" style={{ '--x': (CENTER.lng + 180) / 360, '--y': (90 - CENTER.lat) / 180 } as CSSProperties}>
        <div className="dp-earth-night" />
        <div className="dp-earth-clouds" />
        {CITIES.map((c, i) => mode === 'now'
          ? <span key={c.name} className="dp-dot" style={{ ...pos(c.lng, c.lat), '--r': Math.min(1 + c.n / 14, 2.6) } as CSSProperties}>{c.n > 1 && <b>{c.n}</b>}</span>
          : <button type="button" key={c.name} className={`dp-glow ${hover === i ? 'active' : ''}`} style={{ ...pos(c.lng, c.lat), '--n': Math.min(c.n, 14), '--halo': LANTERN_COLORS[c.color].halo, '--delay': `${-i * .7}s` } as CSSProperties}
              onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} aria-label={`${c.name} ${c.n} 盏灯`}>
              {Array.from({ length: Math.min(c.n, 7) }, (_, k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}
            </button>)}
      </div>
      <div className="dp-earth-vignette" />
      {mode === 'next' && hover !== null && <div className="dp-peek m-paper" role="status">
        <span className="dp-peek-meta"><span className="dp-peek-dot" style={{ background: LANTERN_COLORS[CITIES[hover].color].light[1] }} />{CITIES[hover].name} · {CITIES[hover].n} 盏灯</span>
        <p>{CITIES[hover].text}</p>
        <span className="dp-peek-cta">靠近看看 →</span>
      </div>}
    </div>
    <ul className="dp-bullets">
      <li><b>光雾代替圆点</b>：灯群是一团呼吸的暖光，数量越多越亮，数字只在悬停时出现。</li>
      <li><b>地球增强</b>：暗面城市夜光、漂移云层、大气边缘光（此处为静态示意，正式版在地图画布中实时渲染）。</li>
      <li><b>悬停即预览</b>：不点击就能读到一句愿望，点击再靠近城市。</li>
    </ul>
  </div>;
}

/* ---------- 08 浮城 ---------- */
function CityGrade() {
  const [split, setSplit] = useState(52);
  return <div className="dp-city">
    <div className="dp-city-stage">
      <div className="dp-city-layer dp-city-now">
        <div className="dp-city-daysky" />
        <img src="/assets/scenery/beijing-cloud-bank.webp" alt="" className="dp-city-cloud-back" />
        <img src="/assets/cities/beijing-day.webp" alt="" className="dp-city-img" />
      </div>
      <div className="dp-city-layer dp-city-next" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
        <div className="dp-city-dusk" />
        <div className="dp-city-stars" />
        <div className="dp-city-moon" />
        <img src="/assets/scenery/beijing-cloud-bank.webp" alt="" className="dp-city-cloud-back tinted" />
        {[0, 1, 2, 3, 4, 5].map(i => <span key={`b${i}`} className="dp-city-lantern far" style={{ '--i': i } as CSSProperties} />)}
        <img src="/assets/cities/beijing.webp" alt="" className="dp-city-img graded" />
        <img src="/assets/cities/beijing.webp" alt="" className="dp-city-img bloom" />
        {[0, 1, 2, 3].map(i => <span key={`f${i}`} className="dp-city-lantern near" style={{ '--i': i } as CSSProperties} />)}
        <img src="/assets/scenery/beijing-cloud-bank.webp" alt="" className="dp-city-cloud-front" />
      </div>
      <div className="dp-city-handle" style={{ left: `${split}%` }}><span>现状 ｜ 升级</span></div>
      <input className="dp-city-range" type="range" min={0} max={100} value={split} onChange={e => setSplit(+e.target.value)} aria-label="拖动对比现状与升级" />
    </div>
    <ul className="dp-bullets">
      <li><b>默认暮色</b>：统一为“暮色 + 灯火”时段，白天版保留为可选。</li>
      <li><b>统一调色与泛光</b>：同一套色调参数作用于 48 城，窗户与灯带获得柔和泛光（路线 A，不重绘素材）。</li>
      <li><b>分层景深</b>：天空 → 星月 → 远云 → 远灯 → 城岛 → 近灯 → 前云，灯可以被云遮挡、从云后升起。</li>
    </ul>
  </div>;
}

/* ---------- 09 页面样例 ---------- */
const RANK = [
  { t: '地图上只显示几百米，实际却有台阶、窄门和没有电梯的天桥。希望路线能记录这些小障碍。', c: '广州', n: 13, color: 'amber' as LanternColor, d: '+5' },
  { t: '有时候线上会议的字幕总把专业词识别错，希望能标记疑问，结束后一起回看。', c: '首尔', n: 13, color: 'mist' as LanternColor, d: '+3' },
  { t: '附近有一个共享冰箱，但大家不知道里面有什么。想做一个不用注册的小清单。', c: '纽约', n: 12, color: 'sage' as LanternColor, d: '+4' },
  { t: '每个城市的垃圾分类规则都不一样，希望拍一下包装就能知道怎么扔。', c: '东京', n: 11, color: 'lilac' as LanternColor, d: '+2' },
  { t: '想在周末组织一次给老人拍证件照的小活动。', c: '杭州', n: 9, color: 'rose' as LanternColor, d: '+2' },
];
function Ranking() {
  return <div className="dp-rank">
    <div className="dp-rank-head"><h3>今夜最亮</h3><span>10月20日 · 北京时间 · 每晚零点重新点亮</span></div>
    <div className="dp-rank-top">
      {RANK.slice(0, 3).map((r, i) => <article key={i} className={`dp-rank-card m-glass rank-${i + 1}`} style={{ '--halo': LANTERN_COLORS[r.color].halo, '--paper': LANTERN_COLORS[r.color].light[1] } as CSSProperties}>
        <div className="dp-rank-lamp"><span /></div>
        <span className="dp-rank-no">{['一', '二', '三'][i]}</span>
        <p>{r.t}</p>
        <footer><span><MapPin size={13} />{r.c}</span><span className="dp-rank-heat"><Flame size={13} />{r.n}<em>{r.d}</em></span></footer>
      </article>)}
    </div>
    <ol className="dp-rank-list" start={4}>
      {RANK.slice(3).map((r, i) => <li key={i}>
        <span className="dp-rank-n">{i + 4}</span>
        <span className="dp-rank-mini" style={{ '--paper': LANTERN_COLORS[r.color].light[1] } as CSSProperties} />
        <p>{r.t}</p><span className="dp-rank-city">{r.c}</span><span className="dp-rank-heat"><Flame size={13} />{r.n}</span>
      </li>)}
    </ol>
  </div>;
}

function MyLanterns() {
  const items = [
    { s: 'pending', t: '想在西湖边开一家旧书店', label: '等待点燃 · 审核中' },
    { s: 'lit', t: '想把奶奶的菜谱整理成书', label: '正在夜空中 · 23 人看过' },
    { s: 'letter', t: '想学会一首三味线曲子', label: '收到 2 封回信' },
  ];
  return <div className="dp-my">
    <div className="dp-my-line" />
    {items.map(it => <figure key={it.s} className={`dp-hang is-${it.s}`}>
      <span className="dp-hang-string" /><span className="dp-hang-lamp"><i /></span>
      {it.s === 'letter' && <span className="dp-hang-letter"><Mail size={12} /></span>}
      <figcaption><b>{it.t}</b><span>{it.label}</span></figcaption>
    </figure>)}
    <div className="dp-my-empty m-glass">
      <span className="dp-hang-lamp unlit"><i /></span>
      <p>这里还很安静</p>
      <button type="button" className="btn btn-flame"><Flame size={16} />放出你的第一盏灯</button>
    </div>
  </div>;
}

/* ---------- 10 阅读一封愿望 ---------- */
function Letter() {
  const [fire, setFire] = useState(12), [given, setGiven] = useState(false), [same, setSame] = useState(false), [saved, setSaved] = useState(false);
  return <div className="dp-read">
    <article className="dp-read-letter m-paper">
      <header><span className="dp-read-kind">梦想</span><span>杭州 · 2 小时前放飞</span></header>
      <p className="dp-read-body">想在西湖边开一家只卖旧书和热茶的小店，晚上十点才打烊。下班的人可以坐一会儿，不用买东西，也不用说话。</p>
      <div className="dp-read-actions">
        <button type="button" className={given ? 'on' : ''} onClick={() => { setGiven(!given); setFire(f => f + (given ? -1 : 1)); }}><Flame size={16} />添一把火<em>{fire}</em></button>
        <button type="button" className={same ? 'on' : ''} onClick={() => setSame(!same)}><Users size={16} />我也想要</button>
        <button type="button" className={saved ? 'on' : ''} onClick={() => setSaved(!saved)}><Bookmark size={16} />{saved ? '已收进云岛' : '收藏'}</button>
      </div>
      <div className="dp-read-reply">
        <div className="dp-note"><span>来自上海的回信</span><p>我在杭州有一批老杂志，开张了可以送过去。</p></div>
        <button type="button" className="dp-reply-btn"><MessageCircle size={16} />写一张小纸条</button>
      </div>
    </article>
    <ul className="dp-bullets">
      <li><b>宣纸信件</b>：点开的灯展开成一封信，愿望正文用楷体，像手写。</li>
      <li><b>有意义的动作</b>：「添一把火」让灯更亮，「我也想要」在旁边点亮一盏小灯，收藏会把灯收进自己的云岛。</li>
      <li><b>回应是小纸条</b>：折起递出，作者收到时信封落在灯下。</li>
    </ul>
  </div>;
}

export default function DesignPreview() {
  const reduced = useReducedMotion();
  const [heroColor, setHeroColor] = useState<LanternColor>('amber');
  return <main className="night-theme dp-root">
    <div className="dp-starfield" aria-hidden="true"><i /><i /><i /></div>

    <section className="dp-hero">
      <div className="dp-hero-copy">
        <span className="dp-kicker">灵感星球 · 视觉升级 P1 · 风格稿 v0.1</span>
        <h1>灯 夜</h1>
        <p className="dp-hero-lede">深夜，在世界某处，放一盏纸灯。</p>
        <ul className="dp-principles">
          <li><b>光只属于灯</b><span>画面里最亮、最暖的永远是灯与主按钮。</span></li>
          <li><b>一个世界，没有“页面”</b><span>热榜、我的灯、详情都是浮在夜空之上的一层。</span></li>
          <li><b>每次操作都有物理感</b><span>纸会展开，火会点燃，灯会升起。</span></li>
        </ul>
        <ColorPicker value={heroColor} onChange={setHeroColor} />
        <p className="dp-hint">3D 纸灯原型：可移动鼠标观察，点选纸色实时透光变化。</p>
      </div>
      <Lantern3D className="dp-hero-lantern" color={heroColor} lit={1} ambient={reduced ? 0 : 90} reducedMotion={reduced} />
    </section>

    <nav className="dp-toc m-glass" aria-label="目录">
      {[['color', '色彩'], ['type', '字体'], ['material', '材质'], ['components', '组件'], ['ritual', '放飞仪式'], ['earth', '地球上的灯'], ['city', '浮城'], ['read', '阅读'], ['pages', '热榜与我的灯'], ['motion', '动效']].map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
    </nav>

    <Section id="color" index="01" title="色彩" note="夜色为底，灯火为光。去掉原有的淡紫白界面，二级页也在夜空之中。">
      <div className="dp-swatches">
        {NIGHT.map(([v, hex, name, use]) => <div key={v} className="dp-swatch" style={{ '--c': `var(${v})` } as CSSProperties}><span /><b>{name}</b><code>{hex}</code><small>{use}</small></div>)}
      </div>
      <div className="dp-paper-dyes">
        {LANTERN_COLOR_IDS.map(id => <div key={id} className="dp-dye" style={{ '--a': LANTERN_COLORS[id].light[0], '--b': LANTERN_COLORS[id].light[2], '--h': LANTERN_COLORS[id].halo } as CSSProperties}><span /><small>{LANTERN_COLORS[id].label}</small></div>)}
        <p>五种纸染色保留，作为透光后的颜色呈现，而非实色色块。</p>
      </div>
    </Section>

    <Section id="type" index="02" title="字体" note="标题用宋体，愿望正文用楷体，界面文字保持无衬线。正式版将按需子集化加载，保证各平台一致。">
      <div className="dp-type">
        <div><small>标题 · 宋体</small><p className="dp-type-title">让你的想法，在世界上亮起来</p></div>
        <div className="m-paper dp-type-letter"><small>愿望正文 · 楷体</small><p>想在西湖边开一家只卖旧书和热茶的小店，晚上十点才打烊。</p></div>
        <div><small>界面 · 无衬线</small><p className="dp-type-ui">今夜最亮 · 我的灯 · 随风遇见 · 2 封新回信</p><p className="dp-type-num">36 <span>盏灯 · 今日 +12</span></p></div>
      </div>
    </Section>

    <Section id="material" index="03" title="材质" note="只用三种表面：夜幕玻璃承载界面，宣纸承载文字，光只留给灯。">
      <div className="dp-materials">
        <div className="m-glass dp-mat"><Layers size={18} /><b>夜幕玻璃</b><p>导航、工具栏、面板。半透明模糊，细内描边，不抢画面。</p></div>
        <div className="m-paper dp-mat"><Mail size={18} /><b>宣纸</b><p>写愿望、读愿望、回信。暖底、纸纹、楷体。</p></div>
        <div className="dp-mat dp-mat-light"><Flame size={18} /><b>光</b><p>灯、放飞按钮、新回信提醒。全站唯一的暖光来源。</p></div>
      </div>
    </Section>

    <Section id="components" index="04" title="组件" note="按钮、切换、标签、提示与首页底部工具栏。">
      <div className="dp-comp-grid">
        <div className="dp-comp"><small>按钮</small><div className="dp-row"><button type="button" className="btn btn-flame"><Flame size={16} />放飞一个想法</button><button type="button" className="btn btn-glass"><Wind size={16} />随风遇见</button><button type="button" className="btn btn-ghost">取消</button></div></div>
        <div className="dp-comp"><small>切换与标签</small><div className="dp-row"><div className="dp-seg static"><button type="button" aria-selected="true"><Globe size={14} />立体</button><button type="button" aria-selected="false"><MapIcon size={14} />平面</button></div><span className="dp-tag">梦想</span><span className="dp-tag moon">创意</span><span className="dp-tag">需求</span></div></div>
        <div className="dp-comp"><small>输入</small><label className="dp-search"><Search size={16} /><input placeholder="搜一个城市，比如：京都" /></label></div>
        <div className="dp-comp"><small>提示</small><div className="dp-toast m-glass"><span className="dp-toast-lamp" /><div><b>一封回信落在你的灯下</b><span>来自上海 · 刚刚</span></div><button type="button" className="btn btn-ghost">打开</button></div></div>
      </div>
      <div className="dp-dock-demo">
        <small>首页底部工具栏：把散落在四角的控件收拢到一处</small>
        <div className="dp-dock m-glass">
          <button type="button" className="btn btn-flame"><Flame size={16} />放飞</button>
          <span className="dp-dock-sep" />
          <button type="button" className="dp-dock-btn"><Wind size={18} /><span>随风遇见</span></button>
          <button type="button" className="dp-dock-btn"><Search size={18} /><span>找城市</span></button>
          <button type="button" className="dp-dock-btn"><Globe size={18} /><span>立体</span></button>
          <button type="button" className="dp-dock-btn"><Volume2 size={18} /><span>声音</span></button>
          <button type="button" className="dp-dock-btn"><Moon size={18} /><span>小憩</span></button>
        </div>
      </div>
    </Section>

    <Section id="ritual" index="05" title="放飞仪式" note="招牌时刻。写满 5 个字，灯芯亮起；长按点燃，灯从纸上升空。可以直接试。">
      <Ceremony reduced={reduced} />
      <ol className="dp-steps">
        <li><b>展开</b>宣纸从底部展开，代替白色表单。</li>
        <li><b>书写</b>字数让灯芯渐亮，代替冷冰冰的计数。</li>
        <li><b>选色</b>3D 纸灯实时透光换色；其他选项折叠。</li>
        <li><b>点燃</b>长按约 0.8 秒，手机配合震动。</li>
        <li><b>升空</b>正式版镜头跟随穿云，落到地球上的位置。</li>
        <li><b>结果</b>明确说明审核状态；失败则火苗熄灭、草稿保留。</li>
      </ol>
    </Section>

    <Section id="earth" index="06" title="地球上的灯" note="点击“现状 / 升级”对比；把鼠标移到光雾上预览愿望。">
      <GlobeLanterns />
    </Section>

    <Section id="city" index="07" title="浮城：暮色与景深" note="以北京为样例，左右拖动中线对比。路线 A：沿用现有素材，统一调色、补泛光、重新分层。">
      <CityGrade />
    </Section>

    <Section id="read" index="08" title="阅读一盏灯" note="点开的灯展开成一封信。按钮可以点。">
      <Letter />
    </Section>

    <Section id="pages" index="09" title="今夜最亮 · 我的灯" note="热榜与个人页回到夜空中；灯的状态用灯本身表达。">
      <Ranking />
      <MyLanterns />
    </Section>

    <Section id="motion" index="10" title="动效" note="三档时长、一组曲线。把鼠标移到方块上感受。减少动态时全部改为淡入淡出。">
      <div className="dp-motion">
        <div className="dp-motion-item micro"><span /><b>微反馈 160ms</b><small>按下、悬停、勾选</small></div>
        <div className="dp-motion-item move"><span /><b>过渡 420ms</b><small>面板、页面、镜头</small></div>
        <div className="dp-motion-item ritual"><span /><b>仪式 1.6s+</b><small>点燃、升空、展开信件</small></div>
        <div className="dp-motion-item spring"><span /><b>弹性</b><small>灯被选中、收藏</small></div>
      </div>
    </Section>

    <footer className="dp-foot">
      <Check size={16} /> 确认这套方向后进入 P2：全站换肤（导航、弹窗、热榜、我的灯、详情页）。
      <span>本页仅开发环境可见 · /design-preview</span>
    </footer>
  </main>;
}
