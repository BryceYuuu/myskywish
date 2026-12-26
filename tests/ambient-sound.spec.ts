import { expect, test, type Page } from '@playwright/test';
import { mockPublic, sampleWish } from './helpers/globe';

// Observe real Web Audio output and source lifetimes, without adding a production debug API.
async function observeAudio(page: Page, blockFirstResume = false) {
  await page.addInitScript(({ blockFirstResume }) => {
    const probe = { contexts: 0, started: 0, live: 0, analysers: [] as AnalyserNode[], contextRefs: [] as AudioContext[] };
    Object.assign(window, { __ambientProbe: probe });
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      private firstResume = true;
      constructor(options?: AudioContextOptions) { super(options); probe.contexts++; probe.contextRefs.push(this); }
      resume() {
        if (blockFirstResume && this.firstResume) { this.firstResume = false; return Promise.reject(new DOMException('Autoplay requires interaction', 'NotAllowedError')); }
        return super.resume();
      }
      createBufferSource() {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        source.start = (...args: Parameters<AudioBufferSourceNode['start']>) => {
          start(...args); probe.started++; probe.live++;
          source.addEventListener('ended', () => { probe.live--; }, { once: true });
        };
        return source;
      }
      createGain() {
        const gain = super.createGain();
        const connect = gain.connect.bind(gain);
        gain.connect = ((destination: AudioNode, output?: number, input?: number) => {
          if (destination === this.destination) {
            const analyser = this.createAnalyser(); analyser.fftSize = 1024;
            probe.analysers.push(analyser); analyser.connect(destination);
            return connect(analyser, output, input);
          }
          return connect(destination, output, input);
        }) as typeof gain.connect;
        return gain;
      }
    };
  }, { blockFirstResume });
}

async function audioState(page: Page) {
  return page.evaluate(() => {
    const probe = (window as unknown as { __ambientProbe: { contexts: number; started: number; live: number; analysers: AnalyserNode[] } }).__ambientProbe;
    const energy = probe.analysers.reduce((total, analyser) => {
      const values = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(values);
      return total + values.reduce((sum, value) => sum + value * value, 0) / values.length;
    }, 0);
    return { contexts: probe.contexts, started: probe.started, live: probe.live, energy };
  });
}

test.beforeEach(async ({ page }) => {
  await mockPublic(page, [sampleWish('audio-demo')]);
  await observeAudio(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('每次打开随机换一种声音，轻柔播放且可一键关闭，跨页面不重新开启', async ({ page }) => {
  await page.goto('/explore');
  const audio = page.getByTestId('ambient-audio');
  await expect(audio).toHaveAttribute('data-status', /waiting|loading|playing/);
  await expect(audio).toHaveAttribute('data-volume', '0.22');
  const first = await audio.getAttribute('data-selected');
  // Ordinary page interaction unlocks a browser-blocked welcome.
  await page.getByRole('heading', { name: '今夜最亮', exact: true }).click();
  await expect(audio).toHaveAttribute('data-status', 'playing');
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  await page.getByTestId('ambient-sound-toggle').click();
  const panel = page.getByTestId('ambient-sound-panel');
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-sound-id]')).toHaveCount(11);
  const volume = page.getByTestId('ambient-audio-volume');
  await volume.fill('0');
  await expect.poll(async () => (await audioState(page)).energy).toBeLessThan(0.000000001);
  await volume.fill('45');
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  await page.keyboard.press('Escape');
  await page.getByTestId('ambient-quick-mute').click();
  await expect.poll(async () => (await audioState(page)).live).toBe(0);
  await expect.poll(async () => (await audioState(page)).energy).toBeLessThan(0.000000001);
  await page.getByRole('link', { name: '我的灯', exact: true }).click();
  await expect(audio).toHaveAttribute('data-status', 'paused');
  expect((await audioState(page)).contexts).toBe(1);
  await page.reload();
  await expect(audio).toHaveAttribute('data-status', /waiting|loading|playing/);
  if (new Date().getMonth() === 11) {
    await expect(audio).toHaveAttribute('data-selected', 'christmas');
  } else {
    expect(await audio.getAttribute('data-selected')).not.toBe(first);
  }
  await page.getByTestId('ambient-sound-toggle').click();
  await expect(page.getByTestId('ambient-audio-volume')).toHaveValue('45');
  await page.keyboard.press('Escape');
  await page.getByTestId('ambient-quick-mute').click();
  await expect(audio).toHaveAttribute('data-status', 'paused');
});

test('圣诞限定曲目按需下载，切换后只有一首循环播放', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/audio/christmas-')) requests.push(path);
  });
  await page.goto('/explore');
  await page.getByTestId('ambient-sound-toggle').click();
  const panel = page.getByTestId('ambient-sound-panel');
  const shelf = panel.getByRole('group', { name: '圣诞限定' });
  await expect(shelf.getByRole('button')).toHaveCount(3);
  await expect(panel.getByRole('group', { name: '选择自然声音' }).getByRole('button')).toHaveCount(8);
  expect(requests).toEqual([]);
  const audio = page.getByTestId('ambient-audio');
  for (const [id, title] of [['christmas-sleigh', '雪橇铃响'], ['christmas-snow', '初雪灯影']]) {
    const choice = shelf.getByRole('button', { name: title, exact: true });
    await choice.click();
    await expect(audio).toHaveAttribute('data-selected', id);
    await expect(audio).toHaveAttribute('data-status', 'playing');
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await audioState(page)).live).toBe(1);
    await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  }
  await shelf.getByRole('button', { name: '初雪灯影' }).click();
  await expect(audio).toHaveAttribute('data-status', 'paused');
  await expect.poll(async () => (await audioState(page)).live).toBe(0);
  await shelf.getByRole('button', { name: '雪橇铃响' }).click();
  await expect(audio).toHaveAttribute('data-status', 'playing');
  expect(requests).toEqual(['/audio/christmas-sleigh.mp3', '/audio/christmas-snow.mp3']);
});

test('拒绝自动播放时真实等待，先关声音会取消后续交互播放', async ({ page }) => {
  await observeAudio(page, true);
  await page.goto('/explore');
  const audio = page.getByTestId('ambient-audio');
  await expect(audio).toHaveAttribute('data-status', 'waiting');
  await expect(audio).toHaveAttribute('data-playing', 'false');
  await expect(audio).toHaveAttribute('data-loading', 'false');
  expect((await audioState(page)).started).toBe(0);
  await page.getByTestId('ambient-quick-mute').click();
  await page.getByRole('heading', { name: '今夜最亮', exact: true }).click();
  await expect(audio).toHaveAttribute('data-status', 'paused');
  await page.waitForTimeout(500);
  expect((await audioState(page)).started).toBe(0);
  await page.getByTestId('ambient-quick-mute').click();
  await expect(audio).toHaveAttribute('data-status', 'playing');
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
});

test('浏览器拒绝初次自动播放后，普通页面交互可接续一次播放', async ({ page }) => {
  await observeAudio(page, true);
  await page.goto('/explore');
  const audio = page.getByTestId('ambient-audio');
  await expect(audio).toHaveAttribute('data-status', 'waiting');
  await page.getByRole('heading', { name: '今夜最亮', exact: true }).click();
  await expect(audio).toHaveAttribute('data-status', 'playing');
  await page.getByRole('heading', { name: '今夜最亮', exact: true }).click();
  await expect.poll(async () => (await audioState(page)).live).toBe(1);
  expect((await audioState(page)).started).toBe(1);
});

test('等待播放时声音面板提供播放按钮，点击后立即开始', async ({ page }) => {
  await observeAudio(page, true);
  await page.goto('/explore');
  const audio = page.getByTestId('ambient-audio');
  await expect(audio).toHaveAttribute('data-status', 'waiting');
  await page.getByTestId('ambient-sound-toggle').click();
  const playback = page.getByTestId('ambient-audio-playback');
  await expect(playback).toHaveAttribute('aria-label', '播放声音');
  await playback.click();
  await expect(audio).toHaveAttribute('data-status', 'playing');
  await expect(playback).toHaveAttribute('aria-label', '暂停声音');
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
});

test.describe('手机触摸启动', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('第一次轻触结束后接续欢迎声音', async ({ page }) => {
    await observeAudio(page, true);
    await page.goto('/explore');
    const audio = page.getByTestId('ambient-audio');
    await expect(audio).toHaveAttribute('data-status', 'waiting');
    await page.getByRole('heading', { name: '今夜最亮', exact: true }).tap();
    await expect(audio).toHaveAttribute('data-status', 'playing');
    await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
    expect((await audioState(page)).started).toBe(1);
  });
});

test('切歌和跨页面保持单一播放，暂停取消尚未载入的声音', async ({ page }) => {
  await page.goto('/explore');
  await page.getByTestId('ambient-sound-toggle').click();
  await page.locator('[data-sound-id="rain"]').click();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'playing');
  await page.locator('[data-sound-id="forest"]').click();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-selected', 'forest');
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'playing');
  await expect.poll(async () => (await audioState(page)).live).toBe(1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('ambient-sound-panel')).not.toBeVisible();
  await expect(page.getByTestId('ambient-sound-toggle')).toBeFocused();
  await page.getByRole('link', { name: '我的灯', exact: true }).click();
  await expect(page).toHaveURL(/\/my$/);
  expect((await audioState(page)).contexts).toBe(1);
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  await page.getByTestId('ambient-sound-toggle').click();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/audio/*ocean*', async route => { await gate; await route.continue().catch(() => {}); });
  await page.locator('[data-sound-id="ocean"]').click();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'loading');
  await page.getByTestId('ambient-audio-playback').click();
  const startsAtPause = (await audioState(page)).started;
  release();
  await expect.poll(async () => (await audioState(page)).live).toBe(0);
  // Give the released fetch a chance to finish; it must never start a late source.
  await page.waitForTimeout(500);
  expect((await audioState(page)).started).toBe(startsAtPause);
  await expect(page.getByTestId('ambient-audio')).not.toHaveAttribute('data-status', 'playing');
});

test('声音载入失败能重试，不留下无声却显示播放中的状态', async ({ page }) => {
  await page.route('**/audio/*night*', route => route.abort());
  await page.goto('/explore');
  await page.getByTestId('ambient-sound-toggle').click();
  await page.locator('[data-sound-id="night"]').click();
  await expect(page.getByTestId('ambient-sound-panel').getByRole('alert')).toBeVisible();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'error');
  await expect.poll(async () => (await audioState(page)).live).toBe(0);
  await page.unroute('**/audio/*night*');
  await page.getByTestId('ambient-audio-playback').click();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'playing');
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  await page.getByTestId('ambient-audio-playback').click();
});

test('系统中断声音后显示暂停，用户明确点击才继续', async ({ page }) => {
  await page.goto('/explore');
  await page.getByTestId('ambient-sound-toggle').click();
  await page.locator('[data-sound-id="rain"]').click();
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  await page.evaluate(async () => {
    const probe = (window as unknown as { __ambientProbe: { contextRefs: AudioContext[] } }).__ambientProbe;
    await probe.contextRefs[0].suspend();
  });
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'paused');
  await expect(page.getByTestId('ambient-audio-playback')).toHaveAttribute('aria-label', '播放声音');
  await page.getByTestId('ambient-audio-playback').click();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', 'playing');
  await expect.poll(async () => (await audioState(page)).energy).toBeGreaterThan(0.0000001);
  await expect.poll(async () => (await audioState(page)).live).toBe(1);
  await page.getByTestId('ambient-audio-playback').click();
});

test('手机四种语言的声音面板完整可用且无横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/explore');
  for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) {
    await page.locator('.language-switcher select').selectOption(locale);
    await page.getByTestId('ambient-sound-toggle').click();
    const panel = page.getByTestId('ambient-sound-panel');
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(8);
    expect(box!.x + box!.width).toBeLessThanOrEqual(352);
    expect(box!.y + box!.height).toBeLessThanOrEqual(740);
    await expect(page.getByTestId('ambient-audio-volume')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.keyboard.press('Escape');
  }
});
