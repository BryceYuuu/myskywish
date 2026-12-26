import Link from 'next/link';
export default function NotFound(){return <main className="page-shell empty-state"><h1>这片星空还没有被点亮</h1><p>你要找的页面不存在，回到地球继续探索吧。</p><Link href="/" className="button button-primary">回到地球</Link></main>;}
