/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Cache optimized images for 7 days locally (default is 60s in dev, causing
    // repeated re-encoding on every page load which makes the hero feel slow).
    minimumCacheTTL: 60 * 60 * 24 * 7,
  },
};

module.exports = nextConfig;
