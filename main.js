const dropZone = document.querySelector('#drop-zone');
const chooseButton = document.querySelector('#choose');
const fileInput = document.querySelector('#file');
const preview = document.querySelector('#preview');
const image = document.querySelector('#image');
const filename = document.querySelector('#filename');
const error = document.querySelector('#error');
const palette = document.querySelector('#palette');
const colorCount = document.querySelector('#color-count');
const colorCountValue = document.querySelector('#color-count-value');
const swatches = document.querySelector('#swatches');
const paletteStatus = document.querySelector('#palette-status');

let requestNumber = 0;
let previewUrl;
let dragDepth = 0;
let sampledColors = [];

function sampleImage(source) {
  const scale = Math.min(1, 144 / Math.max(source.naturalWidth, source.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const bins = new Map();

  for (let index = 0; index < data.length; index += 4) {
    const [red, green, blue, alpha] = data.subarray(index, index + 4);
    if (alpha < 16) continue;
    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    if (!bins.has(key)) bins.set(key, { red: 0, green: 0, blue: 0, weight: 0 });
    const bin = bins.get(key);
    bin.red += red * alpha;
    bin.green += green * alpha;
    bin.blue += blue * alpha;
    bin.weight += alpha;
  }

  return [...bins.values()].map(({ red, green, blue, weight }) => ({
    rgb: [red / weight, green / weight, blue / weight],
    weight,
  })).sort((a, b) => b.weight - a.weight);
}

function distanceSquared(first, second) {
  return (first[0] - second[0]) ** 2 + (first[1] - second[1]) ** 2 + (first[2] - second[2]) ** 2;
}

function dominantColors(samples, count) {
  if (!samples.length) return [];
  let centers = [samples[0].rgb];
  const nearestDistances = samples.map(() => Infinity);

  // Start with the most common color, then choose well-separated, well-represented colors.
  while (centers.length < Math.min(count, samples.length)) {
    let bestScore = -1;
    let nextCenter;
    const latest = centers[centers.length - 1];
    samples.forEach(({ rgb, weight }, index) => {
      nearestDistances[index] = Math.min(nearestDistances[index], distanceSquared(rgb, latest));
      const score = nearestDistances[index] * Math.sqrt(weight);
      if (score > bestScore) {
        nextCenter = rgb;
        bestScore = score;
      }
    });
    if (bestScore <= 0) break;
    centers.push(nextCenter);
  }

  let groups;
  for (let iteration = 0; iteration < 18; iteration++) {
    groups = centers.map(() => ({ sums: [0, 0, 0], weight: 0 }));
    for (const { rgb, weight } of samples) {
      let nearest = 0;
      let distance = Infinity;
      centers.forEach((center, index) => {
        const candidate = distanceSquared(rgb, center);
        if (candidate < distance) {
          nearest = index;
          distance = candidate;
        }
      });
      const group = groups[nearest];
      group.weight += weight;
      rgb.forEach((value, channel) => { group.sums[channel] += value * weight; });
    }
    const next = groups.map(({ sums, weight }, index) => (
      weight ? sums.map(value => value / weight) : centers[index]
    ));
    const converged = next.every((center, index) => distanceSquared(center, centers[index]) < 0.01);
    centers = next;
    if (converged) break;
  }

  return groups.map(({ weight }, index) => ({ rgb: centers[index], weight }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .map(({ rgb }) => '#' + rgb.map(value => Math.round(value).toString(16).padStart(2, '0')).join('').toUpperCase());
}

function renderPalette() {
  const count = Number(colorCount.value);
  colorCountValue.value = String(count);
  const colors = [...new Set(dominantColors(sampledColors, count))];
  swatches.replaceChildren();
  paletteStatus.textContent = colors.length ? '' : '这张图片没有可取色的像素。';

  for (const color of colors) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const chip = document.createElement('span');
    chip.className = 'swatch-chip';
    chip.style.backgroundColor = color;
    chip.setAttribute('aria-hidden', 'true');
    button.type = 'button';
    button.className = 'swatch';
    button.setAttribute('aria-label', `复制 ${color}`);
    button.append(chip, color);
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(color);
        if (button.isConnected) paletteStatus.textContent = `已复制 ${color}`;
      } catch {
        if (button.isConnected) paletteStatus.textContent = `无法访问剪贴板，可手动复制 ${color}`;
      }
    });
    item.append(button);
    swatches.append(item);
  }
}

colorCount.addEventListener('input', renderPalette);

async function showImage(file) {
  const request = ++requestNumber;
  error.hidden = true;

  if (file.type && !file.type.startsWith('image/')) {
    error.textContent = '请选择一张图片。';
    error.hidden = false;
    return;
  }

  const url = URL.createObjectURL(file);
  const candidate = new Image();
  candidate.src = url;

  try {
    await candidate.decode();
  } catch {
    URL.revokeObjectURL(url);
    if (request === requestNumber) {
      error.textContent = '无法预览这张图片，请试试 JPEG、PNG 或 WebP。';
      error.hidden = false;
    }
    return;
  }

  if (request !== requestNumber) {
    URL.revokeObjectURL(url);
    return;
  }

  const previousUrl = previewUrl;
  previewUrl = url;
  image.src = url;
  filename.textContent = file.name;
  preview.hidden = false;
  if (previousUrl) URL.revokeObjectURL(previousUrl);

  try {
    sampledColors = sampleImage(candidate);
    palette.hidden = false;
    renderPalette();
  } catch {
    sampledColors = [];
    swatches.replaceChildren();
    palette.hidden = false;
    paletteStatus.textContent = '无法读取这张图片的颜色，请试试 JPEG、PNG 或 WebP。';
  }
}

chooseButton.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const [file] = fileInput.files;
  fileInput.value = '';
  if (file) void showImage(file);
});

function isFileDrag(event) {
  return event.dataTransfer.types.includes('Files');
}

dropZone.addEventListener('dragenter', (event) => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  dragDepth++;
  dropZone.classList.add('is-dragging');
});

dropZone.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) dropZone.classList.remove('is-dragging');
});

window.addEventListener('dragover', (event) => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = dropZone.contains(event.target) ? 'copy' : 'none';
});

window.addEventListener('drop', (event) => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  dragDepth = 0;
  dropZone.classList.remove('is-dragging');

  const [file] = event.dataTransfer.files;
  if (file && dropZone.contains(event.target)) void showImage(file);
});
