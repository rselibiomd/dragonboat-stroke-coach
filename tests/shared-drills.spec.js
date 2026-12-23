const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
require('../shared-drills.js');

const OTHER_COPY = 'https://raw.githubusercontent.com/rselibiomd/dragon-boat-training-builder/main/app/shared-drills.js';

test('the drill list matches the copy in Training Builder', async ({}, info) => {
  test.skip(info.project.name !== 'desktop', 'one check is enough');
  const response = await fetch(OTHER_COPY).catch(() => null);
  test.skip(!response?.ok, 'the other copy could not be read');
  const theirs = await response.text();
  const ours = fs.readFileSync(path.join(__dirname, '../shared-drills.js'), 'utf8');
  const theirVersion = Number(theirs.match(/version: (\d+)/)[1]);
  const { version } = globalThis.KDBC_DRILL_LIST;
  expect(version, 'Training Builder has a newer drill list: copy its shared-drills.js here').toBeGreaterThanOrEqual(theirVersion);
  if (version === theirVersion) expect(ours === theirs, 'the lists differ: raise the version and copy the file to the other repository').toBe(true);
});
