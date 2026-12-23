const path = require('node:path');
const { test, expect } = require('@playwright/test');

const CLIP = path.join(__dirname, 'clip.webm');

async function openWithSavedCopy(page, url = '/') {
  await page.goto(url);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
  });
}

const savedPaths = page => page.evaluate(async () => {
  const name = (await caches.keys()).find(key => key.startsWith('kdbc-stroke-review-'));
  return (await (await caches.open(name)).keys()).map(request => new URL(request.url).pathname);
});

test('every file the page loads is in the saved copy', async ({ page }) => {
  await openWithSavedCopy(page);
  const loaded = await page.evaluate(() => [...document.querySelectorAll('script[src], link[rel="stylesheet"], img[src]')]
    .map(element => new URL(element.src || element.href))
    .filter(url => url.origin === location.origin)
    .map(url => url.pathname));
  expect(loaded.length).toBeGreaterThan(20);
  expect(await savedPaths(page)).toEqual(expect.arrayContaining(loaded));
});

test('a review can be done and saved without a signal', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await openWithSavedCopy(page);
  await context.setOffline(true);
  for (const url of ['/', '/index.html', '/?from=home']) {
    await page.goto(url);
    await expect(page.locator('[data-app-view="review"]')).toBeVisible();
  }
  await page.setInputFiles('#clipInput', CLIP);
  await expect(page.locator('#coachReview')).toBeVisible();
  await page.fill('#paddlerName', 'Test Paddler');
  await page.locator('[data-option-id="catch-rushed"]').evaluate(element => element.click());
  await page.locator('#generateButton').click();
  await expect(page.locator('#resultPanel')).toBeVisible();
  await page.locator('[data-app-view="drills"]').click();
  await expect(page.locator('body')).toContainText('Frankenstein');
  expect(errors).toEqual([]);
});

test('Winter Perg and Coach Tools keep their own offline copies', async ({ page, context }) => {
  await page.goto('/perg/');
  await page.evaluate(async () => {
    await (await caches.open('winter-perg-v0')).put('/perg/marker', new Response('perg'));
    await (await caches.open('kdbc-coach-tools-v0')).put('/marker', new Response('tools'));
    await (await caches.open('kdbc-stroke-review-v0')).put('/marker', new Response('old'));
  });
  await openWithSavedCopy(page);
  await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain('kdbc-stroke-review-v0');
  expect(await page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining(['winter-perg-v0', 'kdbc-coach-tools-v0']));

  await page.goto('/perg/');
  expect((await savedPaths(page)).filter(file => file.startsWith('/perg'))).toEqual([]);
  // Perg only registers its own copy on https, so do it here to check the two side by side.
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.register('/perg/sw.js');
    const worker = registration.installing || registration.waiting || registration.active;
    if (worker.state !== 'activated') await new Promise(resolve => worker.addEventListener('statechange', () => worker.state === 'activated' && resolve()));
  });
  await context.setOffline(true);
  await page.goto('/perg/');
  await expect(page).toHaveTitle(/Perg/i);
  await page.goto('/');
  await expect(page).toHaveTitle(/Stroke Review/);
});
