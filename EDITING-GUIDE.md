# Editing the Designed For Life website

A guide for Louis and Delphine. Everything here is done in Storyblok, in a web browser. You never need to touch the code to write articles, change text or swap photos.

**Log in at [app.storyblok.com](https://app.storyblok.com)** and open the **Designed For Life** space.

## How it works

You write and edit in Storyblok. When you press **Publish**, the live website rebuilds itself and your change appears at **www.designedforlifecoaching.com** about **two minutes later**.

- **Save** keeps a draft. Only you can see it, in the preview beside the fields.
- **Publish** puts it on the live website.
- **Unpublish** takes something off the website without deleting it.

If a change isn't live after five minutes, press **Publish** again. Each press starts a fresh rebuild.

## Write a new article

1. Go to **Content**, open the **blog** folder, and press **+ Create new**, then **Story**.
2. Type the article's title as the **Name** and choose **Blog post** as the content type. Storyblok suggests a **slug**, the end of the web address (for example `/blog/strength-after-40/`). Keep it short, lowercase, with hyphens.
3. Fill in the fields:

| Field | What to put | Limit |
| --- | --- | --- |
| **Title** | The headline readers see. | |
| **Excerpt** | One or two sentences shown on the Blog page under the title. | 200 characters |
| **Cover image** | A landscape photo. Fill in its **Alt text**: a short description for people who can't see the image, such as "Louis coaching a client through a deadlift". | |
| **Published on** | The date. Newest articles show first. | |
| **Body** | The article itself (see the tips below). | |
| **SEO description** | One or two sentences Google shows under the title in search results. Mention Milton Keynes where it fits. | 160 characters |

4. Press **Save** and check it in the preview on the right.
5. Press **Publish**. It's live in about two minutes.

### Tips for the body

- Use **Heading 2** for sections and **Heading 3** for sub-sections, not bold text. Screen readers and Google use headings to understand the article.
- Add links with the link button. Write link text that says where it goes ("read our article on back pain"), not "click here".
- Every image needs **Alt text**.
- Images in articles all show in the same 3:2 frame, cropped from the centre, so keep the subject in the middle of the photo.
- Keep photos under about 2 MB. Storyblok resizes them for each screen.

## Edit an existing article

Open it under **Content > blog**, change what you need, and press **Publish**.

**Don't change the slug of an article that's already live.** Its web address would change, so links from Google, Instagram or WhatsApp would stop working. Change the title instead; that's safe.

To remove an article, press **Unpublish**. Only delete it if you're sure you won't want it back.

## Edit a page

Home, About, Coaching, Client stories, Training videos, Contact and Personal trainer in Milton Keynes are all under **Content**.

1. Open the page. The website appears on the right.
2. **Click any section in the preview** to jump to its fields on the left.
3. Change the text or photo, then press **Publish**.

Each page is built from sections (blocks), such as a hero at the top, text with an image, flip cards, testimonials and a call to action. You can reorder sections by dragging them, and add new ones with the **+** button between them.

Each page also has **SEO title** (up to 60 characters) and **SEO description** (up to 160 characters) fields. That's what Google shows in search results, so keep "Milton Keynes" in them.

## Add a client testimonial

1. Open **Content > Client stories**.
2. Click the testimonials section, then **+** to add a **Testimonial**.
3. Fill in the **Quote**, the client's **Name** (leave it empty if they'd rather not be named), a short **Detail** line such as "Lower back pain, back in the gym", and optionally a **Photo**.
4. Press **Publish**.

Always ask the client's permission before publishing their words or photo.

## Add a training video

1. Open **Content > videos** and create a **Training video**.
2. Give it a short **Title** and a one-line **Summary**.
3. Either upload an **MP4** under **Video file**, or paste an **Instagram reel link**. Use one or the other.
4. Add a **Poster** (a cover image) with alt text.
5. If anyone speaks in the video, upload a **Captions** file (`.vtt`) so deaf and hard-of-hearing visitors can follow it. CapCut and YouTube can make one automatically; check the wording before uploading.
6. Press **Publish**. The newest video shows first.

Keep uploaded clips short, ideally under a minute. Instagram links cost nothing to host.

## Change the menu, footer or tagline

Open **Content > Site settings**:

- **Navigation:** the links in the top menu.
- **Tagline:** the line under the name ("Health and Exercise Coaching for 40+").
- **Footer text** and **Footer links:** the bottom of every page.

Don't delete the **Site settings** story or the **home** story. The website needs both to build.

## Things that need a developer

These live in the code rather than Storyblok. Ask whoever looks after it.

- **The WhatsApp number or the pre-filled message:** in `src/lib/whatsapp.ts`.
- **The business details Google reads** (address, phone, area served): in `src/lib/business.ts`.
- **Colours, fonts, layout and new kinds of section.**

The WhatsApp auto-reply (greeting and away messages) is set in the **WhatsApp Business** app, under **Settings > Business tools**.

## Important dates and accounts

- **Storyblok plan:** stay on the **Starter (free)** plan. It includes one editor.
- **Logins:** Storyblok, GitHub, Cloudflare, Web3Forms and MailerLite are all in the coach's name. Keep the passwords in a password manager.
- **Contact form messages** arrive at email@louisdutch.com (via Web3Forms). Check spam if one is missing.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| Published, but the website hasn't changed after 5 minutes | Press **Publish** again. If it still doesn't change, check **Deployments** in Cloudflare for a red build and send the error to your developer. |
| The preview on the right is blank | Refresh the page. If it stays blank, the preview site may be rebuilding; wait two minutes. |
| A new page shows "not found" | Make sure it's **published**, and check the slug for typos. |
| Storyblok won't save: "must not exceed … characters" | A field has a length limit (titles 60, descriptions 160). Shorten the text. |
| A photo looks badly cropped in an article | Re-crop it in Storyblok's image editor so the subject is in the middle. |
