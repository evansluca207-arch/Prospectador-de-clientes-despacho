import React from 'react';
import {
  CHAT_FONT_SIZE_OPTIONS,
  ChatFontSizeKey,
  InlineSegment,
  parseLegalMarkdown,
} from '../utils/legalMarkdown';

interface LegalMarkdownProps {
  content: string;
  fontSize?: ChatFontSizeKey;
}

const renderSegments = (segments: InlineSegment[]) =>
  segments.map((seg, idx) => {
    if (seg.type === 'bold') {
      return (
        <strong key={idx} className="font-semibold text-[#0F172A]">
          {seg.text}
        </strong>
      );
    }
    if (seg.type === 'italic') {
      return (
        <em key={idx} className="italic text-slate-800">
          {seg.text}
        </em>
      );
    }
    if (seg.type === 'code') {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[0.9em] text-[#0F172A]"
        >
          {seg.text}
        </code>
      );
    }
    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
  });

export const LegalMarkdown: React.FC<LegalMarkdownProps> = ({
  content,
  fontSize = 'comfortable',
}) => {
  const blocks = parseLegalMarkdown(content);
  const sizeConfig =
    CHAT_FONT_SIZE_OPTIONS.find((opt) => opt.key === fontSize) ??
    CHAT_FONT_SIZE_OPTIONS[1];

  return (
    <div
      data-testid="legal-markdown-body"
      className={`space-y-3 text-slate-800 ${sizeConfig.bodyClass}`}
    >
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <h3
                key={index}
                className={`pt-2 first:pt-0 font-serif font-semibold text-[#0F172A] tracking-tight border-b border-slate-100 pb-1 ${sizeConfig.headingClass}`}
              >
                {renderSegments(block.segments)}
              </h3>
            );
          }
          return (
            <h4
              key={index}
              className={`pt-2 first:pt-0 font-semibold text-[#0F172A] tracking-tight ${sizeConfig.headingClass}`}
            >
              {renderSegments(block.segments)}
            </h4>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <p key={index} className="text-slate-700 leading-relaxed">
              {renderSegments(block.segments)}
            </p>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul
              key={index}
              className="list-disc pl-5 space-y-1.5 text-slate-700 marker:text-[#C5A059]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="leading-relaxed pl-0.5">
                  {renderSegments(item)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol
              key={index}
              className="list-decimal pl-5 space-y-1.5 text-slate-700 marker:font-semibold marker:text-[#0F172A]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="leading-relaxed pl-0.5">
                  {renderSegments(item)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-[#C5A059]/70 bg-slate-50/70 pl-3.5 py-2 pr-3 rounded-r text-slate-700 italic"
            >
              {renderSegments(block.segments)}
            </blockquote>
          );
        }

        return <hr key={index} className="border-slate-200 my-2" />;
      })}
    </div>
  );
};
