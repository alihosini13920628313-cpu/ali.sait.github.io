/**
 * Static export for GitHub Pages.
 * The repo is a USER page (alihosini13920628313-cpu.github.io) → served from the domain root,
 * so no basePath/assetPrefix is required.
 */
/** @type {import('next').NextConfig} */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  // Explicit aliases so module resolution never depends on tsconfig discovery order
  webpack(config) {
    config.resolve.alias['@'] = path.join(dir, 'src');
    config.resolve.alias['@data'] = path.join(dir, 'data');
    return config;
  },
  output: 'export',              // → produces ./out with pure HTML/CSS/JS
  trailingSlash: true,           // → /projects/ resolves to /projects/index.html on Pages
  images: { unoptimized: true }, // → no server-side image optimizer on Pages
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
};
export default nextConfig;
