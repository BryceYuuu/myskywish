import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { generateStaticParams, GET } from '../src/app/i18n/[locale]/route';
import { LocaleProvider, useLocale } from '../src/lib/i18n';
import { messages } from '../src/lib/i18n-catalog.server';
import { loadDictionary } from '../src/lib/i18n-loader';

function languageResponse(locale: string) {
  return GET(new Request(`https://example.org/i18n/${locale}`), { params: Promise.resolve({ locale }) });
}

test('简中首屏直接使用原文和插值，不请求语言包', t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected network request'); });
  function Sample() {
    const { locale, t } = useLocale();
    return createElement('span', { lang: locale }, t('错误代码 {code}', { code: 42 }));
  }
  const markup = renderToStaticMarkup(createElement(LocaleProvider, { children: createElement(Sample) }));
  assert.equal(markup, '<span lang="zh-CN">错误代码 42</span>');
  assert.equal(network.mock.callCount(), 0);
});

test('静态语言包只包含所选语言，并保留全部自定义词条', async () => {
  const params = generateStaticParams();
  assert.deepEqual(params.map(item => item.locale).sort(), ['en', 'ja', 'zh-TW']);
  for (const { locale } of params) {
    const response = await languageResponse(locale);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Cache-Control') ?? '', /public, max-age=86400/);
    const data = await response.json();
    assert.equal(data.locale, locale);
    assert.equal(Object.keys(data.dictionary).length, Object.keys(messages).length);
    for (const [key, entry] of Object.entries(messages)) {
      assert.equal(data.dictionary[key], entry[locale], key);
    }
  }
  assert.equal((await languageResponse('zh-CN')).status, 404);
  assert.equal((await languageResponse('unknown')).status, 404);
});

test('并发切换复用同一份语言包，短暂网络故障后重试且保留版本号', async t => {
  const urls: string[] = [];
  t.mock.method(globalThis, 'fetch', (url: string) => {
    urls.push(url);
    if (urls.length === 1) throw new TypeError('offline');
    return languageResponse('en');
  });
  const first = loadDictionary('en');
  assert.equal(loadDictionary('en'), first);
  const dictionary = await first;
  assert.equal(dictionary['错误代码 {code}'], 'Error code {code}');
  assert.equal(await loadDictionary('en'), dictionary);
  assert.equal(urls.length, 2);
  assert.match(urls[0], /^\/i18n\/en\?v=.+$/);
  assert.equal(urls[1], urls[0]);
});

test('错误语言的响应不会生效，失败后可重新选择', async t => {
  let valid = false;
  t.mock.method(globalThis, 'fetch', () => languageResponse(valid ? 'ja' : 'en'));
  await assert.rejects(loadDictionary('ja'), /Invalid translation dictionary/);
  valid = true;
  assert.equal((await loadDictionary('ja'))['语言'], '言語');
});
