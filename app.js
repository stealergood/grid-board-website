/* ─── State ──────────────────────────────────────────────────── */
const state = {
  cols: 8,
  rows: 6,
  cellSize: 60,
  gridColor: '#6366f1',
  gridOpacity: 100,
  gridThickness: 1,
  lineStyle: 'solid',
  oddColor: '#1e1b4b',
  oddOpacity: 100,
  evenColor: '#312e81',
  evenOpacity: 100,
  bgColor: '#0f0e17',
  transparentBg: false,
  exportScale: 1,
};

/* ─── Helpers ────────────────────────────────────────────────── */
function hexToRgba(hex, opacityPct) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const a = opacityPct / 100;
  return `rgba(${r},${g},${b},${a})`;
}

function isValidHex(hex) {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

function updatePreviewInfo() {
  document.getElementById('previewInfo').textContent =
    `${state.cols} × ${state.rows} · ${state.cellSize}px`;
}

/* ─── Canvas Renderer ────────────────────────────────────────── */
function drawGrid(canvas, scale = 1) {
  const W = state.cols * state.cellSize * scale;
  const H = state.rows * state.cellSize * scale;
  const cs = state.cellSize * scale;
  const thickness = Math.max(1, state.gridThickness * scale);

  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  /* Background */
  if (state.transparentBg) {
    ctx.clearRect(0, 0, W, H);
  } else {
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, W, H);
  }

  /* Checkerboard cell fills — like a chessboard */
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const isOdd = (c + r) % 2 === 0; // top-left cell = odd
      const color   = isOdd ? state.oddColor   : state.evenColor;
      const opacity = isOdd ? state.oddOpacity : state.evenOpacity;
      ctx.fillStyle = hexToRgba(color, opacity);
      ctx.fillRect(c * cs, r * cs, cs, cs);
    }
  }

  /* Grid lines */
  const lineColor = hexToRgba(state.gridColor, state.gridOpacity);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = thickness;

  if (state.lineStyle === 'dashed') {
    ctx.setLineDash([cs * 0.25, cs * 0.15]);
  } else if (state.lineStyle === 'dotted') {
    ctx.setLineDash([thickness * 1.5, cs * 0.12]);
  } else {
    ctx.setLineDash([]);
  }

  ctx.lineCap = 'round';

  /* Vertical lines */
  for (let c = 0; c <= state.cols; c++) {
    const x = c * cs;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  /* Horizontal lines */
  for (let r = 0; r <= state.rows; r++) {
    const y = r * cs;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  ctx.setLineDash([]);
}

function renderPreview() {
  const canvas = document.getElementById('previewCanvas');
  drawGrid(canvas, 1);
  updatePreviewInfo();
}

/* ─── SVG Generator ──────────────────────────────────────────── */
function generateSVG() {
  const W = state.cols * state.cellSize;
  const H = state.rows * state.cellSize;
  const cs = state.cellSize;
  const thickness = state.gridThickness;

  let dashAttr = '';
  if (state.lineStyle === 'dashed') {
    dashAttr = `stroke-dasharray="${cs * 0.25},${cs * 0.15}"`;
  } else if (state.lineStyle === 'dotted') {
    dashAttr = `stroke-dasharray="${thickness * 1.5},${cs * 0.12}"`;
  }

  let rects = '';
  /* Background */
  if (!state.transparentBg) {
    rects += `<rect width="${W}" height="${H}" fill="${state.bgColor}"/>`;
  }

  /* Checkerboard cell fills — like a chessboard */
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const isOdd  = (c + r) % 2 === 0;
      const color   = isOdd ? state.oddColor   : state.evenColor;
      const opacity = ((isOdd ? state.oddOpacity : state.evenOpacity) / 100).toFixed(2);
      rects += `<rect x="${c * cs}" y="${r * cs}" width="${cs}" height="${cs}" fill="${color}" fill-opacity="${opacity}"/>`;
    }
  }

  /* Grid lines */
  const lineColor = state.gridColor;
  const lineOpacity = (state.gridOpacity / 100).toFixed(2);
  let lines = `<g stroke="${lineColor}" stroke-opacity="${lineOpacity}" stroke-width="${thickness}" stroke-linecap="round" ${dashAttr}>`;

  for (let c = 0; c <= state.cols; c++) {
    const x = c * cs;
    lines += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
  }
  for (let r = 0; r <= state.rows; r++) {
    const y = r * cs;
    lines += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
  }
  lines += '</g>';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
${rects}
${lines}
</svg>`;
  return svg;
}

/* ─── Export / Download ──────────────────────────────────────── */
function downloadGrid(format) {
  const scale = state.exportScale;

  if (format === 'svg') {
    const svg = generateSVG();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    triggerDownload(URL.createObjectURL(blob), 'gridboard.svg');
    showToast('SVG downloaded!');
    return;
  }

  /* PNG / JPG via offscreen canvas */
  const offscreen = document.createElement('canvas');
  drawGrid(offscreen, scale);

  if (format === 'png') {
    offscreen.toBlob(blob => {
      triggerDownload(URL.createObjectURL(blob), 'gridboard.png');
      showToast('PNG downloaded!');
    }, 'image/png');
  } else if (format === 'jpg') {
    /* JPG needs opaque background */
    const flat = document.createElement('canvas');
    flat.width = offscreen.width;
    flat.height = offscreen.height;
    const fctx = flat.getContext('2d');
    fctx.fillStyle = state.transparentBg ? '#ffffff' : state.bgColor;
    fctx.fillRect(0, 0, flat.width, flat.height);
    fctx.drawImage(offscreen, 0, 0);
    flat.toBlob(blob => {
      triggerDownload(URL.createObjectURL(blob), 'gridboard.jpg');
      showToast('JPG downloaded!');
    }, 'image/jpeg', 0.92);
  }
}

function triggerDownload(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ─── Control Bindings ───────────────────────────────────────── */

/* Number inputs */
function changeValue(id, delta) {
  const input = document.getElementById(id);
  const newVal = Math.max(
    parseInt(input.min) || 1,
    Math.min(parseInt(input.max) || 30, parseInt(input.value) + delta)
  );
  input.value = newVal;
  state[id] = newVal;
  renderPreview();
}

/* Slider sync */
function syncSlider(sliderId, labelId) {
  const slider = document.getElementById(sliderId);
  const val = parseInt(slider.value);
  const label = document.getElementById(labelId);

  const isOpacity = sliderId.toLowerCase().includes('opacity');
  const isSize = sliderId === 'cellSize';
  const isThickness = sliderId === 'gridThickness';

  label.textContent = isOpacity ? `${val}%` : isSize || isThickness ? `${val}px` : val;

  if (sliderId === 'cellSize') state.cellSize = val;
  else if (sliderId === 'gridOpacity') state.gridOpacity = val;
  else if (sliderId === 'gridThickness') state.gridThickness = val;
  else if (sliderId === 'oddOpacity') state.oddOpacity = val;
  else if (sliderId === 'evenOpacity') state.evenOpacity = val;

  renderPreview();
}

/* Line style */
function setLineStyle(btn, style) {
  document.querySelectorAll('[data-style]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.lineStyle = style;
  renderPreview();
}

/* Scale */
function setScale(btn, scale) {
  document.querySelectorAll('[data-scale]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.exportScale = scale;
}

/* Color pickers — bidirectional sync between <input type=color> and hex text */
function bindColorPair(colorInputId, hexInputId, previewId, stateKey) {
  const colorInput = document.getElementById(colorInputId);
  const hexInput = document.getElementById(hexInputId);
  const preview = document.getElementById(previewId);

  colorInput.addEventListener('input', () => {
    const v = colorInput.value;
    hexInput.value = v.toUpperCase();
    preview.style.background = v;
    state[stateKey] = v;
    renderPreview();
  });

  hexInput.addEventListener('input', () => {
    let v = hexInput.value;
    if (!v.startsWith('#')) v = '#' + v;
    if (isValidHex(v)) {
      colorInput.value = v;
      preview.style.background = v;
      state[stateKey] = v;
      renderPreview();
    }
  });

  hexInput.addEventListener('blur', () => {
    let v = hexInput.value;
    if (!v.startsWith('#')) v = '#' + v;
    if (!isValidHex(v)) {
      hexInput.value = colorInput.value.toUpperCase();
    } else {
      hexInput.value = v.toUpperCase();
    }
  });
}

/* Presets */
const PRESETS = {
  cosmic:   { bg: '#0a0a1a', odd: '#1e1b4b', even: '#312e81', line: '#6366f1' },
  forest:   { bg: '#0a1a0d', odd: '#14532d', even: '#166534', line: '#4ade80' },
  ember:    { bg: '#1a0800', odd: '#7c2d12', even: '#991b1b', line: '#f97316' },
  ocean:    { bg: '#020d1a', odd: '#0c4a6e', even: '#075985', line: '#38bdf8' },
  midnight: { bg: '#0f172a', odd: '#1e293b', even: '#0f172a', line: '#475569' },
  aurora:   { bg: '#021a19', odd: '#134e4a', even: '#0f3f3d', line: '#2dd4bf' },
  sakura:   { bg: '#fff0f5', odd: '#fce7f3', even: '#fbcfe8', line: '#ec4899' },
  slate:    { bg: '#f8fafc', odd: '#e2e8f0', even: '#cbd5e1', line: '#64748b' },
};

function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;

  /* Update state */
  state.bgColor = p.bg;
  state.oddColor = p.odd;
  state.evenColor = p.even;
  state.gridColor = p.line;

  /* Sync UI */
  setColorUI('bgColor', 'bgColorHex', 'bgColorPreview', p.bg);
  setColorUI('oddColor', 'oddColorHex', 'oddColorPreview', p.odd);
  setColorUI('evenColor', 'evenColorHex', 'evenColorPreview', p.even);
  setColorUI('gridColor', 'gridColorHex', 'gridColorPreview', p.line);

  renderPreview();
  showToast(`Preset "${name}" applied!`);
}

function setColorUI(colorId, hexId, previewId, value) {
  document.getElementById(colorId).value = value;
  document.getElementById(hexId).value = value.toUpperCase();
  document.getElementById(previewId).style.background = value;
}

/* Rows / Cols direct input */
function bindNumInput(id) {
  const input = document.getElementById(id);
  input.addEventListener('change', () => {
    const min = parseInt(input.min) || 1;
    const max = parseInt(input.max) || 30;
    let v = parseInt(input.value) || min;
    v = Math.max(min, Math.min(max, v));
    input.value = v;
    state[id] = v;
    renderPreview();
  });
}

/* Transparent bg toggle */
function bindToggle() {
  const chk = document.getElementById('transparentBg');
  const bgGroup = document.getElementById('bgColor').closest('.color-picker-wrap');
  chk.addEventListener('change', () => {
    state.transparentBg = chk.checked;
    bgGroup.style.opacity = chk.checked ? '0.4' : '1';
    bgGroup.style.pointerEvents = chk.checked ? 'none' : '';
    renderPreview();
  });
}

/* ─── Drag to resize panel (desktop only) ────────────────────── */
function initPanelResize() {
  const panel = document.getElementById('controlPanel');
  const handle = document.createElement('div');
  handle.style.cssText = `
    position:absolute; right:0; top:0; bottom:0; width:5px;
    cursor:col-resize; z-index:10;
  `;
  panel.style.position = 'relative';
  panel.appendChild(handle);

  let dragging = false, startX = 0, startW = 0;
  handle.addEventListener('mousedown', e => {
    dragging = true;
    startX = e.clientX;
    startW = panel.offsetWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  });
  document.addEventListener('mousemove', e => {
    if (!dragging) return;
    const newW = Math.max(280, Math.min(500, startW + e.clientX - startX));
    panel.style.width = newW + 'px';
    panel.style.minWidth = newW + 'px';
  });
  document.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  });
}

/* ─── Keyboard shortcut: S = Download SVG ───────────────────── */
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    downloadGrid('svg');
  }
});

/* ─── Init ───────────────────────────────────────────────────── */
function init() {
  /* Bind color pickers */
  bindColorPair('gridColor', 'gridColorHex', 'gridColorPreview', 'gridColor');
  bindColorPair('oddColor',  'oddColorHex',  'oddColorPreview',  'oddColor');
  bindColorPair('evenColor', 'evenColorHex', 'evenColorPreview', 'evenColor');
  bindColorPair('bgColor',   'bgColorHex',   'bgColorPreview',   'bgColor');

  /* Bind number inputs */
  bindNumInput('cols');
  bindNumInput('rows');

  /* Cell size slider already handled by syncSlider inline */

  /* Toggle */
  bindToggle();

  /* Panel resize */
  initPanelResize();

  /* Initial render */
  renderPreview();

  /* Re-render on window resize for responsive centering */
  window.addEventListener('resize', () => renderPreview());
}

document.addEventListener('DOMContentLoaded', init);
