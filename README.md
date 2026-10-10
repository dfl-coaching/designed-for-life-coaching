# Designed for Life website

Next.js static site with Storyblok as the CMS, hosted free on Cloudflare Pages. The coach edits content visually in Storyblok; publishing triggers a rebuild, and the site is live about a minute later.

## How it fits together

```
Storyblok (content + visual editor)
   │  publish ──► webhook ──► Cloudflare Pages: production build (published content)
   │  publish ──► webhook ──► Cloudflare Pages: preview build (draft content, noindex)*
   │
   └─ visual editor loads the preview build in an iframe; edits appear live as the coach types
```

\* Storyblok has no "story saved" webhook, so brand-new pages reach the preview build via a manual refresh. See step 3 under setup.

The block library lives in code (`src/lib/storyblok/schema.ts`). That one file drives both the Storyblok components (`npm run schema:push`) and the TypeScript types for every block, so the CMS and the code cannot drift apart silently.

## Local development

```bash
nvm use
npm install
npm run dev:fixtures      # runs against fixtures/stories.json, no Storyblok account needed
cp .env.example .env.local
npm run dev               # runs against the real space once tokens are set
```

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript, strict mode |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Builds from fixtures, then runs Playwright on desktop and mobile viewports |
| `npm run schema:diff` | Shows what `schema:push` would change in Storyblok |
| `npm run schema:push` | Creates and updates Storyblok components from `schema.ts` |
| `npm run build` | Static export to `out/` |

## One-time setup

Create every account in the coach's name, using the coach's email, from the start. You then join as a collaborator and remove yourself at handover. This avoids ownership transfers later.

### 1. Storyblok

1. Create the space (EU region) under the coach's account.
2. The trial starts on Growth Plus. Before day 45, go to Settings > Subscription and switch to **Starter (free)**. If no plan is chosen, editing locks.
3. Delete the demo components (`grid`, `feature`, `teaser`), then run `npm run schema:push`.
4. Create the content: a `site-settings` story (content type *Site settings*), `home`, `coaching`, `about`, `contact`, `thank-you` (all *Page*), and a `blog` folder whose start page is a *Page* and whose posts use *Blog post*. `fixtures/stories.json` mirrors this structure.
5. Settings > Access tokens: create a **Public** token (production) and a **Preview** token (preview build).

### 2. Cloudflare Pages

Create two projects from the same GitHub repo, both with build command `npm run build` and output directory `out`:

| Project | Branch | Environment variables |
| --- | --- | --- |
| `designed-for-life` | `main` | `STORYBLOK_PUBLIC_TOKEN`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WEB3FORMS_KEY`, `NODE_VERSION=22` |
| `designed-for-life-preview` | `main` | `STORYBLOK_PREVIEW_TOKEN`, `NEXT_PUBLIC_SITE_URL` (the preview URL), `NEXT_PUBLIC_WEB3FORMS_KEY`, `NODE_VERSION=22` |

Point the custom domain at the production project. In each project, under Settings > Builds > Deploy hooks, create a hook and copy the URL.

### 3. Wire Storyblok to the builds

- Settings > Webhooks: on the story events **published, unpublished, deleted, moved**, call the production deploy hook, and add a second webhook with the same events calling the preview deploy hook. Storyblok has no "story saved" event, so for brand-new pages install the Task Manager app and create a "Refresh preview" task that POSTs to the preview deploy hook.
- Settings > Visual Editor: set the default environment to the preview project's URL (for example `https://designed-for-life-preview.pages.dev/`).
- Content > each story > Config: set the *Real path* for `home` to `/`.

### 4. Forms

- **Contact:** sign up at web3forms.com with the coach's email and put the access key in `NEXT_PUBLIC_WEB3FORMS_KEY`. Submissions go to that inbox, then redirect to `/thank-you/`. If the key is missing, the contact block hides itself rather than showing a broken form.
- **Newsletter:** paste the signup form's action URL from MailerLite (Forms > Embedded forms > HTML code) into the *Newsletter signup* block. The provider is detected from the URL. MailerLite forms are sent in the background and confirmed inline, with the message set in the block's *Success message* field. Kit and Mailchimp URLs post normally and follow the provider's redirect. After pulling this change, run `npm run schema:push` to add the *Success message* field.

## Known trade-offs

- **Static export.** Pages are rebuilt on publish rather than rendered on request. This is free and fast, but new pages take about a minute to appear.
- **Preview of brand-new pages.** A page shows in the visual editor after its first save triggers a preview rebuild. Edits to existing pages appear live while typing.
- **Rich text** is rendered as HTML. It comes from the CMS, never from visitors, so this is safe, but don't add a block that lets visitors submit rich text.
- **Fonts** load from Google Fonts. To avoid the third-party request (for GDPR), self-host them in `public/fonts`.

## Adding a new block

1. Define it in `schema.ts` and allow it in `page.body` (or wherever it nests).
2. Build the component in `src/components/blocks/`, typed with `BlockProps<'your_block'>`.
3. Register it in `BlockRenderer.tsx`. The unit tests fail if a section block has no component.
4. Run `npm run schema:diff`, then `npm run schema:push`.
5. Add an example to `fixtures/stories.json` so e2e covers it.
