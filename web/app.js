const state = {
  image: null,
  strength: 0.5,
  contrast: 1.6,
  grayscale: true,
  invert: false,
  text: "",
};

const els = {};

function byId(id) {
  return document.getElementById(id);
}

function scaleFromStrength(t) {
  return 0.4 * Math.pow(0.06, t);
}

function clamp(value) {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value;
}

function stepDown(source, targetWidth, targetHeight) {
  let current = source;
  let width = source.width;
  let height = source.height;
  while (width * 0.5 > targetWidth || height * 0.5 > targetHeight) {
    const nextWidth = Math.max(targetWidth, Math.round(width * 0.5));
    const nextHeight = Math.max(targetHeight, Math.round(height * 0.5));
    const step = document.createElement("canvas");
    step.width = nextWidth;
    step.height = nextHeight;
    const context = step.getContext("2d");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(current, 0, 0, nextWidth, nextHeight);
    current = step;
    width = nextWidth;
    height = nextHeight;
  }
  const output = document.createElement("canvas");
  output.width = targetWidth;
  output.height = targetHeight;
  const context = output.getContext("2d");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(current, 0, 0, targetWidth, targetHeight);
  return output;
}

function applyPixels(data) {
  const contrast = state.contrast;
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    if (state.grayscale) {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      r = luma;
      g = luma;
      b = luma;
    }
    r = (r - 128) * contrast + 128;
    g = (g - 128) * contrast + 128;
    b = (b - 128) * contrast + 128;
    if (state.invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }
    data[i] = clamp(r);
    data[i + 1] = clamp(g);
    data[i + 2] = clamp(b);
  }
}

function render() {
  if (!state.image) return;
  const width = els.src.width;
  const height = els.src.height;
  const scale = scaleFromStrength(state.strength);
  const targetWidth = Math.max(12, Math.round(width * scale));
  const targetHeight = Math.max(8, Math.round(height * scale));
  const small = stepDown(els.src, targetWidth, targetHeight);
  const context = els.out.getContext("2d");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.clearRect(0, 0, width, height);
  context.drawImage(small, 0, 0, width, height);
  const frame = context.getImageData(0, 0, width, height);
  applyPixels(frame.data);
  context.putImageData(frame, 0, 0);
}

function setImage(image) {
  state.image = image;
  state.text = "";
  els.src.width = image.naturalWidth;
  els.src.height = image.naturalHeight;
  els.src.getContext("2d").drawImage(image, 0, 0);
  els.out.width = image.naturalWidth;
  els.out.height = image.naturalHeight;
  setStatus(`Loaded ${image.naturalWidth}×${image.naturalHeight}. Drag the squint slider until the hidden text appears.`);
  setOcr("");
  render();
}

function loadFile(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(url);
    setImage(image);
  };
  image.onerror = () => setStatus("Could not read that file as an image.");
  image.src = url;
}

function loadExample() {
  if (!window.SQUINT_EXAMPLE) {
    setStatus("No bundled example found.");
    return;
  }
  const image = new Image();
  image.onload = () => setImage(image);
  image.src = window.SQUINT_EXAMPLE;
}

function download() {
  if (!state.image) return;
  const link = document.createElement("a");
  link.download = "squintreader-revealed.png";
  link.href = els.out.toDataURL("image/png");
  link.click();
}

function ensureTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function runOcr() {
  if (!state.image) return "";
  setOcr("Reading…");
  try {
    await ensureTesseract();
    const result = await window.Tesseract.recognize(els.out, "eng");
    const text = (result.data.text || "").replace(/\s+\n/g, "\n").trim();
    state.text = text;
    setOcr(text || "No text detected. Adjust the squint slider and try again.");
    return text;
  } catch (error) {
    setOcr("OCR engine could not load. The revealed image is still readable by any human or vision model.");
    return "";
  }
}

function populateVoices() {
  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  if (!voices.length) return;
  const previous = els.voice.value;
  els.voice.innerHTML = "";
  voices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${voice.name} · ${voice.lang}`;
    els.voice.appendChild(option);
  });
  if (previous && els.voice.querySelector(`option[value="${previous}"]`)) {
    els.voice.value = previous;
  } else {
    const preferred = voices.findIndex((voice) => voice.lang.toLowerCase().startsWith(navigator.language.toLowerCase().slice(0, 2)));
    const fallback = voices.findIndex((voice) => voice.default);
    els.voice.value = String(preferred >= 0 ? preferred : fallback >= 0 ? fallback : 0);
  }
}

async function speak() {
  if (!window.speechSynthesis) {
    setStatus("Speech is not supported in this browser.");
    return;
  }
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    return;
  }
  const text = state.text || (await runOcr());
  if (!text) return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const chosen = voices[Number(els.voice.value)];
  if (chosen) {
    utterance.voice = chosen;
    utterance.lang = chosen.lang;
  }
  utterance.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function setStatus(text) {
  els.status.textContent = text;
}

function setOcr(text) {
  els.ocrOut.textContent = text;
  els.ocrOut.classList.toggle("show", Boolean(text));
}

function bind() {
  els.drop = byId("drop");
  els.file = byId("file");
  els.src = byId("srcCanvas");
  els.out = byId("outCanvas");
  els.strength = byId("strength");
  els.contrast = byId("contrast");
  els.grayscale = byId("grayscale");
  els.invert = byId("invert");
  els.download = byId("download");
  els.ocr = byId("ocr");
  els.speak = byId("speak");
  els.voice = byId("voice");
  els.example = byId("example");
  els.status = byId("status");
  els.ocrOut = byId("ocrOut");

  els.file.addEventListener("change", (event) => loadFile(event.target.files[0]));
  els.drop.addEventListener("click", (event) => {
    if (event.target !== els.example) els.file.click();
  });
  els.drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.drop.classList.add("over");
  });
  els.drop.addEventListener("dragleave", () => els.drop.classList.remove("over"));
  els.drop.addEventListener("drop", (event) => {
    event.preventDefault();
    els.drop.classList.remove("over");
    loadFile(event.dataTransfer.files[0]);
  });
  window.addEventListener("paste", (event) => {
    const items = event.clipboardData ? Array.from(event.clipboardData.items) : [];
    const image = items.find((item) => item.type.startsWith("image/"));
    if (image) loadFile(image.getAsFile());
  });

  els.strength.addEventListener("input", () => {
    state.strength = Number(els.strength.value) / 100;
    state.text = "";
    render();
  });
  els.contrast.addEventListener("input", () => {
    state.contrast = Number(els.contrast.value) / 100;
    state.text = "";
    render();
  });
  els.grayscale.addEventListener("change", () => {
    state.grayscale = els.grayscale.checked;
    render();
  });
  els.invert.addEventListener("change", () => {
    state.invert = els.invert.checked;
    render();
  });
  els.download.addEventListener("click", download);
  els.ocr.addEventListener("click", runOcr);
  els.speak.addEventListener("click", speak);

  if (window.speechSynthesis) {
    populateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", populateVoices);
  }
}

bind();
