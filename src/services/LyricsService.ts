import type { LyricLine, LyricTimeline, LyricWord } from "../types/domain";
import { parseTimestamp } from "../utils/time";

interface ActiveLyricPosition {
  lineIndex: number;
  wordIndex: number;
}

const LINE_TAG_REGEX = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
const WORD_TAG_REGEX = /<(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?>/g;
const CJK_CHAR_REGEX = /[\u3400-\u9FFF]/;
const WORD_CHAR_REGEX = /[A-Za-z0-9]/;
const PUNCTUATION_REGEX = /[,.!?;:，。！？；：、]/;

function tokenizeText(rawText: string): string[] {
  const tokens: string[] = [];
  let wordBuffer = "";

  for (const char of rawText.trim()) {
    if (/\s/.test(char)) {
      if (wordBuffer) {
        tokens.push(wordBuffer);
        wordBuffer = "";
      }
      continue;
    }

    if (CJK_CHAR_REGEX.test(char)) {
      if (wordBuffer) {
        tokens.push(wordBuffer);
        wordBuffer = "";
      }
      tokens.push(char);
      continue;
    }

    if (WORD_CHAR_REGEX.test(char)) {
      wordBuffer += char;
      continue;
    }

    if (PUNCTUATION_REGEX.test(char)) {
      if (wordBuffer) {
        tokens.push(`${wordBuffer}${char}`);
        wordBuffer = "";
      } else if (tokens.length > 0) {
        tokens[tokens.length - 1] += char;
      } else {
        tokens.push(char);
      }
      continue;
    }

    if (wordBuffer) {
      tokens.push(wordBuffer);
      wordBuffer = "";
    }

    tokens.push(char);
  }

  if (wordBuffer) {
    tokens.push(wordBuffer);
  }

  return tokens.filter((token) => token.trim().length > 0);
}

function parseWordTagSegments(rawLineText: string): Array<{ startMs: number; text: string }> {
  const segments: Array<{ startMs: number; text: string }> = [];

  let match: RegExpExecArray | null;
  let lastIndex = 0;
  let pendingStartMs: number | undefined;

  while ((match = WORD_TAG_REGEX.exec(rawLineText)) !== null) {
    const textSlice = rawLineText.slice(lastIndex, match.index);

    if (pendingStartMs !== undefined && textSlice.trim()) {
      segments.push({
        startMs: pendingStartMs,
        text: textSlice
      });
    }

    pendingStartMs = parseTimestamp(match[1], match[2], match[3]);
    lastIndex = match.index + match[0].length;
  }

  if (pendingStartMs !== undefined) {
    const tail = rawLineText.slice(lastIndex);
    if (tail.trim()) {
      segments.push({
        startMs: pendingStartMs,
        text: tail
      });
    }
  }

  return segments;
}

function buildWordsFromSegments(
  segments: Array<{ startMs: number; text: string }>,
  lineStartMs: number,
  lineEndMs: number
): LyricWord[] {
  if (segments.length === 0) {
    return [];
  }

  const words: LyricWord[] = [];

  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i];
    const nextSegmentStart = segments[i + 1]?.startMs ?? lineEndMs;
    const clampedEnd = Math.max(segment.startMs + 120, nextSegmentStart);
    const tokens = tokenizeText(segment.text);

    if (tokens.length === 0) {
      continue;
    }

    const segmentDuration = Math.max(120, clampedEnd - segment.startMs);
    const tokenDuration = segmentDuration / tokens.length;

    for (let t = 0; t < tokens.length; t += 1) {
      const startMs = Math.round(segment.startMs + tokenDuration * t);
      const endMs = Math.round(
        t === tokens.length - 1
          ? clampedEnd
          : Math.min(clampedEnd, segment.startMs + tokenDuration * (t + 1))
      );

      words.push({
        text: tokens[t],
        startMs,
        endMs: Math.max(startMs + 60, endMs)
      });
    }
  }

  if (words.length > 0 && words[0].startMs < lineStartMs) {
    words[0].startMs = lineStartMs;
  }

  return words;
}

export class LyricsService {
  static parseLrc(rawText: string, durationMs?: number): LyricTimeline {
    const rawLines = rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const lineDrafts: Array<{ startMs: number; text: string; words: LyricWord[] }> = [];

    for (const rawLine of rawLines) {
      const lineTags = Array.from(rawLine.matchAll(LINE_TAG_REGEX));
      if (lineTags.length === 0) {
        continue;
      }

      const lineText = rawLine.replace(LINE_TAG_REGEX, "").trim();
      const wordSegments = parseWordTagSegments(lineText);

      for (const lineTag of lineTags) {
        const startMs = parseTimestamp(lineTag[1], lineTag[2], lineTag[3]);
        lineDrafts.push({
          startMs,
          text: lineText.replace(WORD_TAG_REGEX, "").trim(),
          words: wordSegments.map((segment) => ({
            text: segment.text,
            startMs: segment.startMs,
            endMs: segment.startMs + 120
          }))
        });
      }
    }

    lineDrafts.sort((a, b) => a.startMs - b.startMs);

    const lines: LyricLine[] = lineDrafts.map((draft, index) => {
      const nextStartMs = lineDrafts[index + 1]?.startMs;
      const lineEndMs = Math.max(draft.startMs + 360, nextStartMs ?? durationMs ?? draft.startMs + 2600);

      const words = buildWordsFromSegments(
        draft.words.map((word) => ({ startMs: word.startMs, text: word.text })),
        draft.startMs,
        lineEndMs
      );

      return {
        text: draft.text || "…",
        startMs: draft.startMs,
        endMs: lineEndMs,
        words
      };
    });

    return { lines };
  }

  static getActivePosition(timeline: LyricTimeline | undefined, positionMs: number): ActiveLyricPosition {
    if (!timeline || timeline.lines.length === 0) {
      return { lineIndex: -1, wordIndex: -1 };
    }

    const lineIndex = timeline.lines.findIndex((line, index) => {
      const nextStart = timeline.lines[index + 1]?.startMs ?? line.endMs;
      return positionMs >= line.startMs && positionMs < Math.max(line.endMs, nextStart);
    });

    if (lineIndex < 0) {
      return { lineIndex: -1, wordIndex: -1 };
    }

    const activeLine = timeline.lines[lineIndex];
    if (activeLine.words.length === 0) {
      return { lineIndex, wordIndex: -1 };
    }

    const wordIndex = activeLine.words.findIndex((word, index) => {
      const nextStart = activeLine.words[index + 1]?.startMs ?? word.endMs;
      return positionMs >= word.startMs && positionMs < Math.max(word.endMs, nextStart);
    });

    return {
      lineIndex,
      wordIndex
    };
  }
}
