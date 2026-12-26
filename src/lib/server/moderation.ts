import 'server-only';
import { deepseekConfig } from './deepseek-config';
import { deepseekUsage } from './deepseek-quota';
import { classifyDeepseek, localDeepseekRisk } from './deepseek-review';
import type { MachineReview, ModerationEngine } from '../community-types';

const DEFAULT_MODEL = 'omni-moderation-latest';
const CATEGORIES = ['harassment', 'harassment/threatening', 'hate', 'hate/threatening', 'illicit', 'illicit/violent', 'self-harm', 'self-harm/intent', 'self-harm/instructions', 'sexual', 'sexual/minors', 'violence', 'violence/graphic'] as const;

function configuration() {
  const provider = process.env.MODERATION_PROVIDER?.trim() || 'off';
  const requestedMode = process.env.MODERATION_MODE?.trim();
  // Enabling a provider now routes clean results straight to publication.
  // An explicit shadow mode remains available; unrecognized values fail closed.
  const mode = requestedMode === 'enforce' || (!requestedMode && provider !== 'deepseek') ? 'enforce' : 'shadow';
  const deepseek = provider === 'deepseek' ? deepseekConfig() : undefined;
  const key = process.env.OPENAI_API_KEY?.trim() || '';
  const model = process.env.OPENAI_MODERATION_MODEL?.trim() || DEFAULT_MODEL;
  const validModel = /^omni-moderation-(?:latest|\d{4}-\d{2}-\d{2})$/.test(model);
  const timeout = Number(process.env.MODERATION_TIMEOUT_MS);
  return { provider, mode, deepseek, key, model, validModel, timeout: Number.isFinite(timeout) && timeout > 0 ? Math.max(500, Math.min(8000, timeout)) : 3500 } as const;
}

/** Configuration status only: it does not claim that a remote request succeeded. */
export function moderationEngine(): ModerationEngine {
  const config = configuration();
  if (config.deepseek) {
    const ds = config.deepseek;
    const usage = ds.configured ? deepseekUsage(ds) : undefined;
    const summary = usage && usage.state !== 'unavailable'
      ? `今日 ${usage.day}/${ds.dayLimit} 次 · 本月 ${usage.month}/${ds.monthLimit} 次（UTC）` : '';
    const message = !ds.configured ? 'DeepSeek 配置不完整，内容交由人工审核。'
      : !usage || usage.state === 'unavailable' ? '机审用量记录不可用，已转人工复核。'
      : usage.state !== 'ready' ? '机审次数已达上限，新增内容转人工复核。'
      : config.mode === 'enforce' ? '低风险内容自动公开，存疑或异常转人工。' : '机审仅提供建议，所有内容仍需人工确认。';
    return { configured: usage?.state === 'ready', mode: config.mode, provider: 'DeepSeek · deepseek-flash', message: message + summary };
  }
  const configured = config.provider === 'openai' && !!config.key && config.validModel;
  return {
    configured, mode: config.mode, provider: config.provider === 'openai' ? 'OpenAI moderation' : '本地规则',
    message: !configured ? '机审未配置或配置不完整，内容交由人工审核。' : config.mode === 'shadow' ? '机审仅提供建议，所有内容仍需人工确认。' : '仅低风险内容可自动公开，风险信号与服务异常仍交人工复核。',
  };
}

/** Rules are triage hints, never an AI result or a final moderation decision. */
function ruleReview(text: string): { categories: string[]; reason: string } | undefined {
  if (!text.trim() || Array.from(text).length > 4000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text)) {
    return { categories: ['invalid-input'], reason: '规则提示：正文格式或长度需要人工核实。' };
  }
  // Potential child-safety material is kept local for human handling. No images
  // or attachments are accepted by this text-only adapter.
  if (/(?:儿童|未成年|幼女|幼童|child|minor|underage)/iu.test(text) && /(?:色情|裸照|性交易|性虐待|porn|nude|sexual abuse)/iu.test(text)) {
    return { categories: ['child-safety'], reason: '规则提示：涉及未成年人安全，交人工处理，未发送外部机审。' };
  }
  const categories: string[] = [];
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text) || /(?:^|\D)(?:1[3-9]\d{9}|\d{17}[\dX])(?:\D|$)/iu.test(text)) categories.push('personal-data');
  if ((text.match(/https?:\/\//giu) ?? []).length > 2 || /(?:稳赚不赔|保证收益|先交保证金|guaranteed returns)/iu.test(text)) categories.push('promotion-risk');
  if (/(.)\1{19,}/su.test(text)) categories.push('repetition');
  return categories.length ? { categories, reason: '规则提示：正文可能包含隐私、重复推广或交易风险，请人工复核。' } : undefined;
}

type ProviderResult = { flagged: boolean; categories: Record<string, boolean>; category_scores: Record<string, number> };
function parseResult(value: unknown): ProviderResult | undefined {
  if (!value || typeof value !== 'object') return;
  const results = (value as { results?: unknown }).results;
  if (!Array.isArray(results) || results.length !== 1) return;
  const result = results[0];
  if (!result || typeof result !== 'object' || typeof result.flagged !== 'boolean' || !result.categories || !result.category_scores) return;
  if (typeof result.categories !== 'object' || typeof result.category_scores !== 'object' || Array.isArray(result.categories) || Array.isArray(result.category_scores)) return;
  if (!Object.values(result.categories).every(value => typeof value === 'boolean') || !Object.values(result.category_scores).every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1)) return;
  if (!CATEGORIES.every(category => typeof result.categories[category] === 'boolean' && typeof result.category_scores[category] === 'number' && Number.isFinite(result.category_scores[category]) && result.category_scores[category] >= 0 && result.category_scores[category] <= 1)) return;
  return result as ProviderResult;
}

/**
 * Input contains only public submission fields, never private account metadata.
 * DeepSeek receives a separate untrusted data field and cannot call tools.
 * The caller persists this server-produced result and decides publication.
 */
export async function reviewText(text: string): Promise<MachineReview> {
  const config = configuration();
  const result = (engine: MachineReview['engine'], decision: MachineReview['decision'], reason: string, categories: string[] = []): MachineReview => ({ engine, mode: config.mode, decision, reason, categories, checkedAt: new Date().toISOString() });
  const local = ruleReview(typeof text === 'string' ? text.normalize('NFKC') : '');
  if (local) return result('rules', 'review', local.reason, local.categories);
  if (config.deepseek) {
    const risk = localDeepseekRisk(text);
    if (risk) return result('rules', 'review', '规则提示：内容需要人工核实，未发送外部机审。', [risk]);
  }
  if (config.deepseek ? !config.deepseek.configured : config.provider !== 'openai' || !config.key || !config.validModel) return result('unavailable', 'review', '机审未配置或配置不完整，内容交由人工审核。');
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  try {
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => { timedOut = true; controller.abort(); reject(new Error('Moderation deadline')); }, config.timeout);
    });
    const approved = config.mode === 'shadow' ? '机审未检测到明显风险，仍需人工确认。' : '机审未检测到明显风险，符合低风险自动公开条件。';
    if (config.deepseek) {
      const check = await Promise.race([classifyDeepseek(config.deepseek, text, controller.signal), deadline]);
      if ('error' in check) return result('unavailable', 'review', check.error);
      if (check.risk !== 'none') return result('deepseek', 'review', '机审检测到风险信号，请结合上下文人工复核。', [check.risk]);
      return result('deepseek', 'approve', approved);
    }
    const request = async () => {
      const response = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST', cache: 'no-store', signal: controller.signal,
        headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: config.model, input: text }),
      });
      if (!response.ok) throw new Error('Moderation unavailable');
      return parseResult(await response.json());
    };
    const reviewed = await Promise.race([request(), deadline]);
    if (!reviewed) return result('unavailable', 'review', '机审结果不完整，已转人工复核。');
    // A conservative routing ceiling, not a probability of wrongdoing. Scores
    // and flags are never used to automatically reject, hide, or ban content.
    const categories = [...new Set([...Object.keys(reviewed.categories), ...Object.keys(reviewed.category_scores)])].filter(category => reviewed.categories[category] || reviewed.category_scores[category] >= .15);
    if (reviewed.flagged || categories.length) return result('openai', 'review', '机审检测到风险信号，请结合上下文人工复核。', categories);
    return result('openai', 'approve', approved);
  } catch {
    // No provider payload/error is logged or exposed: it may include content,
    // request metadata, or credentials. A failure cannot become an approval.
    return result('unavailable', 'review', timedOut ? '机审超时，已转人工复核。' : '机审服务暂不可用，已转人工复核。');
  } finally { clearTimeout(timeout); }
}
