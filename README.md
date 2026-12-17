# Designed For Life website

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

### On Windows

1. Install Node.js LTS (version 22 or newer) from nodejs.org, keeping the default options.
2. Right-click the zip, choose **Extract All**, then open the extracted folder until you see `package.json`.
3. Right-click inside the folder and choose **Open in Terminal**. On Windows 10, type `cmd` in the File Explorer address bar and press Enter.
4. Run `npm install`, then `npm run dev:fixtures`, and open http://localhost:3000. Press Ctrl+C in the terminal to stop.

If PowerShell says "running scripts is disabled on this system", either use Command Prompt instead or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. `nvm use` is only for Mac and Linux, so skip it on Windows.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript, strict mode |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Builds from fixtures, then runs Playwright on desktop and mobile viewports |
| `npm run schema:diff` | Shows what `schema:push` would change in Storyblok |
| `npm run schema:push` | Creates and updates Storyblok components from `schema.ts` |
| `npm run build` | Static export to `out/` |
| `npm run import:wordpress -- data/wordpress-export.xml` | Converts a WordPress export into `fixtures/posts.json` and `public/_redirects` |

## One-time setup

Create every account in the coach's name, using the coach's email, from the start. You then join as a collaborator and remove yourself at handover. This avoids ownership transfers later.

### 1. Storyblok

One command does the Storyblok side: `npm run storyblok:setup`. It is safe to run again; it updates what is there instead of making copies, and carries on where it stopped if interrupted.

1. Create the space (EU server location, the default) under the coach's account. The trial starts on Growth Plus; before day 45, go to Settings > Subscription and switch to **Starter (free)**, or editing locks.
2. In the coach's account, **My account > Personal access tokens > Generate New Token**: limit it to the Designed For Life space and select all scopes.
3. Copy `.env.example` to `.env.local` and fill in `STORYBLOK_SPACE_ID` (Settings > General) and `STORYBLOK_MANAGEMENT_TOKEN`.
4. Run `npm run storyblok:check` to see what will happen, then `npm run storyblok:setup`. It:
   - pushes the block library (`schema.ts`),
   - creates the public and preview access tokens if missing, and prints them for Cloudflare,
   - creates the `blog` and `videos` folders,
   - copies every image from the WordPress site into Storyblok's asset library and points the content at the copies,
   - creates or updates every page, post and video from `fixtures/` and publishes them,
   - removes the demo blocks (`grid`, `feature`, `teaser`),
   - with `STORYBLOK_PREVIEW_URL`, `CLOUDFLARE_DEPLOY_HOOK_LIVE` and `CLOUDFLARE_DEPLOY_HOOK_PREVIEW` set, also sets the visual editor's preview page and the webhooks that rebuild the site. Run it again after creating the Cloudflare projects (step 3 below).

It runs at the free plan's API limit (3 requests a second), so the first run takes about 3 minutes plus image downloads. An image that can't be downloaded is listed at the end and keeps loading from WordPress; running again retries it.

### 2. Cloudflare Pages

Create two projects from the same GitHub repo, both with build command `npm run build` and output directory `out`:

| Project | Branch | Environment variables |
| --- | --- | --- |
| `designed-for-life` | `main` | `STORYBLOK_PUBLIC_TOKEN`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_WEB3FORMS_KEY`, `NODE_VERSION=22` |
| `designed-for-life-preview` | `main` | `STORYBLOK_PREVIEW_TOKEN`, `NEXT_PUBLIC_SITE_URL` (the preview URL), `NEXT_PUBLIC_WEB3FORMS_KEY`, `NODE_VERSION=22` |

Point the custom domain at the production project. In each project, under Settings > Builds > Deploy hooks, create a hook and copy the URL.

### 3. Wire Storyblok to the builds

Put the two deploy hook URLs and the preview site's address in `.env.local` (`CLOUDFLARE_DEPLOY_HOOK_LIVE`, `CLOUDFLARE_DEPLOY_HOOK_PREVIEW`, `STORYBLOK_PREVIEW_URL`) and run `npm run storyblok:setup` again. It adds a webhook per hook on the story events **published, unpublished, deleted, moved**, and sets the visual editor's preview page. The `home` story's *Real path* (`/`) is set during the import.

Storyblok has no "story saved" event, so a brand-new page reaches the preview site on its first publish (or a manual rebuild of the preview project).

### 4. Forms

- **Contact:** sign up at web3forms.com with the coach's email and put the access key in `NEXT_PUBLIC_WEB3FORMS_KEY`. Submissions go to that inbox, then redirect to `/thank-you/`. If the key is missing, the contact block hides itself rather than showing a broken form.
- **Newsletter:** paste the signup form's action URL from MailerLite (Forms > Embedded forms > HTML code) into the *Newsletter signup* block. The provider is detected from the URL. MailerLite forms are sent in the background and confirmed inline, with the message set in the block's *Success message* field. Kit and Mailchimp URLs post normally and follow the provider's redirect. After pulling this change, run `npm run schema:push` to add the *Success message* field.

## Content from WordPress

- **Blog posts** come from the WordPress export through `scripts/import-wordpress.ts`: all published posts, with headings, formatting, images and captions, as Storyblok rich text. Links between posts are rewritten to their new `/blog/` paths.
- **Pages** are curated by hand in `fixtures/pages.json` from the real copy on both the 2021 and 2026 WordPress pages. Template filler from Starter Templates (placeholder team, made-up stats, sample testimonials, the "Portfolio" highlights) was left out on purpose.
- **Redirects:** `public/_redirects` maps every old post and page URL to its new home, and Cloudflare Pages applies it automatically.
- **Images** in `fixtures/` still point at the old site's `wp-content/uploads`; `npm run storyblok:setup` copies them into Storyblok's asset library and the content in Storyblok uses the copies. Check its summary reports no failed images before WordPress is switched off.
- The export itself stays in `data/`, which git ignores: it contains private data.

## Blocks worth knowing

- **Coaches (side by side):** coach profiles in two columns on larger screens, stacked on phones. Keep each bio to three short paragraphs.
- **Values (flip cards):** six cards with an icon and title; tapping flips one to reveal its meaning. They work with the keyboard and screen readers, and fade instead of flipping when reduced motion is on. Icons are picked per card from a fixed set in `ValueIcon.tsx`.
- **Flip cards** are also used on Coaching ("How we coach"). Give a set an anchor (e.g. `values`) to link straight to it.
- **Testimonials** come as a grid of cards or a moving strip. The strip glides left to right at about 10 seconds per card, whatever the number of stories, pauses on hover, focus or the Pause button (WCAG 2.2.2), and stays still with reduced motion.
- **Call to action + newsletter:** both side by side in one band, stacked on phones.
- **Highlight statement:** one standout sentence with an optional big badge, used for the 40+ focus on About.
- **Hide page title:** on pages without a hero (the Blog), the title can be hidden visually but kept for screen readers and search engines.
- **WhatsApp:** the main call to action everywhere is "Connect on WhatsApp", a `wa.me` link with a friendly pre-filled message. The number and message live in one place, `src/lib/whatsapp.ts`; every link in Storyblok that points at `https://wa.me/` (menu button, hero and call-to-action blocks) picks them up on the next build.

## Themes and fonts

- Light theme by default and a navy dark theme, switched with the button in the header. The visitor's device or browser setting decides, and the site follows it live if it changes (e.g. a phone switching to dark at sunset). The toggle overrides it for the rest of that visit; the next visit follows the device again. The tokens live in `globals.css` (`:root` and `:root[data-theme='dark']`), and every pairing in both themes is contrast-checked in CI.
- One typeface, Archivo, loaded from Google Fonts in `layout.tsx` and set in the `--font-display` and `--font-body` tokens.

## Logo and icons

- The header mark is `src/components/site/LogoMark.tsx` (inline SVG, navy figure turning white in the dark theme). The name and tagline beside it are live text from Site settings, so the coach can edit them in Storyblok.
- `src/app/icon.svg` and `src/app/apple-icon.png` are the browser tab and phone home-screen icons. `public/share-image.png` is the preview card when a page is shared; blog posts use their cover photo instead.
- `brand/` has the full logo (light and dark, SVG and PNG), the mark alone and an Instagram profile picture, for use outside the site.

## Training videos

Videos are their own entries in a **Videos** folder in Storyblok, like blog posts. The **Training videos** page lists them all, newest first, and the Coaching page shows the latest three with a "See all training videos" button. Both use the *Training videos* block, so they can be added to any page.

To add a video in Storyblok:

1. Open the **Videos** folder and create a new **Training video** entry (first time only: run `npm run schema:push` so the content type exists, then create the folder and set its default content type to Training video).
2. Give it a short title and a one-line summary.
3. Either upload an MP4 in **Video file**, or paste an Instagram reel link in **Instagram link**. Use one or the other; if both are set, the upload wins.
4. Add a **Poster** (cover image) with a short alt text. For an Instagram reel, a screenshot of a good moment works well.
5. If the video has speech, upload a **Captions** file (.vtt). Free tools such as YouTube Studio's auto-captions or CapCut can produce one; check the wording before uploading.
6. Publish. The site rebuilds and the video appears at the top of the list.

How they behave:

- **Uploaded videos** use the browser's own player. Nothing downloads until play is pressed and nothing autoplays. Keep clips short and compressed (under a minute is ideal, exported at 1080p or lower) because they count towards Storyblok's storage and traffic.
- **Instagram reels** show the cover with a play button. Instagram's player, and its cookies, only load after the visitor presses play, so the page stays fast and needs no cookie banner for it. A "Watch on Instagram" link is always there too.
- A video entry with neither shows **Coming soon**. The three in `fixtures/videos.json` are placeholders like this; replace them with real clips.

## Blog images

Every image in an article is shown at the same width in a 3:2 frame, cropped from the centre, with a border and shadow. If a crop cuts off something important, re-crop that image in Storyblok's image editor.

## Build check against Storyblok

`npm run test:build:cdn` builds the site the way Cloudflare does: with 3 workers, reading content over HTTP from a local stand-in for Storyblok's content API. Run it after changing how content is fetched. The fixture builds read files directly, so they can't catch problems in that path.

## Search (SEO)

- **Business details** for search engines live in `src/lib/business.ts`: name, phone (the WhatsApp number), email, the gym address (KISS Gyms Milton Keynes, MK5 8HL), area served, coaches and services. Keep them identical to Google Business Profile and Instagram.
- **Structured data** (`src/lib/structured-data.ts`): every page carries a `LocalBusiness` description of the business, and blog posts a `BlogPosting`. Check with Google's Rich Results Test after launch.
- **Local page:** `/personal-trainer-milton-keynes/` targets "personal trainer Milton Keynes" and "personal trainer at KISS Gyms", linked from every footer. Page titles and descriptions (Storyblok's SEO fields) name Milton Keynes.
- Canonical URLs, `sitemap.xml` and `robots.txt` are generated; the preview site is kept out of search.
- Rankings depend mostly on things outside the code: a Google Business Profile, reviews, a listing on the gym's own website, and new articles. See the setup guide.

## Accessibility (WCAG 2.2 AA)

The target is WCAG 2.2 AA. Automated checks run in CI on every change:

- `tests/e2e/accessibility.spec.ts` runs axe-core with the WCAG 2.0 to 2.2 A and AA rules on every page, in both themes, on desktop and mobile, with the mobile menu open and with form feedback showing. It also checks reflow at 320px (1.4.10), increased text spacing (1.4.12), and that focus stays visible and is never hidden behind the open menu (2.4.7, 2.4.11).
- `tests/unit/contrast.test.ts` reads the palette from `globals.css` and checks every text and UI pairing (1.4.3, 1.4.11). Change a colour and break a ratio, and CI fails.

Built in: a skip link, one `h1` per page, landmarks, visible labels and instructions on forms, a status region for form results, 24px minimum targets (2.5.8), visible focus on light (navy) and dark (amber) surfaces, and `prefers-reduced-motion` respected everywhere.

Automated tools catch roughly a third to half of real issues, so before launch and after big changes, also check by hand:

- [ ] Every page with a keyboard only: logical tab order, nothing unreachable, no traps.
- [ ] VoiceOver (iOS/macOS) or NVDA (Windows): headings, link names, form errors and the newsletter confirmation read sensibly.
- [ ] Browser zoom at 200% and 400%: nothing cut off or overlapping.
- [ ] Every image in Storyblok has meaningful alt text, or is decorative.
- [ ] Link text in rich text makes sense out of context (no bare "click here").
- [ ] Videos, if added later, have captions.

## Motion

- **First-visit intro** (`src/components/site/IntroOverlay.tsx`): a navy panel where the site name rises in and an amber line draws across, then the panel sweeps up. It lasts about 1.6 seconds, plays once per browser session, and any key or tap skips it. It never shows with reduced motion or without JavaScript, and it's hidden from screen readers, so the page is usable from the first frame.
- **Page transitions** (`globals.css`): cross-document View Transitions. The old page lifts away over navy, the new one wipes up, and the header stays still. They run in Chrome, Edge and Safari 18.2+, other browsers navigate instantly, and they're switched off with reduced motion.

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

## Before launch: placeholder stories

Client stories has four placeholder cards (Nick, Naminder, Suman, and a couple who train together) whose text starts with "PLACEHOLDER". Replace each with the client's own words, with their permission, or delete the card in Storyblok. Don't publish them as they are.
# designed-for-life-coaching
