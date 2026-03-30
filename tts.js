function normalizeLang(value) {
  return (value || '').toLowerCase();
}

export function getAvailableVoices() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  return [...voices].sort((a, b) => a.name.localeCompare(b.name));
}

export function choosePreferredVoice(voices, savedVoiceURI = '') {
  if (!voices.length) return null;
  if (savedVoiceURI) {
    const saved = voices.find(v => v.voiceURI === savedVoiceURI);
    if (saved) return saved;
  }

  return voices.find(v => normalizeLang(v.lang).startsWith('he'))
    || voices.find(v => /hebrew/i.test(v.name))
    || voices.find(v => normalizeLang(v.lang).startsWith('en'))
    || voices[0];
}

export function splitIntoChunks(text, maxChunkLength = 260) {
  const clean = text.trim();
  if (!clean) return [];

  const paragraphs = clean.split(/\n{2,}/).flatMap(paragraph => {
    if (paragraph.length <= maxChunkLength) return [paragraph.trim()];

    const sentenceParts = paragraph.match(/[^.!?]+[.!?]?/g) || [paragraph];
    const chunks = [];
    let current = '';

    for (const sentence of sentenceParts) {
      const segment = sentence.trim();
      if (!segment) continue;

      if ((`${current} ${segment}`).trim().length <= maxChunkLength) {
        current = `${current} ${segment}`.trim();
      } else {
        if (current) chunks.push(current);
        if (segment.length > maxChunkLength) {
          const smaller = splitByComma(segment, maxChunkLength);
          chunks.push(...smaller);
          current = '';
        } else {
          current = segment;
        }
      }
    }

    if (current) chunks.push(current);
    return chunks;
  });

  return paragraphs.filter(Boolean);
}

function splitByComma(text, maxChunkLength) {
  const parts = text.split(/([,;:])/);
  const chunks = [];
  let current = '';

  for (let i = 0; i < parts.length; i += 2) {
    const phrase = (parts[i] || '').trim();
    const punct = parts[i + 1] || '';
    const segment = `${phrase}${punct}`.trim();
    if (!segment) continue;

    if ((`${current} ${segment}`).trim().length <= maxChunkLength) {
      current = `${current} ${segment}`.trim();
    } else {
      if (current) chunks.push(current);
      current = segment;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export class SpeechQueue {
  constructor({ onStateChange, onProgress, onError } = {}) {
    this.onStateChange = onStateChange || (() => {});
    this.onProgress = onProgress || (() => {});
    this.onError = onError || (() => {});
    this.state = 'idle';
    this.chunks = [];
    this.currentIndex = 0;
    this.currentUtterance = null;
    this.cancelled = false;
  }

  setState(next) {
    this.state = next;
    this.onStateChange(next);
  }

  speak({ text, voice, rate = 1, pitch = 1 }) {
    const synth = window.speechSynthesis;
    if (!synth) {
      this.onError('Speech synthesis is not supported in this browser.');
      return;
    }

    this.stop(false);
    this.chunks = splitIntoChunks(text);
    this.currentIndex = 0;
    this.cancelled = false;

    if (!this.chunks.length) {
      this.onError('There is no text to read yet.');
      return;
    }

    this.setState('playing');
    this.onProgress({ current: 0, total: this.chunks.length });
    this.#speakNext(voice, rate, pitch);
  }

  #speakNext(voice, rate, pitch) {
    if (this.cancelled) return;

    const synth = window.speechSynthesis;
    if (this.currentIndex >= this.chunks.length) {
      this.currentUtterance = null;
      this.setState('idle');
      this.onProgress({ current: this.chunks.length, total: this.chunks.length });
      return;
    }

    const utterance = new SpeechSynthesisUtterance(this.chunks[this.currentIndex]);
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.lang = voice?.lang || 'he-IL';

    utterance.onstart = () => {
      this.onProgress({ current: this.currentIndex + 1, total: this.chunks.length });
    };

    utterance.onend = () => {
      this.currentIndex += 1;
      this.#speakNext(voice, rate, pitch);
    };

    utterance.onerror = (event) => {
      if (this.cancelled || event.error === 'interrupted' || event.error === 'canceled') return;
      this.setState('error');
      this.onError(`Speech error: ${event.error || 'unknown error'}`);
    };

    this.currentUtterance = utterance;
    synth.speak(utterance);
  }

  pause() {
    if (this.state !== 'playing') return;
    window.speechSynthesis.pause();
    this.setState('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    window.speechSynthesis.resume();
    this.setState('playing');
  }

  stop(emitState = true) {
    this.cancelled = true;
    window.speechSynthesis?.cancel?.();
    this.currentIndex = 0;
    this.currentUtterance = null;
    this.chunks = [];
    if (emitState) {
      this.setState('idle');
      this.onProgress({ current: 0, total: 0 });
    }
  }
}
