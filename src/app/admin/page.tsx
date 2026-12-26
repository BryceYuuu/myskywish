'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Image, LayoutDashboard, Map, Plug, ShieldCheck, Users, LogOut, ArrowUpRight } from 'lucide-react';
import { api } from '@/lib/api';
import { useLocale } from '@/lib/i18n';
import type { SessionInfo } from '@/lib/types';
import Modal from '@/components/modal';
import ReviewWorkbench from './review-workbench';
import { OverviewPanel, ServicesPanel } from './overview-services';
import QuotaPanel from './quota-panel';
import UsersPanel from './users-panel';
import ScenesPanel from './scenes-panel';
import AssetsPanel from './assets-panel';
import { OperationsFeedback, OperationsLoading, failureMessage } from './operations-shared';
import LanguageSwitcher from '@/components/language-switcher';
import { LanternMark } from '@/components/logo';
import AdminLogin from './admin-login';
import './admin.css';
import './workspace.css';

const SECTIONS = [
  { id: 'overview', label: '概览', icon: LayoutDashboard },
  { id: 'review', label: '社区审核', icon: ShieldCheck },
  { id: 'users', label: '用户', icon: Users },
  { id: 'scenes', label: '场景', icon: Map },
  { id: 'assets', label: '素材', icon: Image },
  { id: 'services', label: '服务接入', icon: Plug },
] as const;

const reviewTargets = { ideas: 'idea', replies: 'reply', reports: 'report', appeals: 'appeal' } as const;
function Brand() {
  const { t } = useLocale();
  return <div className="console-brand"><span><LanternMark size={32}/></span>
    <div><b>MySkyWish</b><small>{t('运营控制台')}</small></div></div>;
}

function Console() {
  const { t } = useLocale(), router = useRouter(), pathname = usePathname(), search = useSearchParams();
  const section = SECTIONS.find(s => s.id === search.get('section'))?.id ?? 'overview';
  const target = search.get('queue') ?? '';
  const initialQueue = Object.hasOwn(reviewTargets, target) ? reviewTargets[target as keyof typeof reviewTargets] : 'idea';
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false), [pendingSection, setPendingSection] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try { setSession(await api.session()); }
    catch (cause) { setSession(null); setError(failureMessage(cause)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  async function changeSession(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); await reload(); }
    catch (cause) { setError(failureMessage(cause)); }
    finally { setBusy(false); }
  }
  function navigate(next: string, queue?: keyof typeof reviewTargets, status?: 'approved', discard = false) {
    if (busy || next === section) return;
    if (dirty && !discard) { setPendingSection(next); return; }
    setDirty(false); setError('');
    if (next === 'logout') { void changeSession(api.adminLogout); return; }
    if (next === 'home') { router.push('/'); return; }
    const params = new URLSearchParams(search);
    params.set('section', next);
    if (next === 'review' && status) params.set('status', status); else params.delete('status');
    if (next === 'review' && queue) params.set('queue', queue); else params.delete('queue');
    router.replace(pathname + '?' + params, { scroll: true });
  }
  if (loading || !session?.admin) return <main className="ops-console console-login">
    <section className="review-gate">
      <Brand/>
      {error && <OperationsFeedback error={error} retry={() => void reload()}/>}
      {loading ? <OperationsLoading/> : session && <>
        <h1>{t('此处只向授权审核人员开放')}</h1>
        {session.mode === 'demo' ? session.demoAdminAvailable
          ? <><p>{t('当前为独立演示环境。开启后可以模拟审核本机内容，不会修改正式数据，也不会对外发送邮件。')}</p>
            <button className="ops-button is-primary" disabled={busy} onClick={() => void changeSession(api.demoAdmin)}>{t(busy ? '正在进入…' : '开启模拟审核')}</button></>
          : <p>{t('此预览为只读审核模式，模拟审核仅开发环境可用。')}</p>
          : <AdminLogin onSignedIn={() => void reload()}/>}
      </>}
      <footer><a href="/">{t('返回首页')}</a><LanguageSwitcher/></footer>
    </section>
  </main>;
  return <div className="ops-console console-workspace" data-testid="operations-console" data-section={section}>
    <aside className="console-sidebar">
      <Brand/>
      <nav className="ops-nav" aria-label={t('运营功能')}>
        {SECTIONS.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-current={section === id ? 'page' : undefined} disabled={busy && section !== id} onClick={() => navigate(id)}><Icon size={18}/>{t(label)}</button>)}
      </nav>
      <div className="console-art" aria-hidden="true"/>
      <div className="console-account">
        <span><ShieldCheck size={17}/>{t(session.mode === 'demo' ? '演示工作区' : '管理员')}</span>
        <LanguageSwitcher/>
        <button disabled={busy} type="button" onClick={() => navigate('home')}><ArrowUpRight size={17}/>{t('返回首页')}</button>
        {session.mode === 'live' && <button type="button" disabled={busy} onClick={() => navigate('logout')}><LogOut size={17}/>{t('退出后台')}</button>}
      </div>
    </aside>
    <main className="console-main">
      {error && <OperationsFeedback error={error}/>}
      {session.mode === 'live' && <QuotaPanel overview={section === 'overview'}/>}
      <div className="ops-panel" key={section}>
        {section === 'overview' && <OverviewPanel onNavigate={navigate}/>}
        {section === 'review' && <ReviewWorkbench initialQueue={initialQueue} initialStatus={search.get('status') === 'approved' ? 'approved' : 'pending'} onIdentity={setSession} onBusyChange={setBusy} onServices={() => navigate('services')}/>}
        {section === 'users' && <UsersPanel onBusyChange={setBusy}/>}
        {section === 'scenes' && <ScenesPanel onBusyChange={setBusy} onDirtyChange={setDirty}/>}
        {section === 'assets' && <AssetsPanel onBusyChange={setBusy}/>}
        {section === 'services' && <ServicesPanel/>}
      </div>
    </main>
    {pendingSection && <Modal title={t('放弃尚未保存的更改？')} className="ops-modal" onClose={() => setPendingSection(null)}><p>{t('继续会清除当前输入。已保存的草稿不受影响。')}</p><div className="ops-form-actions"><button type="button" className="ops-button" onClick={() => setPendingSection(null)}>{t('继续编辑')}</button><button type="button" className="ops-button is-primary" onClick={() => { navigate(pendingSection, undefined, undefined, true); setPendingSection(null); }}>{t('放弃更改并继续')}</button></div></Modal>}
  </div>;
}
export default function AdminPage() { return <Suspense fallback={<main className="ops-console console-login"><OperationsLoading/></main>}><Console/></Suspense>; }
