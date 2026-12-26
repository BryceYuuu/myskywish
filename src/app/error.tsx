'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="page-shell empty-state"><h1>星球暂时失去了连接</h1><p>你的本地草稿会保留。请稍后重试。</p><button className="button button-primary" onClick={reset}>重新连接</button></main>;}
