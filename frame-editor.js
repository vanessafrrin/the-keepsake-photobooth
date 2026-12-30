// Frame decoration and photo filters shared by the preview and PNG export.
// The original frame artwork remains unchanged when headings are edited.
const FrameEditor = (() => {
  const FOOTER = '@vlfarch';
  const PALETTE = {
    paper: '#F4F4F1',
    ivory: '#E6E2D6',
    taupe: '#C2BCA9',
    wine: '#3B0510',
    espresso: '#2C1917',
    ink: '#1A181A',
    chocolate: '#221516'
  };

  // Header positions and default copy for each frame.
  const headers = {
    1: {
      text: 'yours, always.',
      patch: [50, 57, 500, 113],
      x: 300,
      y: 121,
      size: 74,
      max: 490,
      bg: PALETTE.paper,
      ink: PALETTE.wine
    },
    2: {
      text: 'the archive.',
      patch: [75, 34, 450, 110],
      x: 300,
      y: 90,
      size: 68,
      max: 445,
      bg: PALETTE.ink,
      ink: PALETTE.ivory
    },
    3: {
      text: 'after hours.',
      patch: [60, 56, 480, 136],
      x: 300,
      y: 125,
      size: 85,
      max: 490,
      bg: PALETTE.chocolate,
      ink: PALETTE.ivory
    },
    4: {
      text: 'little things.',
      patch: [61, 60, 478, 118],
      x: 300,
      y: 115,
      size: 77,
      max: 480,
      bg: PALETTE.ivory,
      ink: PALETTE.espresso
    },
    5: {
      text: 'memories.',
      patchShape: 'memory-tab',
      x: 62,
      y: 97,
      size: 56,
      max: 280,
      bg: PALETTE.ink,
      ink: PALETTE.ivory,
      align: 'left'
    },
    6: {
      text: '',
      ink: PALETTE.espresso,
      bg: PALETTE.paper,
      stamp: true,
      head: 107,
      foot: 53
    },
    7: {
      text: '',
      ink: PALETTE.espresso,
      bg: PALETTE.paper,
      stamp: true,
      head: 109,
      foot: 55
    },
    8: {
      text: '',
      ink: PALETTE.ivory,
      bg: PALETTE.wine,
      stamp: true,
      head: 109,
      foot: 55
    }
  };

  const footers = {
    1: {
      x: 300,
      y: 1762,
      size: 21,
      ink: PALETTE.wine,
      patch: [235, 1759, 130, 30],
      bg: PALETTE.paper
    },
    2: { x: 300, y: 1760, size: 20, ink: PALETTE.ivory },
    3: { x: 300, y: 1767, size: 20, ink: PALETTE.ivory },
    4: { x: 300, y: 1747, size: 21, ink: PALETTE.espresso },
    5: { x: 450, y: 1144, size: 20, ink: PALETTE.ivory }
  };

  const filters = [
    { id: 'original', name: 'Original', css: 'none' },
    { id: 'bw', name: 'Black & white', css: 'grayscale(1)' },
    { id: 'sepia', name: 'Sepia', css: 'sepia(.85)' },
    { id: 'warm', name: 'Warm', css: 'sepia(.2) saturate(1.15)' },
    { id: 'soft', name: 'Soft', css: 'contrast(.84) saturate(.85) brightness(1.06)' },
    { id: 'film', name: 'B&W film', css: 'grayscale(1) contrast(1.22)' }
  ];

  const clampChannel = (value) => Math.max(0, Math.min(255, value));

  function defaultHeader(template) {
    return headers[template.id].text;
  }

  function getLayout(template, heading) {
    const headerSpec = headers[template.id];
    const top = headerSpec.stamp && heading.trim() ? headerSpec.head : 0;
    const bottom = headerSpec.stamp ? headerSpec.foot : 0;

    return {
      width: template.width,
      height: template.height + top + bottom,
      top,
      bottom,
      slots: template.slots.map((slot) => ({ ...slot, y: slot.y + top }))
    };
  }

  // Apply a photo filter to the photo pixels before drawing the frame artwork.
  function applyFilter(context, filterId) {
    if (!filterId || filterId === 'original') {
      return;
    }

    const imageData = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
    const pixels = imageData.data;

    for (let index = 0; index < pixels.length; index += 4) {
      // Leave transparent photo windows untouched; frame art is painted afterward.
      if (!pixels[index + 3]) {
        continue;
      }

      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const luminance = .2126 * red + .7152 * green + .0722 * blue;
      let filteredRed = red;
      let filteredGreen = green;
      let filteredBlue = blue;

      switch (filterId) {
        case 'bw':
          filteredRed = filteredGreen = filteredBlue = luminance;
          break;
        case 'film':
          filteredRed = filteredGreen = filteredBlue = (luminance - 128) * 1.22 + 128;
          break;
        case 'sepia':
          filteredRed = red * .15 + (.393 * red + .769 * green + .189 * blue) * .85;
          filteredGreen = green * .15 + (.349 * red + .686 * green + .168 * blue) * .85;
          filteredBlue = blue * .15 + (.272 * red + .534 * green + .131 * blue) * .85;
          break;
        case 'warm':
          filteredRed = (red - luminance) * 1.12 + luminance + 9;
          filteredGreen = (green - luminance) * 1.08 + luminance + 2;
          filteredBlue = (blue - luminance) * 1.08 + luminance - 10;
          break;
        case 'soft':
          filteredRed = ((red - luminance) * .85 + luminance - 128) * .84 + 128 + 7;
          filteredGreen = ((green - luminance) * .85 + luminance - 128) * .84 + 128 + 7;
          filteredBlue = ((blue - luminance) * .85 + luminance - 128) * .84 + 128 + 7;
          break;
      }

      pixels[index] = clampChannel(filteredRed);
      pixels[index + 1] = clampChannel(filteredGreen);
      pixels[index + 2] = clampChannel(filteredBlue);
    }

    context.putImageData(imageData, 0, 0);
  }

  // Fit a heading into its panel while keeping it centered and on one line.
  function fitText(context, text, options) {
    const {
      x,
      y,
      size,
      max,
      ink,
      align = 'center',
      family = 'Cormorant',
      italic = true
    } = options;
    const heading = String(text || '').trim();

    if (!heading) {
      return;
    }

    context.save();
    context.fillStyle = ink;
    context.textAlign = align;
    context.textBaseline = 'middle';

    let fontSize = size;
    const setFont = () => {
      context.font = (italic ? 'italic ' : '') + fontSize + 'px ' + JSON.stringify(family);
    };

    setFont();
    while (context.measureText(heading).width > max && fontSize > 19) {
      fontSize--;
      setFont();
    }

    context.fillText(heading, x, y, max);
    context.restore();
  }

  // Extend stamp-style frames without shrinking their photo windows.
  function extendStamp(overlay, template, layout, createCanvas) {
    const extendedCanvas = createCanvas(layout.width, layout.height);
    const context = extendedCanvas.getContext('2d');
    const headerSpec = headers[template.id];
    const { width, height } = template;
    const { top, bottom, height: fullHeight } = layout;
    const edge = 18;

    context.drawImage(overlay, 0, top);
    context.fillStyle = headerSpec.bg;

    if (top) {
      context.fillRect(0, 0, width, top + edge);
      context.clearRect(0, 0, width, edge);
      context.drawImage(overlay, 0, 0, width, edge, 0, 0, width, edge);

      const topStripHeight = top + edge;
      context.clearRect(0, 0, edge, topStripHeight);
      context.clearRect(width - edge, 0, edge, topStripHeight);
      context.drawImage(overlay, 0, 0, edge, topStripHeight, 0, 0, edge, topStripHeight);
      context.drawImage(
        overlay,
        width - edge,
        0,
        edge,
        topStripHeight,
        width - edge,
        0,
        edge,
        topStripHeight
      );
    }

    if (bottom) {
      const bottomBandHeight = bottom + edge;
      const bottomBandTop = fullHeight - bottomBandHeight;
      context.fillRect(0, bottomBandTop, width, bottomBandHeight);
      context.clearRect(0, fullHeight - edge, width, edge);
      context.drawImage(overlay, 0, height - edge, width, edge, 0, fullHeight - edge, width, edge);
      context.clearRect(0, bottomBandTop, edge, bottomBandHeight);
      context.clearRect(width - edge, bottomBandTop, edge, bottomBandHeight);
      context.drawImage(
        overlay,
        0,
        height - bottomBandHeight,
        edge,
        bottomBandHeight,
        0,
        bottomBandTop,
        edge,
        bottomBandHeight
      );
      context.drawImage(
        overlay,
        width - edge,
        height - bottomBandHeight,
        edge,
        bottomBandHeight,
        width - edge,
        bottomBandTop,
        edge,
        bottomBandHeight
      );
    }

    return extendedCanvas;
  }

  // Mask the Memory Card text with its sloped tab shape, not a rectangle.
  function paintHeaderPatch(context, headerSpec) {
    context.fillStyle = headerSpec.bg;

    if (headerSpec.patchShape === 'memory-tab') {
      context.beginPath();
      context.moveTo(26, 55);
      context.quadraticCurveTo(26, 38, 43, 38);
      context.lineTo(325, 38);
      context.lineTo(410, 127);
      context.lineTo(26, 127);
      context.closePath();
      context.fill();
      return;
    }

    context.fillRect(...headerSpec.patch);
  }

  function paintOverlay(context, overlay, template, heading, layout, createCanvas) {
    const headerSpec = headers[template.id];
    const visibleHeading = String(heading ?? '').trim();

    if (headerSpec.stamp) {
      context.drawImage(extendStamp(overlay, template, layout, createCanvas), 0, 0);

      if (visibleHeading) {
        fitText(context, visibleHeading, {
          x: template.width / 2,
          y: layout.top * .55,
          size: 58,
          max: template.width - 74,
          ink: headerSpec.ink
        });
      }

      fitText(context, FOOTER, {
        x: template.width / 2,
        y: layout.height - layout.bottom * .54,
        size: 21,
        max: 260,
        ink: headerSpec.ink,
        family: 'DM Sans',
        italic: false
      });
      return;
    }

    context.drawImage(overlay, 0, 0);

    if (visibleHeading !== headerSpec.text) {
      // Remove baked-in header text with the panel color before drawing the edit.
      paintHeaderPatch(context, headerSpec);
      fitText(context, visibleHeading, headerSpec);
    }

    const footerSpec = footers[template.id];
    if (footerSpec.patch) {
      context.fillStyle = footerSpec.bg;
      context.fillRect(...footerSpec.patch);
    }

    fitText(context, FOOTER, {
      ...footerSpec,
      max: 260,
      family: 'DM Sans',
      italic: false
    });
  }

  return {
    FOOTER,
    filters,
    headers,
    defaultHeader,
    getLayout,
    applyFilter,
    paintOverlay
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = FrameEditor;
}
