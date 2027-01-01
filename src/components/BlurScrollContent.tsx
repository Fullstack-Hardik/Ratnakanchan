'use client';
import React, { useEffect, useMemo, useRef } from 'react';

const ALLOWED_TAGS = new Set([
  'a', 'blockquote', 'br', 'div', 'em', 'figcaption', 'figure',
  'h2', 'h3', 'h4', 'img', 'li', 'ol', 'p', 'strong', 'ul',
]);

const VOID_TAGS = new Set(['br', 'img']);

const ALLOWED_ATTRS = new Set(['src', 'alt', 'class', 'href', 'width', 'height', 'loading', 'title']);

function isSafeUrl(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  );
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

function parseAttributes(attrString: string): Record<string, string | number> {
  const props: Record<string, string | number> = {};
  const attrRegex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(attrString)) !== null) {
    const rawName = match[1].toLowerCase();
    if (!ALLOWED_ATTRS.has(rawName)) continue;

    const rawValue = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
    if ((rawName === 'href' || rawName === 'src') && !isSafeUrl(rawValue)) continue;

    if (rawName === 'class') {
      props.className = rawValue;
    } else if (rawName === 'width' || rawName === 'height') {
      const num = Number(rawValue);
      if (Number.isFinite(num) && num > 0) props[rawName] = num;
    } else {
      props[rawName] = rawValue;
    }
  }

  return props;
}

interface StackNode {
  tag: string;
  props: Record<string, string | number>;
  children: React.ReactNode[];
}

function renderSafeHtml(html: string): React.ReactNode[] {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '');

  const root: StackNode = { tag: 'root', props: {}, children: [] };
  const stack: StackNode[] = [root];
  const tokenRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let lastIndex = 0;
  let keyCounter = 0;
  let match: RegExpExecArray | null;

  const pushNode = (node: React.ReactNode) => {
    stack[stack.length - 1].children.push(node);
  };

  while ((match = tokenRegex.exec(stripped)) !== null) {
    if (match.index > lastIndex) {
      const text = decodeEntities(stripped.slice(lastIndex, match.index));
      if (text) pushNode(text);
    }

    const fullMatch = match[0];
    const tag = match[1].toLowerCase();
    const isClosing = fullMatch.startsWith('</');

    if (ALLOWED_TAGS.has(tag)) {
      if (isClosing) {
        for (let i = stack.length - 1; i > 0; i--) {
          if (stack[i].tag === tag) {
            const node = stack.pop()!;
            pushNode(
              React.createElement(node.tag, { ...node.props, key: keyCounter++ }, ...node.children)
            );
            break;
          }
        }
      } else {
        const props = parseAttributes(match[2] ?? '');
        if (tag === 'a' && typeof props.href === 'string' && props.href.startsWith('http')) {
          props.rel = 'noopener noreferrer';
        }
        if (VOID_TAGS.has(tag) || fullMatch.endsWith('/>')) {
          pushNode(React.createElement(tag, { ...props, key: keyCounter++ }));
        } else {
          stack.push({ tag, props, children: [] });
        }
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < stripped.length) {
    const text = decodeEntities(stripped.slice(lastIndex));
    if (text) pushNode(text);
  }

  while (stack.length > 1) {
    const node = stack.pop()!;
    pushNode(
      React.createElement(node.tag, { ...node.props, key: keyCounter++ }, ...node.children)
    );
  }

  return root.children;
}

export default function BlurScrollContent({ html }: { html: string }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const safeContent = useMemo(() => renderSafeHtml(html), [html]);

  useEffect(() => {
    if (!contentRef.current) return;

    const elements = contentRef.current.querySelectorAll('p, h2, h3, h4, img, ul, ol, blockquote');

    elements.forEach((el) => {
      el.classList.add('blur-reveal');
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          }
        });
      },
      {
        rootMargin: '0px 0px -10% 0px',
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [safeContent]);

  return (
    <div
      ref={contentRef}
      className="blog-article-content max-w-4xl mx-auto text-gray-700 font-light leading-relaxed"
    >
      {safeContent}
    </div>
  );
}
