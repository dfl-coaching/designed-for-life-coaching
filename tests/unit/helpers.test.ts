import { describe, expect, it } from 'vitest';
import { readConfig } from '@/lib/config';
import { isSafeFormAction, newsletterEmailField } from '@/lib/forms';
import { responsiveImage } from '@/lib/storyblok/image';

describe('responsiveImage', () => {
  const asset = (filename: string, extra = {}) => ({ id: 1, filename, alt: 'Coach demonstrating a squat', ...extra });

  it('builds a srcset from the Storyblok image service without upscaling', () => {
    const image = responsiveImage(asset('https://a.storyblok.com/f/123/1000x750/abc/squat.jpg'));

    expect(image).toMatchObject({ width: 1000, height: 750, alt: 'Coach demonstrating a squat' });
    expect(image?.srcSet).toBe(
      'https://a.storyblok.com/f/123/1000x750/abc/squat.jpg/m/480x0/filters:quality(80) 480w, ' +
        'https://a.storyblok.com/f/123/1000x750/abc/squat.jpg/m/800x0/filters:quality(80) 800w',
    );
  });

  it('keeps the focal point the coach set in Storyblok', () => {
    const image = responsiveImage(asset('https://a.storyblok.com/f/1/2000x1000/x/a.jpg', { focus: '10x10:20x20' }));
    expect(image?.src).toContain('filters:quality(80):focal(10x10:20x20)');
  });

  it('passes non-Storyblok images through untouched', () => {
    expect(responsiveImage(asset('https://example.com/a.jpg'))).toEqual({
      src: 'https://example.com/a.jpg',
      alt: 'Coach demonstrating a squat',
      width: undefined,
      height: undefined,
    });
  });

  it('returns null for an empty asset field', () => {
    expect(responsiveImage({ id: null, filename: '' })).toBeNull();
    expect(responsiveImage(undefined)).toBeNull();
  });
});

describe('newsletter forms', () => {
  it.each([
    ['https://example.us21.list-manage.com/subscribe/post?u=1&id=2', 'EMAIL'],
    ['https://app.kit.com/forms/123/subscriptions', 'email_address'],
    ['not a url', 'email_address'],
  ])('uses the right email field name for %s', (action, field) => {
    expect(newsletterEmailField(action)).toBe(field);
  });

  it.each([
    ['https://app.kit.com/forms/1/subscriptions', true],
    ['http://insecure.example.com', false],
    ['javascript:alert(1)', false],
    [undefined, false],
  ])('only accepts https form actions: %s', (action, safe) => {
    expect(isSafeFormAction(action)).toBe(safe);
  });
});

describe('readConfig', () => {
  it('builds production from published content', () => {
    expect(readConfig({ STORYBLOK_PUBLIC_TOKEN: 'pub' })).toMatchObject({ source: 'storyblok', version: 'published', accessToken: 'pub' });
  });

  it('switches to draft content when a preview token is present', () => {
    expect(readConfig({ STORYBLOK_PUBLIC_TOKEN: 'pub', STORYBLOK_PREVIEW_TOKEN: 'prev' })).toMatchObject({
      version: 'draft',
      accessToken: 'prev',
    });
  });

  it('fails fast with a helpful message when no token is configured', () => {
    expect(() => readConfig({})).toThrow(/STORYBLOK_PUBLIC_TOKEN/);
  });

  it('allows local work from fixtures without any token', () => {
    expect(readConfig({ CONTENT_SOURCE: 'fixtures' }).source).toBe('fixtures');
  });

  it('normalises the site URL', () => {
    expect(readConfig({ CONTENT_SOURCE: 'fixtures', NEXT_PUBLIC_SITE_URL: 'https://example.com/' }).siteUrl).toBe('https://example.com');
  });
});
