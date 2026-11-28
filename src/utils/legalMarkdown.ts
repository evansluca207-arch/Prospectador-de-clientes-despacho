export type InlineSegment =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'code'; text: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 2 | 3; segments: InlineSegment[] }
  | { type: 'paragraph'; segments: InlineSegment[] }
  | { type: 'ul'; items: InlineSegment[][] }
  | { type: 'ol'; items: InlineSegment[][] }
  | { type: 'blockquote'; segments: InlineSegment[] }
  | { type: 'hr' };

export type ChatFontSizeKey = 'normal' | 'comfortable' | 'large';

export const CHAT_FONT_SIZE_STORAGE_KEY = 'lg_ai_chat_font_size_v1';

export const CHAT_FONT_SIZE_OPTIONS: Array<{
  key: ChatFontSizeKey;
  label: string;
  description: string;
  px: number;
  bodyClass: string;
  headingClass: string;
}> = [
  {
    key: 'normal',
    label: 'A-',
    description: 'Normal (15px)',
    px: 15,
    bodyClass: 'text-[15px] leading-relaxed',
    headingClass: 'text-[16px] leading-snug',
  },
  {
    key: 'comfortable',
    label: 'A',
    description: 'Cómodo (17px)',
    px: 17,
    bodyClass: 'text-[17px] leading-relaxed',
    headingClass: 'text-[18px] leading-snug',
  },
  {
    key: 'large',
    label: 'A+',
    description: 'Grande (19px)',
    px: 19,
    bodyClass: 'text-[19px] leading-relaxed',
    headingClass: 'text-[20px] leading-snug',
  },
];

export function sanitizeResidualMarkdown(text: string): string {
  return text
    .replace(/^\s*#{1,6}\s*/g, '')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/(^|[\s(])\*+(?=[^\s])/g, '$1')
    .replace(/(?<=[^\s])\*+([\s.,;:!?)]|$)/g, '$1')
    .replace(/\*/g, '');
}

export function parseInlineMarkdown(raw: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const tokenRegex = /(\*\*[^*\n]+?\*\*|__[^_\n]+?__|`[^`\n]+?`|\*[^*\n]+?\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const plain = sanitizeResidualMarkdown(raw.slice(lastIndex, match.index));
      if (plain.length > 0) {
        segments.push({ type: 'text', text: plain });
      }
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const inner = sanitizeResidualMarkdown(token.slice(2, -2));
      if (inner.length > 0) segments.push({ type: 'bold', text: inner });
    } else if (token.startsWith('__') && token.endsWith('__')) {
      const inner = sanitizeResidualMarkdown(token.slice(2, -2));
      if (inner.length > 0) segments.push({ type: 'bold', text: inner });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const inner = token.slice(1, -1).trim();
      if (inner.length > 0) segments.push({ type: 'code', text: inner });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const inner = sanitizeResidualMarkdown(token.slice(1, -1));
      if (inner.length > 0) segments.push({ type: 'italic', text: inner });
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < raw.length) {
    const tail = sanitizeResidualMarkdown(raw.slice(lastIndex));
    if (tail.length > 0) {
      segments.push({ type: 'text', text: tail });
    }
  }

  if (segments.length === 0) {
    const cleaned = sanitizeResidualMarkdown(raw);
    if (cleaned.length > 0) {
      segments.push({ type: 'text', text: cleaned });
    }
  }

  return segments;
}

export function parseLegalMarkdown(markdown: string): MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];

  let paragraphLines: string[] = [];
  let ulItems: InlineSegment[][] = [];
  let olItems: InlineSegment[][] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) {
      blocks.push({ type: 'paragraph', segments: parseInlineMarkdown(joined) });
    }
    paragraphLines = [];
  };

  const flushLists = () => {
    if (ulItems.length > 0) {
      blocks.push({ type: 'ul', items: ulItems });
      ulItems = [];
    }
    if (olItems.length > 0) {
      blocks.push({ type: 'ol', items: olItems });
      olItems = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushParagraph();
      flushLists();
      continue;
    }

    // Horizontal rule
    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      flushParagraph();
      flushLists();
      blocks.push({ type: 'hr' });
      continue;
    }

    // Headings (#, ##, ###, ####, etc.)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushLists();
      const level: 2 | 3 = headingMatch[1].length <= 2 ? 2 : 3;
      const headingText = headingMatch[2].replace(/\s*#+\s*$/, '').trim();
      blocks.push({
        type: 'heading',
        level,
        segments: parseInlineMarkdown(headingText),
      });
      continue;
    }

    // Blockquote (> ...)
    const quoteMatch = trimmed.match(/^>\s*(.+)$/);
    if (quoteMatch) {
      flushParagraph();
      flushLists();
      blocks.push({
        type: 'blockquote',
        segments: parseInlineMarkdown(quoteMatch[1]),
      });
      continue;
    }

    // Unordered list (* item, - item, • item)
    const ulMatch = rawLine.match(/^\s*(?:[*•]|-(?!-))\s+(.+)$/);
    if (ulMatch) {
      flushParagraph();
      if (olItems.length > 0) {
        blocks.push({ type: 'ol', items: olItems });
        olItems = [];
      }
      ulItems.push(parseInlineMarkdown(ulMatch[1].trim()));
      continue;
    }

    // Ordered list (1. item or 1) item)
    const olMatch = rawLine.match(/^\s*\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushParagraph();
      if (ulItems.length > 0) {
        blocks.push({ type: 'ul', items: ulItems });
        ulItems = [];
      }
      olItems.push(parseInlineMarkdown(olMatch[1].trim()));
      continue;
    }

    // Standalone bold subtitle line like "**(a) Diagnóstico preliminar**"
    const standaloneBoldHeading = trimmed.match(/^\*\*([^*]{3,90})\*\*:?$/);
    if (standaloneBoldHeading && paragraphLines.length === 0 && ulItems.length === 0 && olItems.length === 0) {
      blocks.push({
        type: 'heading',
        level: 3,
        segments: [{ type: 'text', text: sanitizeResidualMarkdown(standaloneBoldHeading[1]) }],
      });
      continue;
    }

    flushLists();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushLists();

  return blocks;
}

export function markdownToPlainText(markdown: string): string {
  const blocks = parseLegalMarkdown(markdown);
  const joinSegments = (segs: InlineSegment[]) => segs.map((s) => s.text).join('');

  return blocks
    .map((block) => {
      if (block.type === 'heading') {
        return joinSegments(block.segments);
      }
      if (block.type === 'paragraph' || block.type === 'blockquote') {
        return joinSegments(block.segments);
      }
      if (block.type === 'ul') {
        return block.items.map((item) => `• ${joinSegments(item)}`).join('\n');
      }
      if (block.type === 'ol') {
        return block.items
          .map((item, idx) => `${idx + 1}. ${joinSegments(item)}`)
          .join('\n');
      }
      return '---';
    })
    .join('\n\n')
    .trim();
}
