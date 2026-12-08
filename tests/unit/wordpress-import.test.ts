import { describe, expect, it } from 'vitest';
import { rewriteOldUrl } from '../../scripts/wordpress/convert';
import { htmlToRichText } from '../../scripts/wordpress/html-to-richtext';

describe('htmlToRichText', () => {
  it('keeps headings, paragraphs and inline formatting from Gutenberg markup', () => {
    const doc = htmlToRichText(
      '<!-- wp:heading --><h2 class="wp-block-heading"><strong>Why it matters</strong></h2><!-- /wp:heading -->' +
        '<!-- wp:paragraph --><p>Lift <strong>heavy</strong>, rest <em>well</em> &amp; <a href="https://example.com">read more</a>.</p><!-- /wp:paragraph -->',
    );

    expect(doc.content).toEqual([
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Why it matters' }] },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Lift ' },
          { type: 'text', text: 'heavy', marks: [{ type: 'bold' }] },
          { type: 'text', text: ', rest ' },
          { type: 'text', text: 'well', marks: [{ type: 'italic' }] },
          { type: 'text', text: ' & ' },
          { type: 'text', text: 'read more', marks: [{ type: 'link', attrs: { href: 'https://example.com', linktype: 'url', target: '_self' } }] },
          { type: 'text', text: '.' },
        ],
      },
    ]);
  });

  it('turns figures into an image followed by an italic caption', () => {
    const doc = htmlToRichText('<figure class="wp-block-image"><img src="https://x.test/a.jpg" alt="Squat"/><figcaption>Keep your back straight</figcaption></figure>');

    expect(doc.content).toEqual([
      { type: 'paragraph', content: [{ type: 'image', attrs: { src: 'https://x.test/a.jpg', alt: 'Squat', title: '' } }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Keep your back straight', marks: [{ type: 'italic' }] }] },
    ]);
  });

  it('converts lists and separators, and drops empty spacers', () => {
    const doc = htmlToRichText('<div style="height:40px" aria-hidden="true" class="wp-block-spacer"></div><ul><li>One</li><li>Two</li></ul><hr class="wp-block-separator"/>');

    expect((doc.content ?? []).map((node) => node.type)).toEqual(['bullet_list', 'horizontal_rule']);
    expect(doc.content?.[0]?.content).toHaveLength(2);
  });

  it('caps heading levels so the page title stays the only h1', () => {
    const doc = htmlToRichText('<h1>Title</h1><h6>Small</h6>');
    expect((doc.content ?? []).map((node) => node.attrs?.level)).toEqual([2, 4]);
  });

  it('applies the URL rewrite to links and images', () => {
    const doc = htmlToRichText('<p><a href="old">x</a><img src="old-img"/></p>', { rewriteUrl: (url) => `new-${url}` });
    expect(JSON.stringify(doc)).toContain('"href":"new-old"');
    expect(JSON.stringify(doc)).toContain('"src":"new-old-img"');
  });
});

describe('rewriteOldUrl', () => {
  const posts = new Set(['glutes-workout']);

  it.each([
    ['https://www.designedforlifecoaching.com/glutes-workout/', '/blog/glutes-workout/'],
    ['https://designedforlifecoaching.com/health/', '/about/#values'],
    ['https://www.designedforlifecoaching.com/contact-me/', '/contact/'],
    ['https://designedforlifecoaching.com/wp-content/uploads/a.jpg', 'https://www.designedforlifecoaching.com/wp-content/uploads/a.jpg'],
    ['https://www.youtube.com/watch?v=1', 'https://www.youtube.com/watch?v=1'],
  ])('%s becomes %s', (from, to) => {
    expect(rewriteOldUrl(from, posts)).toBe(to);
  });
});
