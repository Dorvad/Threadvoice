const STORAGE_KEY = 'threadvoice-settings-v1';

const defaultSettings = {
  voiceURI: '',
  rate: 1,
  pitch: 1,
  stripUsernames: true,
  stripSubreddits: true,
  stripUiLabels: true,
  stripLinks: true,
  stripMetadata: true,
  softenMarkdown: true,
};

export function loadSettings() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...defaultSettings, ...parsed };
  } catch {
    return { ...defaultSettings };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultSettings, ...settings }));
}
