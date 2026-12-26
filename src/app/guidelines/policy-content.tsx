'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Heart, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import './guidelines.css';

const sections = [
  { id: 'welcome', label: '欢迎你的想法', title: '普通的想法，就很好' },
  { id: 'respect', label: '善意与不同', title: '彼此尊重，也允许不同' },
  { id: 'boundaries', label: '共同的边界', title: '这些内容，请留在星球之外' },
  { id: 'replies', label: '回应与隐私', title: '回应在站内，隐私留给自己' },
  { id: 'review', label: '如何点亮', title: '认真检查，再让它被看见' },
  { id: 'help', label: '举报与申诉', title: '看到问题，或对结果有疑问' },
  { id: 'limits', label: '星球的能力', title: '一处相遇的地方，有自己的边界' },
];
const boundaries = [
  ['仇恨、威胁与骚扰', '不煽动针对身份群体的仇恨，不威胁伤害、持续骚扰、羞辱或围攻他人。'],
  ['露骨色情与性剥削', '不发布露骨色情或非自愿性内容。严禁未成年人性虐待、性剥削、诱骗，以及索取相关内容。'],
  ['鼓励自伤或危险行为', '不鼓励、教唆或美化自杀、自伤和可能造成严重伤害的行为。表达困境与寻求支持可以被认真对待。'],
  ['诈骗与违法交易', '不发布欺诈、钓鱼、虚假承诺、违法商品或服务交易，也不组织或煽动暴力伤害。'],
  ['泄露个人信息', '不要公开精确住址、证件号码、私人联系方式、账号密码、认证凭证或他人的个人资料。'],
  ['冒充与侵犯权利', '不要冒用他人身份、误导性冒充机构，或发布侵犯他人著作权、隐私等权利的内容。'],
  ['垃圾广告与重复灌水', '不批量复制内容、恶意刷屏、广告引流或借回应反复推销。把真正的想法写在正文里。'],
];

function RuleSection({ index, children }: { index: number; children: React.ReactNode }) {
  const { t } = useLocale();
  return <section className="guide-section" id={`rules-${sections[index].id}`} aria-labelledby={`rules-title-${sections[index].id}`}><header className="guide-section-heading"><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><h2 id={`rules-title-${sections[index].id}`}>{t(sections[index].title)}</h2></header>{children}</section>;
}

export default function GuidelinesContent() {
  const { t } = useLocale();
  const [visible, setVisible] = useState(true), [inView, setInView] = useState(true);
  useEffect(() => {
    const visibility = () => setVisible(document.visibilityState === 'visible'); visibility();
    document.addEventListener('visibilitychange', visibility);
    const hero = document.getElementById('guidelines-intro');
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (hero) observer.observe(hero);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  return <main className="page-shell guidelines-page" data-testid="guidelines-page">
    <header className="guide-hero" id="guidelines-intro" data-motion={visible && inView ? 'running' : 'paused'}>
      <div className="guide-hero-copy"><span className="guide-kicker"><Sparkles size={14}/>{t('社区规则')}</span><h1>{t('让每一盏小灯')}<br/><em>{t('被温柔以待')}</em></h1><p>{t('欢迎普通的梦想，也一起守护善意的回应。')}</p></div>
      <div className="guide-illustration" aria-hidden="true"><div className="guide-orbit guide-orbit-one"><i/></div><div className="guide-orbit guide-orbit-two"><i/></div><div className="guide-lantern"><span className="guide-lantern-paper"><i/></span><span className="guide-lantern-base"/><span className="guide-lantern-light"/></div><span className="guide-star guide-star-one">✦</span><span className="guide-star guide-star-two">✧</span><span className="guide-star guide-star-three">·</span></div>
      <div className="guide-promises"><span><Heart size={14}/>{t('小梦想，也值得被看见')}</span><span><MessageCircle size={14}/>{t('不同意见，也可以善意表达')}</span><span><ShieldCheck size={14}/>{t('保护彼此的隐私')}</span></div>
    </header>
    <div className="guide-layout"><aside className="guide-sidebar"><nav className="guide-toc" aria-label={t('规则目录')}><p>{t('一起守护这片星空')}</p>{sections.map((section,index)=><a key={section.id} href={`#rules-${section.id}`}><span aria-hidden="true">{String(index+1).padStart(2,'0')}</span>{t(section.label)}</a>)}</nav><p className="guide-updated">{t('更新于 2026 年 10 月 12 日')}</p></aside>
      <div className="guide-sections">
        <RuleSection index={0}><p className="guide-lead">{t('不需要一份商业计划，也不需要证明梦想足够伟大。想学一门手艺、试一个小创意，或解决日常的小麻烦，都可以从这里开始。')}</p><div className="guide-formats"><span>{t('愿望 5–1000 字符')}</span><span>{t('回应 2–1000 字符')}</span><span>{t('纯文字发布')}</span></div><p>{t('选择梦想、创意或需求，写清楚你正在想什么。领域按正文关键词推荐，可以自行修改；不需要另填标题或昵称。支持用不同语言表达，用户正文不会自动翻译。')}</p><p>{t('地点只是网络地区的示意，并不代表作者的精确位置；无法识别时也能发布。不要写下需要保密的方案或资料。')}</p></RuleSection>
        <RuleSection index={1}><p className="guide-lead">{t('可以喜欢，也可以不认同。请讨论想法，不攻击表达想法的人。给建议时保留尊重，不用嘲讽替别人定义梦想的价值。')}</p><p>{t('「支持」和「踩」表达不同态度，都可以取消。「我也有这个需求」记录相似经历。不同意见、低热度或踩的数量，都不会自动成为下架理由。')}</p><p>{t('欢迎不同文化、语言、经历和生活选择。对方没有回复、拒绝建议或关闭回应时，请尊重这条边界。')}</p></RuleSection>
        <RuleSection index={2}><p>{t('以下边界适用于愿望、回应及其他提交内容。我们依据具体内容和情境处理，不把正常讨论或求助等同于违规。')}</p><ul className="guide-boundaries">{boundaries.map(([title,body])=><li key={title}><span className="guide-boundary-mark" aria-hidden="true"/><div><h3>{t(title)}</h3><p>{t(body)}</p></div></li>)}</ul></RuleSection>
        <RuleSection index={3}><p className="guide-lead">{t('愿望详情里的回应经审核通过后公开。你可以跟帖、撤回自己的回应；作者可以感谢有帮助的内容，也可以随时关闭新回应。')}</p><div className="guide-soft-note"><ShieldCheck size={20}/><p>{t('交流不需要交换邮箱。邮箱仅用于登录、找回身份，以及自愿开启的新回应提醒，不会展示或转交给交流对象。')}</p></div><p>{t('新回应可在「我的灯 → 回应」查看。邮件提醒默认关闭，可随时取消；提醒邮件只带站内链接，不包含回应正文或其他用户的邮箱。')}</p><p>{t('本站只接受纯文本，不支持 HTML、可执行脚本、图片或附件。不要在正文中留下私人联系方式或索取他人的敏感信息。')}</p></RuleSection>
        <RuleSection index={4}><p className="guide-lead">{t('提交成功表示内容已保存。是否已经公开，以实际审核状态为准；你可以在「我的灯」查看自己的愿望和回应。')}</p><ol className="guide-review-steps"><li><span aria-hidden="true">1</span><div><h3>{t('低风险内容，可以自动通过')}</h3><p>{t('启用自动审核后，规则检查与机审判定为低风险的内容可以自动公开，让普通表达更快被看见。')}</p></div></li><li><span aria-hidden="true">2</span><div><h3>{t('有风险或不确定，交给人工')}</h3><p>{t('发现风险、判断不确定，或审核服务未配置、调用失败时，内容保持待审，交由人工复核。自动检查可能遗漏或误判，不保证零风险。')}</p></div></li><li><span aria-hidden="true">3</span><div><h3>{t('依据规则处理，保留复核机会')}</h3><p>{t('违规内容可能被拒绝或下架。人工处理可补充说明；有说明时会随结果展示，是否补充说明不影响你提出申诉。处理依据应是具体内容与适用规则。')}</p></div></li></ol><p>{t('公开愿望修改后会重新审核。作者自述的进展不是平台认证，受欢迎与否也不能代替内容审核。')}</p></RuleSection>
        <RuleSection index={5}><div className="guide-help-grid"><div><span className="guide-help-symbol" aria-hidden="true">↗</span><h3>{t('发现不合适的内容')}</h3><p>{t('愿望详情 → 更多操作 → 举报内容；回应下方 → 举报回应。请说明具体问题，举报会进入审核队列。')}</p></div><div><span className="guide-help-symbol" aria-hidden="true">↺</span><h3>{t('对自己的处理结果有疑问')}</h3><p>{t('我的灯 → 我的发布，或回应 → 我写的回应：在被拒绝、已下架的内容旁选择「申请复核」。提交申诉后，可在对应内容旁查看复核状态和处理结论。')}</p></div></div><p>{t('举报需要核查，不承诺立即处理，也不以数量代替判断。「不感兴趣」只影响你自己的浏览，不是举报。请勿滥用举报或申诉骚扰他人。')}</p><Link className="guide-inline-link" href="/my">{t('去我的灯查看')}<ArrowUpRight size={14}/></Link></RuleSection>
        <RuleSection index={6}><p>{t('这里帮助想法相遇，不提供融资、众筹、投资人认证或支付服务。请独立判断公开信息，不要仅凭热度、地区或作者自述作出资金决定。')}</p><div className="guide-care-note"><Heart size={18}/><p>{t('如果你或他人正面临紧急危险，请联系当地紧急服务、可信任的人或专业支持。不要等待本平台的异步回应或审核来获得紧急帮助。')}</p></div><p>{t('这些规则会随着社区的成长而更新。理解不同、守护隐私、认真对待彼此，是我们希望一直留下的部分。')}</p></RuleSection>
      </div>
    </div>
    <footer className="guide-footer"><div><Check size={17}/><span>{t('认真表达，温柔回应。')}</span></div><nav aria-label={t('继续探索')}><Link href="/privacy">{t('阅读隐私说明')}<ArrowUpRight size={14}/></Link><Link href="/">{t('回到星球')}<ArrowUpRight size={14}/></Link></nav></footer>
  </main>;
}
