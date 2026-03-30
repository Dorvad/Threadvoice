export function cleanRedditText(rawText, title = '', options = {}) {
  const settings = {
    stripUsernames: true,
    stripSubreddits: true,
    stripUiLabels: true,
    stripLinks: true,
    stripMetadata: true,
    softenMarkdown: true,
    ...options,
  };

  let text = `${title ? `${title.trim()}\n\n` : ''}${rawText || ''}`;

  text = text.replace(/\r\n?/g, '\n');

  if (settings.stripLinks) {
    text = text.replace(/https?:\/\/\S+/gi, ' ');
    text = text.replace(/www\.\S+/gi, ' ');
  }

  if (settings.stripUsernames) {
    text = text.replace(/\bu\/[A-Za-z0-9_-]+/g, '');
    text = text.replace(/\bUser\s*\d+\s*:/gi, '');
    text = text.replace(/^\s*@[A-Za-z0-9_.-]+\s*:?/gim, '');
  }

  if (settings.stripSubreddits) {
    text = text.replace(/\br\/[A-Za-z0-9_]+/g, '');
  }

  if (settings.stripUiLabels) {
    const labels = [
      'Share', 'Reply', 'Award', 'Report', 'Save', 'Follow', 'More replies', 'View all comments',
      'Continue this thread', 'Give Award', 'Permalink', 'Sort by: best', 'best', 'top', 'new',
      'NSFW', 'Spoiler'
    ];

    for (const label of labels) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`^\\s*${escaped}\\s*$`, 'gim'), '');
    }
  }

  if (settings.stripMetadata) {
    text = text.replace(/\b\d+\s*(?:points?|upvotes?|comments?)\b/gi, '');
    text = text.replace(/\b\d+\s*(?:hr|hrs|hour|hours|min|mins|minute|minutes|day|days|week|weeks|month|months|year|years)\s+ago\b/gi, '');
    text = text.replace(/\b(?:edited|stickied|locked)\b/gi, '');
    text = text.replace(/^\s*Posted by.*$/gim, '');
  }

  if (settings.softenMarkdown) {
    text = text.replace(/^\s*>+/gm, '');
    text = text.replace(/^\s*[-*•]+\s+/gm, '• ');
    text = text.replace(/\*\*(.*?)\*\*/g, '$1');
    text = text.replace(/__(.*?)__/g, '$1');
    text = text.replace(/`([^`]+)`/g, '$1');
    text = text.replace(/\[(.*?)\]\((.*?)\)/g, '$1');
    text = text.replace(/#{1,6}\s*/g, '');
    text = text.replace(/\bAITA\b/gi, 'Am I the asshole');
    text = text.replace(/\bTIFU\b/gi, 'Today I messed up');
    text = text.replace(/\bIMO\b/gi, 'in my opinion');
    text = text.replace(/\bTL;DR\b/gi, 'Too long, did not read');
  }

  text = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, ' ');
  text = text.replace(/[\t ]+/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.replace(/[ ]+([,.!?;:])/g, '$1');
  text = text.replace(/([,.!?;:])(\S)/g, '$1 $2');

  const lines = text
    .split('\n')
    .map(line => line.trim())
    .filter((line, index, arr) => !(line === '' && arr[index - 1] === ''));

  return lines.join('\n').trim();
}

export function estimateMinutes(text, rate = 1) {
  const words = (text.trim().match(/\S+/g) || []).length;
  const wordsPerMinute = 160 * rate;
  return words === 0 ? 0 : words / wordsPerMinute;
}
