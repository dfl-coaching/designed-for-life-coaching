import { parse, NodeType, type HTMLElement, type Node } from 'node-html-parser';

/**
 * Converts WordPress (Gutenberg) post HTML into Storyblok rich text.
 *
 * Covers what the Designed for Life posts actually use: paragraphs, h2 to h4, bold,
 * italic, links, line breaks, lists, images with captions, quotes and separators.
 * Spacers, groups and galleries are unwrapped. Anything unrecognised keeps its text,
 * so no words are ever dropped silently.
 */

type Mark = { type: 'bold' } | { type: 'italic' } | { type: 'link'; attrs: { href: string; linktype: 'url'; target: '_self' | '_blank' } };

export type RichNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  text?: string;
  marks?: Mark[];
};

export type ConvertOptions = {
  /** Rewrites links and image URLs, e.g. old post URLs to their new /blog/ paths. */
  rewriteUrl?: (url: string) => string;
};

const BLOCK_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'figure', 'blockquote', 'hr', 'div', 'section', 'img', 'iframe', 'table']);

export function htmlToRichText(html: string, options: ConvertOptions = {}): RichNode {
  const rewrite = options.rewriteUrl ?? ((url: string) => url);
  const root = parse(html.replace(/<!--[\s\S]*?-->/g, ''), { comment: false });
  const content = blockChildren(root, rewrite);
  return { type: 'doc', content: content.length > 0 ? content : [{ type: 'paragraph' }] };
}

function blockChildren(parent: HTMLElement, rewrite: (url: string) => string): RichNode[] {
  const blocks: RichNode[] = [];
  let looseInline: Node[] = [];

  const flushLoose = () => {
    const inline = inlineNodes(looseInline, [], rewrite);
    if (hasText(inline)) blocks.push({ type: 'paragraph', content: inline });
    looseInline = [];
  };

  for (const child of parent.childNodes) {
    if (child.nodeType === NodeType.ELEMENT_NODE && BLOCK_TAGS.has(tagOf(child))) {
      flushLoose();
      blocks.push(...blockNode(child as HTMLElement, rewrite));
    } else {
      looseInline.push(child);
    }
  }
  flushLoose();
  return blocks;
}

function blockNode(element: HTMLElement, rewrite: (url: string) => string): RichNode[] {
  const tag = tagOf(element);

  switch (tag) {
    case 'p': {
      const inline = inlineNodes(element.childNodes, [], rewrite);
      return hasText(inline) || inline.some((node) => node.type === 'image') ? [{ type: 'paragraph', content: inline }] : [];
    }
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      // The page title is the only h1, so post headings start at level 2.
      const level = Math.min(Math.max(Number(tag.slice(1)), 2), 4);
      const inline = inlineNodes(element.childNodes, [], rewrite).filter((node) => node.type !== 'image');
      return hasText(inline) ? [{ type: 'heading', attrs: { level }, content: stripBold(inline) }] : [];
    }
    case 'ul':
    case 'ol': {
      const items = element.childNodes
        .filter((child): child is HTMLElement => tagOf(child) === 'li')
        .map((li) => ({ type: 'list_item', content: listItemContent(li, rewrite) }))
        .filter((item) => item.content.length > 0);
      return items.length > 0 ? [{ type: tag === 'ul' ? 'bullet_list' : 'ordered_list', content: items }] : [];
    }
    case 'blockquote': {
      const inner = blockChildren(element, rewrite).map((node) => (node.type === 'paragraph' ? node : { type: 'paragraph', content: textOf(node) }));
      return inner.length > 0 ? [{ type: 'blockquote', content: inner }] : [];
    }
    case 'hr':
      return [{ type: 'horizontal_rule' }];
    case 'img':
      return imageParagraph(element, rewrite);
    case 'figure': {
      const nodes: RichNode[] = [];
      for (const img of element.querySelectorAll('img')) nodes.push(...imageParagraph(img, rewrite));
      const iframe = element.querySelector('iframe');
      const embedUrl = iframe?.getAttribute('src') ?? element.querySelector('.wp-block-embed__wrapper')?.text.trim();
      if (embedUrl) nodes.push(linkParagraph(embedUrl, 'Watch the video', rewrite));
      for (const caption of element.querySelectorAll('figcaption')) {
        const inline = inlineNodes(caption.childNodes, [{ type: 'italic' }], rewrite);
        if (hasText(inline)) nodes.push({ type: 'paragraph', content: inline });
      }
      // Gallery figures nest further figures; their images were collected above.
      return nodes;
    }
    case 'iframe': {
      const src = element.getAttribute('src');
      return src ? [linkParagraph(src, 'Watch the video', rewrite)] : [];
    }
    default:
      // div, section, table and anything else: unwrap and keep converting.
      return blockChildren(element, rewrite);
  }
}

function listItemContent(li: HTMLElement, rewrite: (url: string) => string): RichNode[] {
  const nested = li.childNodes.filter((child) => ['ul', 'ol'].includes(tagOf(child)));
  const inline = inlineNodes(
    li.childNodes.filter((child) => !nested.includes(child)),
    [],
    rewrite,
  );
  const content: RichNode[] = hasText(inline) ? [{ type: 'paragraph', content: inline }] : [];
  for (const list of nested) content.push(...blockNode(list as HTMLElement, rewrite));
  return content;
}

function inlineNodes(nodes: Node[], marks: Mark[], rewrite: (url: string) => string): RichNode[] {
  const out: RichNode[] = [];

  for (const node of nodes) {
    if (node.nodeType === NodeType.TEXT_NODE) {
      const text = decode(node.rawText).replace(/\s+/g, ' ');
      if (text) out.push(marks.length > 0 ? { type: 'text', text, marks: [...marks] } : { type: 'text', text });
      continue;
    }
    if (node.nodeType !== NodeType.ELEMENT_NODE) continue;

    const element = node as HTMLElement;
    switch (tagOf(element)) {
      case 'strong':
      case 'b':
        out.push(...inlineNodes(element.childNodes, addMark(marks, { type: 'bold' }), rewrite));
        break;
      case 'em':
      case 'i':
      case 'cite':
        out.push(...inlineNodes(element.childNodes, addMark(marks, { type: 'italic' }), rewrite));
        break;
      case 'a': {
        const href = element.getAttribute('href');
        const link: Mark | null = href
          ? { type: 'link', attrs: { href: rewrite(href), linktype: 'url', target: element.getAttribute('target') === '_blank' ? '_blank' : '_self' } }
          : null;
        out.push(...inlineNodes(element.childNodes, link ? addMark(marks, link) : marks, rewrite));
        break;
      }
      case 'br':
        out.push({ type: 'hard_break' });
        break;
      case 'img':
        out.push(...imageNodes(element, rewrite));
        break;
      default:
        out.push(...inlineNodes(element.childNodes, marks, rewrite));
    }
  }
  return trimEdges(out);
}

function imageNodes(img: HTMLElement, rewrite: (url: string) => string): RichNode[] {
  const src = img.getAttribute('src');
  if (!src) return [];
  return [{ type: 'image', attrs: { src: rewrite(src), alt: decode(img.getAttribute('alt') ?? ''), title: '' } }];
}

function imageParagraph(img: HTMLElement, rewrite: (url: string) => string): RichNode[] {
  const image = imageNodes(img, rewrite);
  return image.length > 0 ? [{ type: 'paragraph', content: image }] : [];
}

function linkParagraph(url: string, label: string, rewrite: (url: string) => string): RichNode {
  return {
    type: 'paragraph',
    content: [{ type: 'text', text: label, marks: [{ type: 'link', attrs: { href: rewrite(url), linktype: 'url', target: '_blank' } }] }],
  };
}

function addMark(marks: Mark[], mark: Mark): Mark[] {
  return marks.some((existing) => existing.type === mark.type) ? marks : [...marks, mark];
}

/** Headings are already bold; a bold mark on top adds nothing. */
function stripBold(nodes: RichNode[]): RichNode[] {
  return nodes.map((node) => {
    if (!node.marks) return node;
    const marks = node.marks.filter((mark) => mark.type !== 'bold');
    const { marks: _dropped, ...rest } = node;
    return marks.length > 0 ? { ...rest, marks } : rest;
  });
}

function trimEdges(nodes: RichNode[]): RichNode[] {
  const out = [...nodes];
  while (out[0]?.type === 'hard_break') out.shift();
  while (out.at(-1)?.type === 'hard_break') out.pop();
  const first = out[0];
  if (first?.type === 'text' && first.text) first.text = first.text.replace(/^\s+/, '');
  const last = out.at(-1);
  if (last?.type === 'text' && last.text) last.text = last.text.replace(/\s+$/, '');
  return out.filter((node) => node.type !== 'text' || node.text);
}

function hasText(nodes: RichNode[]): boolean {
  return nodes.some((node) => node.type === 'text' && node.text?.trim());
}

function textOf(node: RichNode): RichNode[] {
  if (node.type === 'text') return [node];
  return (node.content ?? []).flatMap(textOf);
}

function tagOf(node: Node): string {
  return node.nodeType === NodeType.ELEMENT_NODE ? (node as HTMLElement).rawTagName?.toLowerCase() ?? '' : '';
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };

export function decode(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match);
}
