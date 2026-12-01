"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import * as React from "react";

interface RichTextLatexProps {
  content: string;
  className?: string;
}

export function RichTextLatex({ content, className = "" }: RichTextLatexProps) {
  const renderedHtml = React.useMemo(() => {
    if (!content) return "";
    // Escape raw HTML to prevent XSS
    let safe = content
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Block LaTeX $$...$$
    safe = safe.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => {
      try {
        return `<div class="my-2 overflow-x-auto">${katex.renderToString(tex.trim(), {
          displayMode: true,
          throwOnError: false,
        })}</div>`;
      } catch {
        return tex;
      }
    });

    // Inline LaTeX $...$
    safe = safe.replace(/\$([^$\n]+?)\$/g, (_, tex: string) => {
      try {
        return katex.renderToString(tex.trim(), {
          displayMode: false,
          throwOnError: false,
        });
      } catch {
        return tex;
      }
    });

    // Bold **text**
    safe = safe.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
    // Line breaks
    safe = safe.replace(/\n/g, "<br />");

    return safe;
  }, [content]);

  return (
    <div
      className={`text-sm leading-relaxed text-text ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
