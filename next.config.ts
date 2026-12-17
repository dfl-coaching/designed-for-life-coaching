import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Plain HTML/CSS/JS in ./out, served free by Cloudflare Pages.
  output: 'export',
  // Matches the folder/index.html layout of a static export, so links never redirect.
  trailingSlash: true,
  // Storyblok's image service does the resizing; see src/lib/storyblok/image.ts.
  images: { unoptimized: true },
  reactStrictMode: true,
  // tests/build/cdn-build.mjs builds with several workers, like Cloudflare, because some
  // static-export errors only show up when pages render in parallel.
  ...(process.env.NEXT_BUILD_CPUS && { experimental: { cpus: Number(process.env.NEXT_BUILD_CPUS) } }),
};

export default nextConfig;
