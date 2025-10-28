/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  experimental: {
    serverComponentsExternalPackages: ['openai'],
  },
  webpack: (config, { isDev }) => {
    if (!isDev) {
      config.cache = false;
    }
    return config;
  },
}

module.exports = nextConfig