/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['logo.clearbit.com', 's3.tradingview.com'],
  },
  experimental: {
    serverComponentsExternalPackages: ['yahoo-finance2'],
  },
};

module.exports = nextConfig;
