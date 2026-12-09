import type { ReactNode } from 'react';
import { INLINE_LINKABLE_PATTERNS, sanitizeHttpsUrl } from '../lib/linkBuilders';

interface LinkedTextProps {
  text: string;
}

const COMBINED_RE = new RegExp(
  INLINE_LINKABLE_PATTERNS.map((item) => `(${item.pattern.source})`).join('|'),
  'gi'
);

function resolveUrlForMatch(matchText: string): string | undefined {
  for (const item of INLINE_LINKABLE_PATTERNS) {
    const testRe = new RegExp(`^(?:${item.pattern.source})$`, 'i');
    if (testRe.test(matchText)) {
      const candidate = item.getUrl(matchText);
      const safe = sanitizeHttpsUrl(candidate);
      if (safe) return safe;
    }
  }
  return undefined;
}

export function LinkedText({ text }: LinkedTextProps) {
  if (!text) return null;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;

  COMBINED_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = COMBINED_RE.exec(text)) !== null) {
    const matchedText = match[0];
    const start = match.index;

    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const url = resolveUrlForMatch(matchedText);
    if (url) {
      nodes.push(
        <a
          key={`link-${keyCounter++}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-700 underline decoration-blue-700/40 underline-offset-2 hover:text-blue-800 hover:decoration-blue-800"
        >
          {matchedText}
        </a>
      );
    } else {
      nodes.push(matchedText);
    }

    lastIndex = start + matchedText.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
}
