// Optional rendering test: install @napi-rs/canvas before running this file.
// Run with: node test-frames.cjs
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function main() {
  const scriptSource = fs.readFileSync(path.join(__dirname, 'script.js'), 'utf8');
  const drawCoverStart = scriptSource.indexOf('function drawCover(');
  const renderStripStart = scriptSource.indexOf('async function renderStrip()', drawCoverStart);
  const drawCover = vm.runInNewContext(
    '(' + scriptSource.slice(drawCoverStart, renderStripStart).trim() + ')'
  );
  const metadata = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'assets/frames/photo-slots.json'), 'utf8')
  ).templates;
  const colors = ['#a95b5b', '#577763', '#82729a', '#ac994b'];
  const testPhotos = [];

  for (const color of colors) {
    const photoCanvas = createCanvas(910, 610);
    const context = photoCanvas.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0, 0, photoCanvas.width, photoCanvas.height);
    testPhotos.push(await loadImage(photoCanvas.toBuffer('image/png')));
  }

  for (const template of metadata) {
    const frameImage = await loadImage(
      path.join(__dirname, 'assets/frames', template.file)
    );
    assert.equal(frameImage.width, template.width);
    assert.equal(frameImage.height, template.height);

    const outputCanvas = createCanvas(template.width, template.height);
    const context = outputCanvas.getContext('2d');
    context.drawImage(frameImage, 0, 0);

    for (const slot of template.slots) {
      // Each photo window should be transparent in the frame artwork.
      const centerPixel = context.getImageData(
        slot.x + Math.floor(slot.width / 2),
        slot.y + Math.floor(slot.height / 2),
        1,
        1
      ).data;
      assert.equal(centerPixel[3], 0, template.file + ' opaque slot ' + slot.photo);
    }

    context.clearRect(0, 0, template.width, template.height);
    template.slots.forEach((slot, index) => drawCover(context, testPhotos[index], slot));
    context.drawImage(frameImage, 0, 0);

    template.slots.forEach((slot) => {
      const centerAlpha = context.getImageData(
        slot.x + Math.floor(slot.width / 2),
        slot.y + Math.floor(slot.height / 2),
        1,
        1
      ).data[3];
      assert.equal(centerAlpha, 255);
    });

    if (template.file.startsWith('06_') ||
        template.file.startsWith('07_') ||
        template.file.startsWith('08_')) {
      assert.equal(context.getImageData(27, 0, 1, 1).data[3], 0,
        'Preserve stamp cutout in ' + template.file);
    }

    assert.ok(outputCanvas.toBuffer('image/png').length > 100);
    console.log(
      'PASS ' + template.file + ' — ' + template.width + '×' + template.height +
      ', ' + template.slots.length + ' photo openings'
    );
  }

  console.log('All eight overlays and crop/clip exports verified.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
