'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Moon, RotateCcw, Save, Send, Sun } from 'lucide-react';
import Modal from '@/components/modal';
import { operationsApi } from '@/lib/operations-api';
import type { OperationsAsset, OperationsScene, SceneSettings } from '@/lib/operations-types';
import { SCENE_THEME_OVERLAYS } from '@/lib/scene-presentation';
import { useLocale } from '@/lib/i18n';
import { fromLocalInput, OperationsEmpty, OperationsFeedback, OperationsHeading, OperationsLoading, toLocalInput, useOperationsAction, useOperationsResource } from './operations-shared';

async function loadScenes() {
  const [scenes, first, effective] = await Promise.all([operationsApi.scenes(), operationsApi.assets(), operationsApi.publicScenes()]);
  const assets: OperationsAsset[] = [...first.items], seen = new Set<string>(); let cursor = first.nextCursor;
  // Only metadata is paged here. Browser image loading stays limited to the selected preview.
  while (cursor && !seen.has(cursor)) { seen.add(cursor); const page = await operationsApi.assets(cursor); assets.push(...page.items); cursor = page.nextCursor; }
  return { scenes, assets, effective };
}
const settingsFor = (scene: OperationsScene) => scene.draft ?? scene.published ?? { ...scene.defaults, nightAssetId: null, dayAssetId: null };
export default function ScenesPanel({ onBusyChange, onDirtyChange }: { onBusyChange: (value: boolean) => void; onDirtyChange: (value: boolean) => void }) {
  const { t, formatDate } = useLocale(), resource = useOperationsResource(loadScenes), action = useOperationsAction(onBusyChange);
  const [selectedId, setSelectedId] = useState(''), [settings, setSettings] = useState<SceneSettings | null>(null), [startsAt, setStartsAt] = useState(''), [endsAt, setEndsAt] = useState(''), [time, setTime] = useState<'night' | 'day'>('night'), [confirmReset, setConfirmReset] = useState(false), [previewError, setPreviewError] = useState(false), [conflict, setConflict] = useState(false), [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const preserveInput = useRef(false);
  const data = resource.data, selected = data?.scenes.find(scene => scene.id === selectedId) ?? data?.scenes[0];
  useEffect(() => { if (!selected) return; if (preserveInput.current) { preserveInput.current = false; return; } const value = settingsFor(selected); setSettings({ ...value }); setStartsAt(toLocalInput(value.startsAt)); setEndsAt(toLocalInput(value.endsAt)); }, [selected]);
  const previewId = settings && selected ? (time === 'night' ? settings.nightAssetId ?? selected.defaults.nightAssetId : settings.dayAssetId ?? selected.defaults.dayAssetId) : null;
  const asset = data?.assets.find(value => value.id === previewId);
  useEffect(() => setPreviewError(false), [asset?.src]);
  const dirty = useMemo(() => !!selected && !!settings && (JSON.stringify(settings) !== JSON.stringify(settingsFor(selected)) || startsAt !== toLocalInput(settingsFor(selected).startsAt) || endsAt !== toLocalInput(settingsFor(selected).endsAt)), [selected, settings, startsAt, endsAt]);
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  const active = data?.effective.scenes.find(scene => scene.id === selected?.id);
  const update = useCallback((scene: OperationsScene) => resource.setData(current => current && ({ ...current, scenes: current.scenes.map(value => value.id === scene.id ? scene : value) })), [resource.setData]);
  async function save() {
    if (!selected || !settings) return;
    await action.run(async () => { const start = fromLocalInput(startsAt), end = fromLocalInput(endsAt); if (start && end && Date.parse(start) >= Date.parse(end)) throw new Error('结束时间必须晚于开始时间。'); try { update(await operationsApi.saveDraft(selected.id, { ...settings, startsAt: start, endsAt: end }, selected.revision)); setConflict(false); } catch (cause) { if ((cause as {status?: number})?.status === 409) setConflict(true); throw cause; } }, '草稿已保存，尚未公开生效。');
  }
  async function publish() {
    if (!selected?.draft || dirty) return;
    await action.run(async () => { update(await operationsApi.publishScene(selected.id, selected.revision)); const effective = await operationsApi.publicScenes(); resource.setData(current => current && ({ ...current, effective })); }, '配置已发布，下次进入场景时生效。');
  }
  async function reset() {
    if (!selected) return;
    await action.run(async () => { update(await operationsApi.resetScene(selected.id, selected.revision)); const effective = await operationsApi.publicScenes(); resource.setData(current => current && ({ ...current, effective })); setConfirmReset(false); }, '已恢复默认，下次进入场景时生效。');
  }
  function navigate(id: string) { setConflict(false); action.setError(''); action.setNotice(''); if (id === 'reload') void resource.reload(); else setSelectedId(id); }
  function choose(id: string) { if (action.busy) return; if (dirty) setPendingNavigation(id); else navigate(id); }
  async function reloadKeepingInput() { await action.run(async () => { const next = await loadScenes(); preserveInput.current = true; resource.setData(next); setConflict(false); }, '已载入最新版本并保留输入，请核对后重新保存。'); }

  return <><OperationsHeading title="场景管理" description="选择画面与氛围，先保存草稿，再决定何时公开。" loading={resource.loading || action.busy} reload={() => choose('reload')}/><OperationsFeedback error={resource.error || (!confirmReset ? action.error : '')} notice={action.notice}/>{conflict && <div className="ops-conflict"><p>{t('其他管理员已更新这个场景。你的输入仍在，请先载入最新版本并核对。')}</p><button type="button" className="ops-button" disabled={action.busy} onClick={() => void reloadKeepingInput()}>{t('保留输入并载入最新版本')}</button></div>}
    {!data && resource.loading ? <OperationsLoading/> : !selected ? <OperationsEmpty>{t('暂无可管理的场景。')}</OperationsEmpty> : settings && <>
      <div className="ops-scene-toolbar"><label className="ops-field">{t('选择场景')}<select value={selected.id} disabled={action.busy} onChange={event => choose(event.target.value)}>{data?.scenes.map(scene => <option key={scene.id} value={scene.id}>{t(scene.label)}</option>)}</select></label><div className="ops-scene-state"><span className="ops-badge">{t('版本')} {selected.revision}</span><span className="ops-badge">{t(active ? '发布配置生效中' : selected.published ? '发布配置未在生效窗口' : '默认场景')}</span>{selected.draft && <span className="ops-badge">{t('有已保存草稿')}</span>}{dirty && <span className="ops-badge is-warning">{t('尚未保存')}</span>}</div></div>
      <div className="ops-scene-layout"><section className="ops-scene-preview"><div className="ops-preview-image" data-testid="scene-draft-preview" data-theme={settings.theme}>{asset && !previewError ? <><img src={asset.src} alt={t('{name}场景草稿预览', { name: t(selected.label) })} onError={() => setPreviewError(true)}/><div className="ops-preview-theme" style={{ background: SCENE_THEME_OVERLAYS[settings.theme] }}/></> : <OperationsEmpty>{t(previewError ? '预览图片无法加载，请检查素材。' : '没有可预览的图片。')}</OperationsEmpty>}<span className="ops-preview-label"><Eye size={14}/>{t('草稿预览')}</span></div><div className="ops-preview-controls"><div className="ops-segment" aria-label={t('预览时段')}><button type="button" aria-pressed={time === 'night'} onClick={() => setTime('night')}><Moon size={16}/>{t('夜晚')}</button><button type="button" aria-pressed={time === 'day'} onClick={() => setTime('day')}><Sun size={16}/>{t('白天')}</button></div><span>{asset?.label}</span></div><p className="ops-help">{t('预览显示图片与色调；动态强度应用于真实场景。')}</p><p className="ops-help">{t('已发布配置和定时窗口均在下次进入场景时生效，当前浏览中的场景保持不变。')}</p></section>
      <form className="ops-card ops-scene-form" onSubmit={event => { event.preventDefault(); void save(); }}><fieldset disabled={action.busy || resource.loading}>
        {(['night', 'day'] as const).map(period => { const key = period === 'night' ? 'nightAssetId' : 'dayAssetId'; return <label className="ops-field" key={period}>{t(period === 'night' ? '夜晚素材' : '白天素材')}<select value={settings[key] ?? ''} onChange={event => setSettings({ ...settings, [key]: event.target.value || null })}><option value="">{t('使用该场景的默认素材')}</option>{data?.assets.filter(value => value.active || value.id === settings[key]).map(value => <option value={value.id} key={value.id} disabled={!value.active}>{value.label}{value.active ? '' : ` · ${t('已停用')}`}</option>)}</select></label>; })}
        <label className="ops-field">{t('画面色调')}<select value={settings.theme} onChange={event => setSettings({ ...settings, theme: event.target.value as SceneSettings['theme'] })}><option value="original">{t('原色')}</option><option value="warm">{t('暖色')}</option><option value="cool">{t('冷色')}</option></select></label>
        <label className="ops-field">{t('动态强度')}<div className="ops-range"><input type="range" min="0" max="1" step="0.05" value={settings.motionIntensity} onChange={event => setSettings({ ...settings, motionIntensity: Number(event.target.value) })}/><output>{Math.round(settings.motionIntensity * 100)}%</output></div></label><p className="ops-help">{t('0% 完全静止，仍可手动换一批愿望；100% 为原有动态。')}</p>
        <details className="ops-details"><summary>{t('定时启用（可选）')}</summary><p>{t('留空即不限制。时间按你当前设备的当地时区填写。')}</p><label className="ops-field">{t('开始时间（当地时间）')}<input type="datetime-local" value={startsAt} onChange={event => setStartsAt(event.target.value)}/></label><label className="ops-field">{t('结束时间（当地时间）')}<input type="datetime-local" value={endsAt} onChange={event => setEndsAt(event.target.value)}/></label></details>
        <div className="ops-form-actions"><button type="submit" className="ops-button" disabled={conflict || (!dirty && !!selected.draft)}><Save size={16}/>{t(action.busy ? '正在保存…' : '保存草稿')}</button><button type="button" className="ops-button is-primary" disabled={conflict || dirty || !selected.draft} onClick={() => void publish()}><Send size={16}/>{t('发布配置')}</button></div>{dirty && <p className="ops-help">{t('请先保存更改，再发布配置。')}</p>}
      </fieldset></form></div>
      <footer className="ops-scene-footer"><p>{selected.publishedAt ? <>{t('上次发布')} {formatDate(selected.publishedAt, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</> : t('尚未发布自定义配置。')}</p><button type="button" className="ops-button" disabled={action.busy || (!selected.draft && !selected.published)} onClick={() => { action.setError(''); setConfirmReset(true); }}><RotateCcw size={16}/>{t('恢复默认')}</button></footer>
    </>}
    {pendingNavigation && <Modal title={t('放弃尚未保存的更改？')} className="ops-modal" onClose={() => setPendingNavigation(null)}><p>{t('继续会清除当前输入。已保存的草稿不受影响。')}</p><div className="ops-form-actions"><button type="button" className="ops-button" onClick={() => setPendingNavigation(null)}>{t('继续编辑')}</button><button type="button" className="ops-button is-primary" onClick={() => { navigate(pendingNavigation); setPendingNavigation(null); }}>{t('放弃更改并继续')}</button></div></Modal>}
    {confirmReset && <Modal title={t('恢复场景默认设置')} className="ops-modal" onClose={() => { if (!action.busy) setConfirmReset(false); }}><p>{t('这会清除该场景的草稿与发布配置。素材不会被删除，下次进入时使用默认画面。')}</p><OperationsFeedback error={action.error}/><div className="ops-form-actions"><button className="ops-button" disabled={action.busy} onClick={() => setConfirmReset(false)}>{t('取消')}</button><button className="ops-button is-primary" disabled={action.busy} onClick={() => void reset()}>{t('确认恢复默认')}</button></div></Modal>}
  </>;
}
