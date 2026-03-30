import { cleanRedditText, estimateMinutes } from './cleaner.js';
import { loadSettings, saveSettings } from './storage.js';
import { getAvailableVoices, choosePreferredVoice, splitIntoChunks, SpeechQueue } from './tts.js';

const els = {
  titleInput: document.getElementById('titleInput'),
  rawText: document.getElementById('rawText'),
  cleanText: document.getElementById('cleanText'),
  voiceSelect: document.getElementById('voiceSelect'),
  rateRange: document.getElementById('rateRange'),
  pitchRange: document.getElementById('pitchRange'),
  rateValue: document.getElementById('rateValue'),
  pitchValue: document.getElementById('pitchValue'),
  rawCount: document.getElementById('rawCount'),
  cleanCount: document.getElementById('cleanCount'),
  chunkCount: document.getElementById('chunkCount'),
  readEstimate: document.getElementById('readEstimate'),
  progressText: document.getElementById('progressText'),
  progressFill: document.getElementById('progressFill'),
  statusBadge: document.getElementById('statusBadge'),
  cleanBtn: document.getElementById('cleanBtn'),
  copyCleanBtn: document.getElementById('copyCleanBtn'),
  clearCleanBtn: document.getElementById('clearCleanBtn'),
  pasteBtn: document.getElementById('pasteBtn'),
  clearRawBtn: document.getElementById('clearRawBtn'),
  pasteSampleBtn: document.getElementById('pasteSampleBtn'),
  focusInputBtn: document.getElementById('focusInputBtn'),
  playBtn: document.getElementById('playBtn'),
  pauseBtn: document.getElementById('pauseBtn'),
  resumeBtn: document.getElementById('resumeBtn'),
  stopBtn: document.getElementById('stopBtn'),
  stripUsernames: document.getElementById('stripUsernames'),
  stripSubreddits: document.getElementById('stripSubreddits'),
  stripUiLabels: document.getElementById('stripUiLabels'),
  stripLinks: document.getElementById('stripLinks'),
  stripMetadata: document.getElementById('stripMetadata'),
  softenMarkdown: document.getElementById('softenMarkdown'),
};

const settings = loadSettings();
const sample = {
  title: 'AITA for asking my roommate not to take calls during the night?',
  body: `I work early shifts and need to sleep. My roommate has been taking long speakerphone calls after midnight in the living room, which is right outside my room.\n\nI asked nicely a few times and he said I was overreacting because he pays rent too. Last night I finally said this is becoming unfair and he got upset.\n\nUser123: NTA, sleep matters.\nShare\nReply\n2 hr. ago\nhttps://reddit.com/example`
};

let voices = [];
let selectedVoice = null;

const queue = new SpeechQueue({
  onStateChange: (state) => updateTransport(state),
  onProgress: ({ current, total }) => updateProgress(current, total),
  onError: (message) => setStatus(message, 'error'),
});

function getCleanerOptions() {
  return {
    stripUsernames: els.stripUsernames.checked,
    stripSubreddits: els.stripSubreddits.checked,
    stripUiLabels: els.stripUiLabels.checked,
    stripLinks: els.stripLinks.checked,
    stripMetadata: els.stripMetadata.checked,
    softenMarkdown: els.softenMarkdown.checked,
  };
}

function persistSettings() {
  saveSettings({
    voiceURI: els.voiceSelect.value,
    rate: Number(els.rateRange.value),
    pitch: Number(els.pitchRange.value),
    ...getCleanerOptions(),
  });
}

function renderCounts() {
  const raw = els.rawText.value.trim();
  const clean = els.cleanText.value.trim();
  const minutes = estimateMinutes(clean || raw, Number(els.rateRange.value));
  const chunks = splitIntoChunks(clean).length;

  els.rawCount.textContent = `${raw.length} chars`;
  els.cleanCount.textContent = `${clean.length} chars`;
  els.chunkCount.textContent = `${chunks} chunk${chunks === 1 ? '' : 's'}`;
  els.readEstimate.textContent = `~${minutes.toFixed(minutes < 1 ? 1 : 0)} min listen`;
}

function setStatus(text, kind = 'idle') {
  els.statusBadge.textContent = text;
  els.statusBadge.className = `status-badge ${kind}`;
}

function updateProgress(current, total) {
  els.progressText.textContent = `Chunk ${current} / ${total}`;
  const percentage = total ? (current / total) * 100 : 0;
  els.progressFill.style.width = `${percentage}%`;
}

function updateTransport(state) {
  const hasText = Boolean(els.cleanText.value.trim());
  if (state === 'playing') {
    setStatus('Speaking', 'playing');
  } else if (state === 'paused') {
    setStatus('Paused', 'paused');
  } else if (state === 'idle') {
    setStatus('Ready', 'idle');
  }

  els.playBtn.disabled = !hasText || state === 'playing';
  els.pauseBtn.disabled = state !== 'playing';
  els.resumeBtn.disabled = state !== 'paused';
  els.stopBtn.disabled = state === 'idle';
}

function applySettings() {
  els.rateRange.value = String(settings.rate ?? 1);
  els.pitchRange.value = String(settings.pitch ?? 1);
  els.rateValue.textContent = `${Number(els.rateRange.value).toFixed(2)}×`;
  els.pitchValue.textContent = `${Number(els.pitchRange.value).toFixed(2)}`;

  for (const key of ['stripUsernames', 'stripSubreddits', 'stripUiLabels', 'stripLinks', 'stripMetadata', 'softenMarkdown']) {
    els[key].checked = Boolean(settings[key]);
  }
}

function populateVoices() {
  voices = getAvailableVoices();
  els.voiceSelect.innerHTML = '';

  if (!voices.length) {
    const option = document.createElement('option');
    option.textContent = 'No speech voices available';
    option.value = '';
    els.voiceSelect.appendChild(option);
    selectedVoice = null;
    return;
  }

  const preferred = choosePreferredVoice(voices, settings.voiceURI);
  selectedVoice = preferred;

  for (const voice of voices) {
    const option = document.createElement('option');
    const hebrewFlag = voice.lang.toLowerCase().startsWith('he') ? ' • Hebrew' : '';
    const localFlag = voice.localService ? ' • Local' : ' • Remote';
    option.value = voice.voiceURI;
    option.textContent = `${voice.name} (${voice.lang})${hebrewFlag}${localFlag}`;
    option.selected = preferred?.voiceURI === voice.voiceURI;
    els.voiceSelect.appendChild(option);
  }
}

function refreshSelectedVoice() {
  selectedVoice = voices.find(voice => voice.voiceURI === els.voiceSelect.value) || choosePreferredVoice(voices);
}

function cleanCurrentText() {
  const cleaned = cleanRedditText(els.rawText.value, els.titleInput.value, getCleanerOptions());
  els.cleanText.value = cleaned;
  renderCounts();
  updateTransport(queue.state);
  persistSettings();
}

async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    els.rawText.value = text;
    renderCounts();
    els.rawText.focus();
    setStatus('Pasted from clipboard', 'idle');
  } catch {
    setStatus('Clipboard paste not available here', 'error');
  }
}

async function copyCleanedText() {
  try {
    await navigator.clipboard.writeText(els.cleanText.value);
    setStatus('Cleaned text copied', 'idle');
  } catch {
    setStatus('Could not copy cleaned text', 'error');
  }
}

function loadSample() {
  els.titleInput.value = sample.title;
  els.rawText.value = sample.body;
  cleanCurrentText();
  window.scrollTo({ top: document.body.scrollHeight * 0.18, behavior: 'smooth' });
}

function play() {
  refreshSelectedVoice();
  const text = els.cleanText.value.trim();
  if (!text) {
    setStatus('Nothing to read yet', 'error');
    return;
  }

  queue.speak({
    text,
    voice: selectedVoice,
    rate: Number(els.rateRange.value),
    pitch: Number(els.pitchRange.value),
  });
}

function resetCleanText() {
  els.cleanText.value = '';
  renderCounts();
  updateProgress(0, 0);
  updateTransport(queue.state);
}

function bindEvents() {
  els.cleanBtn.addEventListener('click', cleanCurrentText);
  els.pasteBtn.addEventListener('click', pasteFromClipboard);
  els.copyCleanBtn.addEventListener('click', copyCleanedText);
  els.clearRawBtn.addEventListener('click', () => {
    els.rawText.value = '';
    els.titleInput.value = '';
    renderCounts();
    setStatus('Source cleared', 'idle');
  });
  els.clearCleanBtn.addEventListener('click', resetCleanText);
  els.pasteSampleBtn.addEventListener('click', loadSample);
  els.focusInputBtn.addEventListener('click', () => els.rawText.focus());
  els.playBtn.addEventListener('click', play);
  els.pauseBtn.addEventListener('click', () => queue.pause());
  els.resumeBtn.addEventListener('click', () => queue.resume());
  els.stopBtn.addEventListener('click', () => queue.stop());
  els.voiceSelect.addEventListener('change', () => {
    refreshSelectedVoice();
    persistSettings();
  });

  els.rateRange.addEventListener('input', () => {
    els.rateValue.textContent = `${Number(els.rateRange.value).toFixed(2)}×`;
    renderCounts();
    persistSettings();
  });

  els.pitchRange.addEventListener('input', () => {
    els.pitchValue.textContent = `${Number(els.pitchRange.value).toFixed(2)}`;
    persistSettings();
  });

  [els.rawText, els.cleanText, els.titleInput].forEach(input => {
    input.addEventListener('input', renderCounts);
  });

  [els.stripUsernames, els.stripSubreddits, els.stripUiLabels, els.stripLinks, els.stripMetadata, els.softenMarkdown].forEach(input => {
    input.addEventListener('change', persistSettings);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      queue.stop();
    }
    if (event.code === 'Space' && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
      event.preventDefault();
      if (queue.state === 'playing') queue.pause();
      else if (queue.state === 'paused') queue.resume();
    }
  });

  window.speechSynthesis?.addEventListener?.('voiceschanged', () => {
    populateVoices();
    refreshSelectedVoice();
  });
}

function init() {
  applySettings();
  populateVoices();
  refreshSelectedVoice();
  bindEvents();
  renderCounts();
  updateProgress(0, 0);
  updateTransport('idle');
}

init();
