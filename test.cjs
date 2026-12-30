// Optional browser smoke test. Install Playwright and start the local server first.
// CHROMIUM_PATH can point to a local Chromium executable.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const templates = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'assets/frames/photo-slots.json'), 'utf8')
).templates;

async function createPhotoFixtures(page) {
  return page.evaluate(() => Array.from({ length: 4 }, (_, index) => {
    const photoCanvas = document.createElement('canvas');
    photoCanvas.width = 500;
    photoCanvas.height = 400;

    const context = photoCanvas.getContext('2d');
    context.fillStyle = ['#b77368', '#7ca59b', '#8f84b5', '#c4b068'][index];
    context.fillRect(0, 0, photoCanvas.width, photoCanvas.height);
    context.fillStyle = '#fff';
    context.font = '52px sans-serif';
    context.fillText('Test ' + (index + 1), 120, 200);

    return photoCanvas.toDataURL('image/png').split(',')[1];
  }));
}

async function uploadTemplatePhotos(page, template, fixtureImages) {
  const files = fixtureImages.slice(0, template.slots.length).map((base64, index) => ({
    name: 'test-' + index + '.png',
    mimeType: 'image/png',
    buffer: Buffer.from(base64, 'base64')
  }));

  await page.locator('#photo-input').setInputFiles(files);
  await page.locator('#make-strip').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('#make-strip').disabled);
  await page.locator('#make-strip').click();
  await page.waitForFunction(() => !document.querySelector('#download-strip').disabled);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: [
      '--no-sandbox',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream'
    ]
  });
  const browserContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    permissions: ['camera']
  });
  const page = await browserContext.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto(process.env.TEST_URL || 'http://localhost:8000');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(os.tmpdir(), 'keepsake-desktop.png') });

  const fixtureImages = await createPhotoFixtures(page);

  for (let index = 0; index < templates.length; index++) {
    if (index > 0) {
      await page.locator('#result [data-home]').click();
    }

    await page.locator('#start-upload').click();
    assert.equal(await page.locator('.template-card').count(), 8);
    await page.locator('.template-card').nth(index).click();
    await uploadTemplatePhotos(page, templates[index], fixtureImages);

    const firstSlot = templates[index].slots[0];
    const canvasInfo = await page.locator('#strip-canvas').evaluate((canvas, slot) => ({
      width: canvas.width,
      height: canvas.height,
      alpha: canvas.getContext('2d').getImageData(
        slot.x + Math.floor(slot.width / 2),
        slot.y + Math.floor(slot.height / 2),
        1,
        1
      ).data[3],
      edge: canvas.getContext('2d').getImageData(25, 0, 1, 1).data[3]
    }), firstSlot);

    const extraHeight = index === 5 ? 53 : index === 6 || index === 7 ? 55 : 0;
    assert.equal(canvasInfo.width, templates[index].width);
    assert.equal(canvasInfo.height, templates[index].height + extraHeight);
    assert.equal(canvasInfo.alpha, 255);

    if (index === 5) {
      assert.equal(canvasInfo.edge, 0);
    }

    console.log(
      'PASS frame ' + (index + 1) + ' (' + canvasInfo.width + 'x' + canvasInfo.height + ')'
    );

    if (index === 0) {
      await page.locator('#header-input').fill('summer with you.');
      await page.waitForFunction(() => !document.querySelector('#download-strip').disabled);
      await page.locator('#result [data-filter="bw"]').click();
      await page.waitForFunction(() => !document.querySelector('#download-strip').disabled);

      const pixel = await page.locator('#strip-canvas').evaluate((canvas) => {
        return Array.from(canvas.getContext('2d').getImageData(140, 340, 1, 1).data);
      });
      assert.equal(pixel[0], pixel[1]);
      assert.equal(pixel[1], pixel[2]);

      const downloadPromise = page.waitForEvent('download');
      await page.locator('#download-strip').click();
      const download = await downloadPromise;
      assert.match(download.suggestedFilename(), /\.png$/);
      await page.screenshot({ path: path.join(os.tmpdir(), 'keepsake-result.png') });
    }
  }

  await page.locator('#result [data-home]').click();
  await page.locator('#start-camera').click();
  await page.locator('.template-card').nth(5).click();
  await page.locator('#enable-camera').click();
  await page.waitForFunction(() => !document.querySelector('#take-photo').disabled);
  await page.locator('#take-photo').click();
  await page.waitForFunction(() => {
    return document.querySelector('#photo-count').textContent.trim() === '1 / 2';
  });
  await page.locator('#take-photo').click();
  await page.waitForFunction(() => !document.querySelector('#make-strip').disabled);
  await page.locator('#make-strip').click();
  await page.waitForFunction(() => !document.querySelector('#download-strip').disabled);
  assert.equal(await page.locator('#strip-canvas').evaluate((canvas) => canvas.width), 600);
  console.log('PASS camera with simulated webcam, two shots');

  await page.locator('#result [data-home]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(os.tmpdir(), 'keepsake-mobile.png') });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);

  await page.locator('#start-upload').click();
  await page.screenshot({
    path: path.join(os.tmpdir(), 'keepsake-mobile-frames.png'),
    fullPage: true
  });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(pageErrors, []);
  console.log('PASS desktop/mobile layouts with no JavaScript errors');

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
