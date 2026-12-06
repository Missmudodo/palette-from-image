const dropZone = document.querySelector('#drop-zone');
const chooseButton = document.querySelector('#choose');
const fileInput = document.querySelector('#file');
const preview = document.querySelector('#preview');
const image = document.querySelector('#image');
const filename = document.querySelector('#filename');
const error = document.querySelector('#error');

let requestNumber = 0;
let previewUrl;
let dragDepth = 0;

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
