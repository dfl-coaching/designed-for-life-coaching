/**
 * Builds the site the way Cloudflare does, reading content over HTTP from a stand-in for
 * Storyblok's content API (serving fixtures/), instead of from the fixture files directly.
 * Catches problems that only appear with the real content source, such as fetch options
 * a static export refuses.
 *
 *   npm run test:build:cdn
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const stories = ['pages', 'posts', 'videos'].flatMap((name) => JSON.parse(readFileSync(new URL(`../../fixtures/${name}.json`, import.meta.url), 'utf8')));
const trim = (slug) => slug.replace(/^\/+|\/+$/g, '');
const seen = { requests: 0, withCv: 0, noToken: 0 };

const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  seen.requests++;
  if (url.searchParams.has('cv')) seen.withCv++;
  if (url.searchParams.get('token') !== 'build-test-token') {
    seen.noToken++;
    response.writeHead(401).end('{}');
    return;
  }
  const send = (body, headers = {}) => {
    response.writeHead(200, { 'content-type': 'application/json', ...headers });
    response.end(JSON.stringify(body));
  };
  const path = url.pathname.replace(/^\/v2\/cdn/, '');
  if (path === '/spaces/me') return send({ space: { version: 1765980000 } });
  if (path === '/stories') {
    const page = Number(url.searchParams.get('page') ?? 1);
    const perPage = Number(url.searchParams.get('per_page') ?? 25);
    return send({ stories: stories.slice((page - 1) * perPage, page * perPage) }, { total: String(stories.length) });
  }
  const slug = trim(decodeURIComponent(path.replace(/^\/stories\//, '')));
  const story = stories.find((candidate) => trim(candidate.full_slug) === slug);
  if (story) return send({ story });
  response.writeHead(404).end('{}');
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const env = { ...process.env, STORYBLOK_PUBLIC_TOKEN: 'build-test-token', STORYBLOK_API_BASE: `http://127.0.0.1:${port}/v2/cdn`, NEXT_BUILD_CPUS: '3' };
  delete env.CONTENT_SOURCE;
  delete env.STORYBLOK_PREVIEW_TOKEN;
  const build = spawn('npx', ['next', 'build'], { env, stdio: 'inherit', shell: process.platform === 'win32' });
  build.on('exit', (code) => {
    server.close();
    console.log(`\nContent API stand-in: ${seen.requests} requests, ${seen.withCv} pinned to the current content version, ${seen.noToken} refused.`);
    if (code === 0 && seen.withCv === 0) {
      console.error('Build passed but never asked for the current content version (cv).');
      process.exit(1);
    }
    process.exit(code ?? 1);
  });
});
