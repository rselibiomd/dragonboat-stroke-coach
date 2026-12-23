const path = require('node:path');
const { test, expect } = require('@playwright/test');

const CLIP = path.join(__dirname, 'clip.webm');
const pageErrors = new WeakMap();

test.beforeEach(async ({ page }) => {
  const errors = [];
  pageErrors.set(page, errors);
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  await page.goto('/index.html');
});

test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page)).toEqual([]);
});

const pick = (page, id) => page.locator(`[data-option-id="${id}"]`).evaluate(element => element.click());
const openView = (page, view) => page.locator(`[data-app-view="${view}"]`).click();
const savedReviews = page => page.evaluate(() => JSON.parse(localStorage.getItem('kdbc-stroke-reviews-v1') || '[]'));

async function makeReview(page, { name = 'Test Paddler', corrections = ['catch-rushed'] } = {}) {
  await page.setInputFiles('#clipInput', CLIP);
  await expect(page.locator('#coachReview')).toBeVisible();
  await page.fill('#paddlerName', name);
  for (const id of corrections) await pick(page, id);
  await page.locator('#generateButton').click();
  await expect(page.locator('#resultPanel')).toBeVisible();
}

test('no screen scrolls sideways', async ({ page }) => {
  for (const view of ['review', 'technique', 'cues', 'drills', 'history']) {
    await openView(page, view);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(extra, view).toBeLessThanOrEqual(0);
  }
});

test('feedback contains the selected correction and its cue', async ({ page }) => {
  await makeReview(page, { corrections: ['setup-more-rotation'] });
  await expect(page.locator('#resultTitle')).toContainText('Test Paddler');
  await expect(page.locator('#prioritiesList')).toContainText('Create more of the set through rotation');
  await expect(page.locator('#cuesList')).toContainText('Rotate into the set.');
});

test('every correction gives complete drill advice', async ({ page }) => {
  await page.setInputFiles('#clipInput', CLIP);
  const problems = await page.evaluate(() => {
    const found = [];
    const names = new Set(KDBC_DRILL_LIST.drills.map(drill => drill.name));
    Object.values(phases).flatMap(phase => phase.corrections).forEach(correction => {
      if (!names.has(correction.drill)) found.push(`${correction.id}: "${correction.drill}" is not in the drill list`);
      state.selectedCorrections = [correction.id];
      generateFeedback();
      if (buildDetailedMessage(state.result).includes('undefined')) found.push(`${correction.id}: missing text in the message`);
    });
    return found;
  });
  expect(problems).toEqual([]);
});

test('the drill library shows every shared drill with coaching notes', async ({ page }) => {
  await openView(page, 'drills');
  const names = await page.evaluate(() => KDBC_DRILL_LIST.drills.map(drill => drill.name));
  await expect(page.locator('.drill-card13')).toHaveCount(names.length);
  expect(await page.evaluate(() => KDBC_DRILL_LIST.drills.filter(drill => !drillGuidance13[drill.name]).map(drill => drill.name))).toEqual([]);
  await page.fill('#drillSearch13', 'champagne');
  await expect(page.locator('.drill-card13')).toHaveCount(1);
});

test('shortlisted drills are passed to Training Builder', async ({ page }) => {
  await openView(page, 'drills');
  await page.locator('[data-use-drill="7-Up"]').click();
  await page.locator('[data-use-drill="Paddling Blind"]').click();
  await expect(page.locator('#shortlistCount13')).toHaveText('2');
  const transfer = await page.evaluate(() => buildTrainingTransfer13());
  expect(transfer.source).toBe('kdbc-stroke-review');
  expect(transfer.drills.map(drill => [drill.name, drill.limitedUse])).toEqual([['7-Up', false], ['Paddling Blind', true]]);
  for (const drill of transfer.drills) for (const key of ['how', 'useFor', 'setup', 'dose']) expect(drill[key]).toBeTruthy();
  await page.reload();
  await expect(page.locator('#shortlistCount13')).toHaveText('2');
});

test('a review is saved, reopened and deleted', async ({ page }) => {
  await makeReview(page, { name: 'Test <b>One</b>' });
  await page.fill('#editableFeedback', 'My edited message');
  await page.locator('#editableFeedback').blur();
  await expect.poll(async () => (await savedReviews(page)).map(review => [review.name, review.message])).toEqual([['Test <b>One</b>', 'My edited message']]);

  await page.reload();
  await openView(page, 'history');
  await expect(page.locator('.history-review')).toHaveCount(1);
  await expect(page.locator('#historyList b')).toHaveCount(0);
  await page.locator('[data-history-open]').click();
  await expect(page.locator('#editableFeedback')).toHaveValue('My edited message');

  await openView(page, 'history');
  await page.locator('[data-history-delete]').click();
  expect(await savedReviews(page)).toEqual([]);
});

test('an unfinished review can be picked up after closing the page', async ({ page }) => {
  await page.setInputFiles('#clipInput', CLIP);
  await page.fill('#paddlerName', 'Test Paddler');
  await pick(page, 'catch-rushed');
  await page.reload();
  await page.locator('[data-draft=restore]').click();
  expect(await page.evaluate(() => [els.paddlerName.value, state.selectedCorrections])).toEqual(['Test Paddler', ['catch-rushed']]);
});

test('a backup file restores deleted reviews and other files are refused', async ({ page }, info) => {
  await makeReview(page);
  await openView(page, 'history');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#historyBackup').click()]);
  const file = info.outputPath('backup.json');
  await download.saveAs(file);
  await page.locator('[data-history-delete]').click();
  await page.setInputFiles('#historyRestore', { name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.locator('#historyStatus')).not.toBeEmpty();
  expect(await savedReviews(page)).toEqual([]);
  await page.setInputFiles('#historyRestore', file);
  await expect.poll(async () => (await savedReviews(page)).length).toBe(1);
});

test('unreadable saved data does not stop the page from opening', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('kdbc-stroke-reviews-v1', 'not json');
    localStorage.setItem('kdbc-practice-shortlist-v1', 'not json');
  });
  await page.reload();
  await openView(page, 'history');
  await expect(page.locator('.history-review')).toHaveCount(0);
});
