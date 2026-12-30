// Optional frame-editor test: install @napi-rs/canvas before running this file.
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const editor = require('./frame-editor.js');

GlobalFonts.registerFromPath(path.join(__dirname, 'assets/fonts/cormorant-regular.ttf'), 'Cormorant');
GlobalFonts.registerFromPath(path.join(__dirname, 'assets/fonts/cormorant-italic.ttf'), 'Cormorant');
GlobalFonts.registerFromPath(path.join(__dirname, 'assets/fonts/dm-sans-regular.ttf'), 'DM Sans');

const scriptSource = fs.readFileSync(path.join(__dirname, 'script.js'), 'utf8');
const drawCoverStart = scriptSource.indexOf('function drawCover(');
const renderStripStart = scriptSource.indexOf('async function renderStrip()', drawCoverStart);
const drawCover = vm.runInNewContext(
  '(' + scriptSource.slice(drawCoverStart, renderStripStart).trim() + ')'
);
const templates = vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, 'templates.js'), 'utf8') + '\nTEMPLATES'
);

async function main() {
  const testPhotos = [];

  for (let index = 0; index < 4; index++) {
    const photoCanvas = createCanvas(820, 680);
    const context = photoCanvas.getContext('2d');
    context.fillStyle = ['#b65c6a', '#75917c', '#7284ad', '#b5a078'][index];
    context.fillRect(0, 0, photoCanvas.width, photoCanvas.height);
    context.fillStyle = '#F4F4F1';
    context.font = '54px DM Sans';
    context.textAlign = 'center';
    context.fillText('Photo ' + (index + 1), 410, 340);
    testPhotos.push(await loadImage(photoCanvas.toBuffer('image/png')));
  }

  for (const template of templates) {
    const frameImage = await loadImage(
      path.join(__dirname, 'assets/frames', template.file)
    );

    for (const heading of [editor.defaultHeader(template), 'summer with you.', '']) {
      const layout = editor.getLayout(template, heading);
      assert.equal(layout.width, template.width);
      assert.equal(layout.slots.length, template.slots.length);
      layout.slots.forEach((slot, index) => {
        assert.equal(slot.width, template.slots[index].width);
        assert.equal(slot.height, template.slots[index].height);
      });

      const outputCanvas = createCanvas(layout.width, layout.height);
      const context = outputCanvas.getContext('2d');
      layout.slots.forEach((slot, index) => drawCover(context, testPhotos[index], slot));
      editor.applyFilter(context, 'bw');
      editor.paintOverlay(context, frameImage, template, heading, layout, createCanvas);

      for (const slot of layout.slots) {
        // Sample inside each photo, away from text and borders.
        const pixel = context.getImageData(
          slot.x + Math.floor(slot.width * .3),
          slot.y + Math.floor(slot.height * .3),
          1,
          1
        ).data;
        assert.equal(pixel[3], 255);
        assert.equal(pixel[0], pixel[1]);
        assert.equal(pixel[1], pixel[2]);
      }

      if (template.id >= 6) {
        assert.equal(context.getImageData(27, 0, 1, 1).data[3], 0);
        assert.equal(context.getImageData(27, layout.height - 1, 1, 1).data[3], 0);
      }

      if (heading === 'summer with you.') {
        // Save synthetic checks for optional visual inspection.
        fs.writeFileSync(
          '/tmp/vanessa-editor-' + template.id + '.png',
          outputCanvas.toBuffer('image/png')
        );
      }
    }

    console.log(
      'PASS template ' + template.id + ': default, custom, and blank headings; ' +
      'grayscale and slot sizes'
    );
  }

  const pixelCanvas = createCanvas(1, 1);
  const context = pixelCanvas.getContext('2d');

  for (const filter of editor.filters) {
    context.fillStyle = '#C35B78';
    context.fillRect(0, 0, 1, 1);
    editor.applyFilter(context, filter.id);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    assert.equal(pixel[3], 255);
    console.log('PASS filter ' + filter.name + ': ' + Array.from(pixel));
  }

  console.log('All frame-editor tests passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
