'use client';

import { useLocale } from '@/lib/i18n';
import { useEffect, useRef, useState } from 'react';
import Modal from './modal';

type Challenge = { resolve: (token: string) => void; reject: (error: Error) => void };
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: Turnstile } }

const unavailable = '验证服务暂不可用，请稍后重试。';
const expired = '验证已过期，请重试。';
const failed = '验证未通过。请保持网络连接稳定后重试。如果正在使用代理，请确认网站和验证服务使用同一网络。';

function Widget({ onSuccess }: { onSuccess: (token: string) => void }) {
  const { t, locale } = useLocale();
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onSuccess);
  callback.current = onSuccess;
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!sitekey) return;
    let active = true;
    let id: string | undefined;
    let timeout: number | undefined;
    let script: HTMLScriptElement | null = null;
    setError(null);

    // A discarded or failed challenge must never resolve a later request.
    function fail(message: string, code?: string) {
      if (!active) return;
      active = false;
      setError({ message, code });
    }
    function failedToLoad() {
      if (!active) return;
      script?.remove();
      fail(unavailable);
    }
    function render() {
      if (!active || !container.current || id !== undefined) return;
      window.clearTimeout(timeout);
      if (!window.turnstile) return failedToLoad();
      try {
        id = window.turnstile.render(container.current, {
          sitekey, language: locale.toLowerCase(), theme: 'dark', size: 'flexible',
          retry: 'never', 'refresh-expired': 'manual', 'refresh-timeout': 'manual',
          callback(token: string) {
            if (!active) return;
            if (!token) return fail(unavailable);
            active = false;
            callback.current(token);
          },
          'error-callback'(code?: string) {
            fail(failed, code ? String(code) : undefined);
            return true;
          },
          'expired-callback': () => fail(expired),
          'timeout-callback': () => fail(expired),
          'unsupported-callback': () => fail(unavailable),
        });
        if (!id) fail(unavailable);
      } catch {
        fail(unavailable);
      }
    }

    if (window.turnstile) {
      render();
    } else {
      script = document.querySelector<HTMLScriptElement>('script[data-planet-turnstile]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.dataset.planetTurnstile = 'true';
        script.async = true;
      }
      script.addEventListener('load', render);
      script.addEventListener('error', failedToLoad);
      timeout = window.setTimeout(failedToLoad, 15000);
      if (!script.isConnected) document.head.appendChild(script);
    }

    return () => {
      active = false;
      window.clearTimeout(timeout);
      script?.removeEventListener('load', render);
      script?.removeEventListener('error', failedToLoad);
      if (script && !window.turnstile) script.remove();
      if (id) window.turnstile?.remove(id);
    };
  }, [attempt, locale, sitekey]);

  if (!sitekey) return <p role="alert">{t("人机验证尚未配置，请联系站点管理员。你的草稿仍会保留。")}</p>;
  return <>
    <div ref={container} key={attempt}/>
    {error && <>
      <div className="notice error" role="alert">
        <div>{t(error.message)}{error.code && <div><small>{t("错误代码 {code}", { code: error.code })}</small></div>}</div>
      </div>
      <button type="button" className="button button-secondary" onClick={() => setAttempt(value => value + 1)}>{t("重试")}</button>
    </>}
  </>;
}

export default function Captcha() {
  const { t } = useLocale();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const current = useRef<Challenge | null>(null);
  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      const next = (event as CustomEvent<Challenge>).detail;
      if (current.current) {
        next.reject(new Error('请先完成当前的人机验证'));
        return;
      }
      current.current = next;
      setChallenge(next);
    };
    window.addEventListener('planet:captcha', handler);
    return () => {
      window.removeEventListener('planet:captcha', handler);
      current.current?.reject(new Error('操作已取消'));
      current.current = null;
    };
  }, []);

  if (!challenge) return null;
  function finish(token?: string) {
    if (!challenge || current.current !== challenge) return;
    current.current = null;
    setChallenge(null);
    if (token) challenge.resolve(token);
    else challenge.reject(new Error('验证已取消，内容尚未提交，草稿已保留'));
  }
  return <div className="captcha-layer">
    <Modal title={t("保护每一盏真实的灯")} onClose={() => finish()} className="small-modal">
      <h2>{t("请完成一次验证")}</h2>
      <p>{t("这能帮助我们减少垃圾发布，让每一个认真的想法被看见。")}</p>
      <Widget onSuccess={finish}/>
    </Modal>
  </div>;
}
