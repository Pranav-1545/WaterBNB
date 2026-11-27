export function normalizeText(text = "") {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9₹\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a, b) {
  a = String(a).toLowerCase();
  b = String(b).toLowerCase();

  if (a.length > b.length) [a, b] = [b, a];

  let previous = Array.from({ length: a.length + 1 }, (_, i) => i);

  for (let j = 1; j <= b.length; j++) {
    const current = [j];

    for (let i = 1; i <= a.length; i++) {
      current[i] = Math.min(
        current[i - 1] + 1,
        previous[i] + 1,
        previous[i - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }

    previous = current;
  }

  return previous[a.length];
}

export function similarity(a, b) {
  if (!a || !b) return 0;

  const distance = levenshtein(a, b);
  const length = Math.max(a.length, b.length);

  return length === 0 ? 1 : 1 - distance / length;
}

function fuzzyWordMatch(word, keyword, threshold = 0.78) {
  if (word === keyword) return true;

  if (word.length < 4 || keyword.length < 4) return false;

  // Only allow fuzzy matching when word lengths are reasonably close.
  if (Math.abs(word.length - keyword.length) > 2) return false;

  return similarity(word, keyword) >= threshold;
}

export function fuzzyContains(text, keywords, threshold = 0.78) {
  const normalizedText = normalizeText(text);
  const textWords = normalizedText.split(" ").filter(Boolean);

  return keywords.some((keyword) => {
    const normalizedKeyword = normalizeText(keyword);

    if (!normalizedKeyword) return false;

    // Exact phrase matching is always preferred.
    if (` ${normalizedText} `.includes(` ${normalizedKeyword} `)) {
      return true;
    }

    const keywordWords = normalizedKeyword.split(" ");

    // Multi-word phrases must match as a phrase.
    // Do not fuzzy-match each word independently.
    if (keywordWords.length > 1) return false;

    return textWords.some((word =>
      fuzzyWordMatch(word, normalizedKeyword, threshold)
    ));
  });
}
