import { expect, test } from '@playwright/test';
import { mockPublic } from './helpers/globe';

for (const [period, instant, file] of [
  ['白天', '2026-06-15T04:00:00Z', 'beijing-day.webp'],
  ['夜晚', '2026-06-15T16:00:00Z', 'beijing.webp'],
] as const) {
  test(`直达北京的${period}只请求对应时段的城市图`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(instant));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockPublic(page, []);
    await page.route('**/api/operations?action=publicScenes', route => route.fulfill({ json: { scenes: [] } }));
    const files = new Set<string>();
    page.on('request', request => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith('/assets/cities/')) files.add(path);
    });
    await page.goto('/?city=cn-beijing&webgl=off');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
    expect([...files]).toEqual([`/assets/cities/${file}`]);
    await page.getByRole('button', { name: '返回地图', exact: true }).click();
    await expect(page.getByTestId('city-transition')).toHaveCount(0);
    await expect(page.getByTestId('geographic-map')).toBeVisible();
  });
}
