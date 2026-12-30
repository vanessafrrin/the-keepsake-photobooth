// The Keepsake Photobooth — browser-only photo capture, editing, and export.

// Shared elements and session state.
const getElement = (selector) => document.querySelector(selector);
const screens = [...document.querySelectorAll('.screen')];
const cameraVideo = getElement('#video');
const stripCanvas = getElement('#strip-canvas');
const frameImageCache = new Map();

const state = {
  mode: 'upload',
  template: null,
  photos: [],
  stream: null,
  busy: false,
  timerToken: 0,
  renderToken: 0,
  screen: 'home',
  filter: 'original',
  headers: {}
};

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Frame and editor helpers.
function getHeaderValue(template) {
  return Object.prototype.hasOwnProperty.call(state.headers, template.id)
    ? state.headers[template.id]
    : FrameEditor.defaultHeader(template);
}

function getFilterCss() {
  return FrameEditor.filters.find((filter) => filter.id === state.filter)?.css || 'none';
}

function syncFilterControls() {
  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.filter === state.filter));
  });

  cameraVideo.style.filter = getFilterCss();
  document.querySelectorAll('img.photo-thumb').forEach((image) => {
    image.style.filter = getFilterCss();
  });
}

function renderFilterControls() {
  document.querySelectorAll('[data-filter-options]').forEach((container) => {
    container.replaceChildren();

    FrameEditor.filters.forEach((filter) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter-option';
      button.dataset.filter = filter.id;
      button.textContent = filter.name;

      button.addEventListener('click', () => {
        state.filter = filter.id;
        syncFilterControls();

        if (state.screen === 'result') {
          renderStrip();
        }
      });

      container.append(button);
    });
  });

  syncFilterControls();
}

function syncHeaderControl() {
  if (state.template) {
    getElement('#header-input').value = getHeaderValue(state.template);
  }
}

function resetEditor() {
  state.filter = 'original';
  state.headers = {};
  syncFilterControls();
}

// Screen navigation and frame selection.
function showScreen(screenId) {
  state.screen = screenId;

  screens.forEach((screen) => {
    screen.hidden = screen.id !== screenId;
  });

  window.scrollTo({ top: 0, behavior: 'instant' });

  const heading = getElement('#' + screenId).querySelector('h1, h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

function stopCamera() {
  state.timerToken++;
  state.busy = false;

  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
  }

  state.stream = null;
  cameraVideo.srcObject = null;
  cameraVideo.classList.remove('active');
  getElement('#camera-placeholder').hidden = false;
  getElement('#countdown').hidden = true;
  getElement('#enable-camera').disabled = false;
  getElement('#enable-camera').textContent = 'Enable camera';
  getElement('#take-photo').disabled = true;
}

function returnHome() {
  stopCamera();
  state.photos = [];
  state.template = null;
  resetEditor();
  state.renderToken++;
  showScreen('home');
}

function startPhotobooth(mode) {
  stopCamera();
  state.mode = mode;
  state.template = null;
  state.photos = [];
  resetEditor();
  showScreen('select');
}

function getFrameAsset(template) {
  return 'assets/frames/' + template.file;
}

function getPreviewAsset(template) {
  return 'assets/previews/' + template.file;
}

function renderTemplates() {
  const grid = getElement('#template-grid');

  TEMPLATES.forEach((template) => {
    const button = document.createElement('button');
    button.className = 'template-card';
    button.type = 'button';

    const artwork = document.createElement('div');
    artwork.className = 'frame-image';

    const image = new Image();
    image.src = getPreviewAsset(template);
    image.alt = '';
    artwork.append(image);

    const label = document.createElement('strong');
    label.textContent = template.name;

    const photoCount = document.createElement('small');
    photoCount.textContent = template.slots.length + ' photos';

    button.append(artwork, label, photoCount);
    button.addEventListener('click', () => selectTemplate(template));
    grid.append(button);
  });
}

function selectTemplate(template) {
  stopCamera();
  state.template = template;
  state.photos = [];
  getElement('#collect-message').textContent = '';
  openCollection();
}

function openCollection() {
  showScreen('collect');
  getElement('#selected-name').textContent = state.template.name;
  configureMode();
  renderPhotoList();
}

function configureMode() {
  getElement('#camera-area').hidden = state.mode !== 'camera';
  getElement('#upload-area').hidden = state.mode !== 'upload';
  getElement('#collect-description').textContent = state.mode === 'camera'
    ? 'Capture ' + state.template.slots.length + ' pictures with your camera.'
    : 'Choose ' + state.template.slots.length + ' pictures from your device.';

  if (state.mode === 'camera' && !state.stream) {
    getElement('#camera-status').textContent = 'Enable your camera to begin.';
  }

  updateButtons();
  syncFilterControls();
}

function changeMode(mode) {
  stopCamera();
  state.mode = mode;
  configureMode();
  getElement('#collect-message').textContent = '';
}

function updateButtons() {
  const totalPhotos = state.template?.slots.length || 0;
  const hasAllPhotos = state.photos.length === totalPhotos && totalPhotos > 0;

  getElement('#photo-count').textContent = state.photos.length + ' / ' + totalPhotos;
  getElement('#make-strip').disabled = !hasAllPhotos || state.busy;
  getElement('#take-photo').disabled = !state.stream || hasAllPhotos || state.busy;
}

// Photo list, ordering, and removal.
function renderPhotoList() {
  if (!state.template) {
    return;
  }

  const photoList = getElement('#photo-list');
  photoList.replaceChildren();

  state.template.slots.forEach((_, index) => {
    const photoSlot = document.createElement('div');
    photoSlot.className = 'photo-slot';
    const photo = state.photos[index];

    if (photo) {
      const image = new Image();
      image.src = photo;
      image.alt = 'Photo ' + (index + 1);
      image.className = 'photo-thumb';
      image.style.filter = getFilterCss();

      const tools = document.createElement('div');
      tools.className = 'slot-tools';

      const photoNumber = document.createElement('span');
      photoNumber.textContent = String(index + 1).padStart(2, '0');
      tools.append(photoNumber);

      for (const [direction, symbol, actionLabel] of [
        [-1, '←', 'Move earlier'],
        [1, '→', 'Move later']
      ]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = symbol;
        button.setAttribute('aria-label', actionLabel + ': photo ' + (index + 1));
        button.disabled = index + direction < 0 || index + direction >= state.photos.length;
        button.addEventListener('click', () => {
          [state.photos[index], state.photos[index + direction]] = [
            state.photos[index + direction],
            state.photos[index]
          ];
          renderPhotoList();
        });
        tools.append(button);
      }

      const removeButton = document.createElement('button');
      removeButton.textContent = '×';
      removeButton.type = 'button';
      removeButton.setAttribute('aria-label', 'Remove photo ' + (index + 1));
      removeButton.addEventListener('click', () => {
        state.photos.splice(index, 1);
        renderPhotoList();
      });
      tools.append(removeButton);
      photoSlot.append(image, tools);
    } else {
      const emptySlot = document.createElement('div');
      emptySlot.className = 'photo-thumb empty-thumb';
      emptySlot.textContent = String(index + 1).padStart(2, '0');
      photoSlot.append(emptySlot);
    }

    photoList.append(photoSlot);
  });

  updateButtons();
}

// Camera permissions are requested only after the user chooses Enable camera.
async function enableCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    getElement('#camera-status').textContent =
      'Camera access requires localhost or HTTPS. You can upload pictures instead.';
    return;
  }

  getElement('#enable-camera').disabled = true;
  getElement('#camera-status').textContent = 'Waiting for camera permission…';
  const requestToken = ++state.timerToken;

  try {
    const cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: false
    });

    if (
      requestToken !== state.timerToken ||
      state.screen !== 'collect' ||
      state.mode !== 'camera'
    ) {
      cameraStream.getTracks().forEach((track) => track.stop());
      return;
    }

    state.stream = cameraStream;
    cameraVideo.srcObject = cameraStream;
    await cameraVideo.play();

    if (requestToken !== state.timerToken) {
      return;
    }

    cameraVideo.classList.add('active');
    getElement('#camera-placeholder').hidden = true;
    getElement('#camera-status').textContent = 'Ready when you are. Your camera is mirrored.';
    getElement('#enable-camera').textContent = 'Camera ready';
    updateButtons();

    cameraStream.getVideoTracks().forEach((track) => {
      track.addEventListener('ended', () => {
        if (state.stream === cameraStream) {
          stopCamera();
          getElement('#camera-status').textContent =
            'Camera disconnected. Enable it again or upload pictures.';
        }
      });
    });
  } catch {
    if (requestToken !== state.timerToken) {
      return;
    }

    stopCamera();
    getElement('#camera-status').textContent =
      'Could not access your camera. Check browser permissions, or upload pictures instead.';
  }
}

async function takePhoto() {
  if (
    state.busy ||
    !state.stream ||
    !cameraVideo.videoWidth ||
    state.photos.length >= state.template.slots.length
  ) {
    return;
  }

  state.busy = true;
  const captureToken = ++state.timerToken;
  updateButtons();

  const countdown = getElement('#countdown');
  countdown.hidden = false;

  for (let count = 3; count >= 1; count--) {
    countdown.textContent = count;
    await delay(1000);

    if (captureToken !== state.timerToken) {
      return;
    }
  }

  const captureCanvas = document.createElement('canvas');
  captureCanvas.width = cameraVideo.videoWidth;
  captureCanvas.height = cameraVideo.videoHeight;

  const context = captureCanvas.getContext('2d');
  context.translate(captureCanvas.width, 0);
  context.scale(-1, 1);
  context.drawImage(cameraVideo, 0, 0);
  state.photos.push(captureCanvas.toDataURL('image/jpeg', .94));

  countdown.hidden = true;
  state.busy = false;
  getElement('#camera-status').textContent = state.photos.length === state.template.slots.length
    ? 'All photos captured! Review or remove any photo to retake.'
    : 'Captured! Ready for the next moment.';
  renderPhotoList();
}

// Uploaded files are normalized to smaller local JPEGs before previewing.
function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to load this image.'));
    image.src = source;
  });
}

async function importFiles(files) {
  if (state.busy || !state.template || state.mode !== 'upload') {
    return;
  }

  const remainingSlots = state.template.slots.length - state.photos.length;
  if (remainingSlots <= 0) {
    getElement('#collect-message').textContent =
      'All slots are filled. Remove a photo to replace it.';
    return;
  }

  const imageFiles = [...files].filter((file) => {
    return file.type.startsWith('image/') ||
      /\.(jpg|jpeg|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);
  });

  if (!imageFiles.length) {
    getElement('#collect-message').textContent = 'Please choose image files.';
    return;
  }

  const importToken = ++state.timerToken;
  state.busy = true;
  updateButtons();
  let failedFiles = 0;

  for (const file of imageFiles.slice(0, remainingSlots)) {
    const objectUrl = URL.createObjectURL(file);

    try {
      const image = await loadImage(objectUrl);
      const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
      const resizedCanvas = document.createElement('canvas');
      resizedCanvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      resizedCanvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      resizedCanvas.getContext('2d').drawImage(
        image,
        0,
        0,
        resizedCanvas.width,
        resizedCanvas.height
      );

      if (importToken !== state.timerToken) {
        return;
      }

      state.photos.push(resizedCanvas.toDataURL('image/jpeg', .95));
    } catch {
      failedFiles++;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  if (importToken !== state.timerToken) {
    return;
  }

  state.busy = false;
  const notices = [];

  if (imageFiles.length > remainingSlots) {
    notices.push(
      'Only the first ' + remainingSlots + ' pictures were added because this frame has ' +
      state.template.slots.length + ' slots.'
    );
  }

  if (failedFiles) {
    notices.push(failedFiles + ' image(s) could not be opened. Try JPG or PNG.');
  }

  if (notices.length === 0) {
    notices.push(state.photos.length === state.template.slots.length
      ? 'All photos selected. Reorder or remove them before previewing.'
      : 'Add more pictures to fill the remaining slots.');
  }

  getElement('#collect-message').textContent = notices.join(' ');
  renderPhotoList();
}

// Draw a centered, cropped photo into a frame window without stretching it.
function drawCover(context, image, slot) {
  const { x, y, width, height, shape } = slot;
  const sourceRatio = image.naturalWidth / image.naturalHeight;
  const targetRatio = width / height;
  let sourceWidth = image.naturalWidth;
  let sourceHeight = image.naturalHeight;

  if (sourceRatio > targetRatio) {
    sourceWidth = sourceHeight * targetRatio;
  } else {
    sourceHeight = sourceWidth / targetRatio;
  }

  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;

  context.save();
  context.beginPath();

  if (shape === 'ellipse') {
    context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  } else {
    context.rect(x, y, width, height);
  }

  context.clip();
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height
  );
  context.restore();
}

async function renderStrip() {
  const renderToken = ++state.renderToken;
  const template = state.template;
  const photoSources = [...state.photos];
  const heading = getHeaderValue(template);
  const filter = state.filter;
  const layout = FrameEditor.getLayout(template, heading);

  getElement('#download-strip').disabled = true;
  getElement('#result-message').textContent = 'Preparing your photostrip…';

  try {
    if (!frameImageCache.has(template.id)) {
      frameImageCache.set(template.id, loadImage(getFrameAsset(template)));
    }

    const [frameImage, ...photos] = await Promise.all([
      frameImageCache.get(template.id),
      ...photoSources.map(loadImage)
    ]);

    // Load local fonts before rendering text into the downloadable image.
    if (document.fonts) {
      await Promise.all([
        document.fonts.load('italic 60px Cormorant'),
        document.fonts.load('21px "DM Sans"')
      ]);
    }

    if (renderToken !== state.renderToken || state.screen !== 'result') {
      return;
    }

    stripCanvas.width = layout.width;
    stripCanvas.height = layout.height;
    const context = stripCanvas.getContext('2d', { willReadFrequently: true });
    context.clearRect(0, 0, stripCanvas.width, stripCanvas.height);

    layout.slots.forEach((slot, index) => drawCover(context, photos[index], slot));
    FrameEditor.applyFilter(context, filter);
    FrameEditor.paintOverlay(context, frameImage, template, heading, layout, (width, height) => {
      const offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = width;
      offscreenCanvas.height = height;
      return offscreenCanvas;
    });

    getElement('#download-strip').disabled = false;
    getElement('#result-message').textContent = '';
  } catch (error) {
    if (renderToken !== state.renderToken) {
      return;
    }

    console.error(error);
    frameImageCache.delete(template.id);
    getElement('#result-message').textContent =
      'Could not prepare the frame. Go back and try again.';
  }
}

function renderAlternates() {
  getElement('#result-template-name').textContent = state.template.name;
  const alternateFrames = getElement('#alternate-frames');
  alternateFrames.replaceChildren();

  TEMPLATES.filter((template) => template.slots.length === state.photos.length)
    .forEach((template) => {
      const button = document.createElement('button');
      button.className = 'alternate';
      button.type = 'button';
      button.setAttribute('aria-pressed', String(state.template.id === template.id));

      const image = new Image();
      image.src = getPreviewAsset(template);
      image.alt = '';

      const label = document.createElement('span');
      label.textContent = template.name;
      button.append(image, label);
      button.addEventListener('click', () => {
        state.template = template;
        renderAlternates();
        syncHeaderControl();
        renderStrip();
      });

      alternateFrames.append(button);
    });
}

function previewStrip() {
  if (!state.template || state.photos.length !== state.template.slots.length) {
    return;
  }

  stopCamera();
  showScreen('result');
  renderAlternates();
  syncHeaderControl();
  syncFilterControls();
  renderStrip();
}

function downloadStrip() {
  if (getElement('#download-strip').disabled) {
    return;
  }

  stripCanvas.toBlob((blob) => {
    if (!blob) {
      getElement('#result-message').textContent = 'Could not export your PNG.';
      return;
    }

    const objectUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');
    downloadLink.href = objectUrl;
    downloadLink.download = 'the-keepsake-photobooth-' +
      state.template.name.toLowerCase().replaceAll(' ', '-') + '.png';
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }, 'image/png');
}

// Connect page controls after the document has loaded.
getElement('#start-camera').addEventListener('click', () => startPhotobooth('camera'));
getElement('#start-upload').addEventListener('click', () => startPhotobooth('upload'));
document.querySelectorAll('[data-home]').forEach((button) => {
  button.addEventListener('click', returnHome);
});
getElement('#back-to-frames').addEventListener('click', () => {
  stopCamera();
  state.photos = [];
  showScreen('select');
});
getElement('#back-to-photos').addEventListener('click', () => {
  state.renderToken++;
  openCollection();
});
getElement('#enable-camera').addEventListener('click', enableCamera);
getElement('#take-photo').addEventListener('click', takePhoto);
getElement('#switch-upload').addEventListener('click', () => changeMode('upload'));
getElement('#switch-camera').addEventListener('click', () => changeMode('camera'));
getElement('#photo-input').addEventListener('change', (event) => {
  importFiles(event.target.files);
  event.target.value = '';
});

const dropZone = getElement('#dropzone');
dropZone.tabIndex = 0;
dropZone.setAttribute('role', 'button');
dropZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    getElement('#photo-input').click();
  }
});
dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('drag-over');
  importFiles(event.dataTransfer.files);
});

getElement('#make-strip').addEventListener('click', previewStrip);
getElement('#download-strip').addEventListener('click', downloadStrip);
getElement('#header-input').addEventListener('input', (event) => {
  if (!state.template) {
    return;
  }

  state.headers[state.template.id] = event.target.value;
  renderStrip();
});
getElement('#reset-header').addEventListener('click', () => {
  if (!state.template) {
    return;
  }

  delete state.headers[state.template.id];
  syncHeaderControl();
  renderStrip();
});

window.addEventListener('pagehide', stopCamera);
renderTemplates();
renderFilterControls();
