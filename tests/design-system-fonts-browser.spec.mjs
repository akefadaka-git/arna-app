import { expect, test } from '@playwright/test';

const baseUrl = process.env.ARNA_FONT_TEST_URL ?? 'http://127.0.0.1:4176';

test('Amharic, English and monospaced variable fonts load from same-origin assets', async ({ page }) => {
  const responses = new Map();
  page.on('response', (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.startsWith('/fonts/')) responses.set(pathname, response.status());
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL('/tests/fixtures/design-system-fonts.html', baseUrl).toString());
  const result = await page.evaluate(async () => {
    const samples = [
      { family: 'Noto Sans Ethiopic', text: 'ማሌ ዓርና አክሲዮን ማኅበር', weight: 400 },
      { family: 'Inter', text: 'Maale Arna Smart System 2026', weight: 400 },
      { family: 'JetBrains Mono', text: 'const arna = 2026;', weight: 500 },
    ];
    const loaded = [];
    for (const item of samples) {
      const descriptor = item.weight + ' 18px "' + item.family + '"';
      const faces = await document.fonts.load(descriptor, item.text);
      loaded.push({
        family: item.family,
        faceCount: faces.length,
        statuses: faces.map((face) => face.status),
        check: document.fonts.check(descriptor, item.text),
      });
    }
    await document.fonts.ready;
    return {
      loaded,
      amharicStack: getComputedStyle(document.querySelector('#amharic')).fontFamily,
      englishStack: getComputedStyle(document.querySelector('#english')).fontFamily,
      monoStack: getComputedStyle(document.querySelector('#mono')).fontFamily,
    };
  });

  expect(result.loaded).toHaveLength(3);
  for (const face of result.loaded) {
    expect(face.faceCount, face.family).toBeGreaterThan(0);
    expect(face.statuses.every((status) => status === 'loaded'), face.family).toBe(true);
    expect(face.check, face.family).toBe(true);
  }
  expect(result.amharicStack).toContain('Noto Sans Ethiopic');
  expect(result.englishStack).toContain('Inter');
  expect(result.monoStack).toContain('JetBrains Mono');
  expect(responses.get('/fonts/noto-sans-ethiopic-variable.ttf')).toBe(200);
  expect(responses.get('/fonts/inter-variable.woff2')).toBe(200);
  expect(responses.get('/fonts/jetbrains-mono-variable.ttf')).toBe(200);
});
