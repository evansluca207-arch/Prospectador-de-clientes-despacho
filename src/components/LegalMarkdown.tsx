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
        <strong key={idx} className="font-semibold text-[#111827] dark:text-white">
          {seg.text}
        </strong>
      );
    }
    if (seg.type === 'italic') {
      return (
        <em key={idx} className="italic text-[#27303F] dark:text-[#E5E7EB]">
          {seg.text}
        </em>
      );
    }
    if (seg.type === 'code') {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#F3EFE6] dark:bg-[#162033] font-mono text-[0.9em] text-[#111827] dark:text-[#D8B978]"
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
      className={`space-y-3.5 text-[#2D3542] dark:text-[#E2E8F0] ${sizeConfig.bodyClass}`}
    >
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          if (block.level === 2) {
            return (
              <h3
                key={index}
                className={`pt-2 first:pt-0 font-serif font-semibold text-[#111827] dark:text-[#F3F0E8] tracking-[-0.015em] border-b border-[#ECE7DC] dark:border-[#1E293B] pb-1.5 ${sizeConfig.headingClass}`}
              >
                {renderSegments(block.segments)}
              </h3>
            );
          }
          return (
            <h4
              key={index}
              className={`pt-2 first:pt-0 font-semibold text-[#111827] dark:text-[#F3F0E8] tracking-tight ${sizeConfig.headingClass}`}
            >
              {renderSegments(block.segments)}
            </h4>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <p key={index} className="text-[#374151] dark:text-[#D1D5DB] leading-[1.68]">
              {renderSegments(block.segments)}
            </p>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul
              key={index}
              className="list-disc pl-5 space-y-2 text-[#374151] dark:text-[#D1D5DB] marker:text-[#856526] dark:marker:text-[#C5A059]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="leading-[1.65] pl-0.5">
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
              className="list-decimal pl-5 space-y-2 text-[#374151] dark:text-[#D1D5DB] marker:font-semibold marker:text-[#111827] dark:marker:text-[#D8B978]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="leading-[1.65] pl-0.5">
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
              className="border-l-2 border-[#C5A059] bg-[#F6F4EF]/85 dark:bg-[#131B2C]/70 pl-4 py-2.5 pr-3 rounded-r text-[#374151] dark:text-[#CBD5E1] italic leading-relaxed"
            >
              {renderSegments(block.segments)}
            </blockquote>
          );
        }

        return <hr key={index} className="border-[#ECE7DC] dark:border-[#1E293B] my-2" />;
      })}
    </div>
  );
};
