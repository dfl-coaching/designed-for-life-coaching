import { describe, expect, it, vi } from 'vitest';
import { readConfig } from '@/lib/config';
import { isSafeFormAction, newsletterFormSpec, submitInBackground } from '@/lib/forms';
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
  it('uses MailerLite\'s field names and confirms inline', () => {
    expect(newsletterFormSpec('https://assets.mailerlite.com/jsonp/123/forms/456/subscribe')).toEqual({
      provider: 'mailerlite',
      emailField: 'fields[email]',
      hiddenFields: { 'ml-submit': '1', anticsrf: 'true' },
      confirmsInline: true,
    });
  });

  it.each([
    ['https://example.us21.list-manage.com/subscribe/post?u=1&id=2', 'mailchimp', 'EMAIL'],
    ['https://app.kit.com/forms/123/subscriptions', 'kit', 'email_address'],
    ['not a url', 'kit', 'email_address'],
  ])('lets %s redirect as usual', (action, provider, emailField) => {
    expect(newsletterFormSpec(action)).toMatchObject({ provider, emailField, hiddenFields: {}, confirmsInline: false });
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

describe('submitInBackground', () => {
  const action = 'https://assets.mailerlite.com/jsonp/123/forms/456/subscribe';

  it('posts the form without leaving the page and reports success', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }));
    const body = new FormData();
    body.set('fields[email]', 'coach@example.com');

    await expect(submitInBackground(action, body, fetchFn)).resolves.toBe('success');
    expect(fetchFn).toHaveBeenCalledWith(action, { method: 'POST', body, mode: 'no-cors' });
  });

  it('reports an error when the request cannot be sent', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(submitInBackground(action, new FormData(), fetchFn)).resolves.toBe('error');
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
