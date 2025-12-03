/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone',
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: process.env.NODE_ENV === 'production'
          ? 'https://scholarsphere-webapp.azurewebsites.net/:path*'
          : 'http://localhost:3000/api/:path*',
      },
    ];
  },
  images: {
    domains: ['scholarspictures.blob.core.windows.net','https://scholarssphere.azurewebsites.net'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'scholarspictures.blob.core.windows.net',
        port: '',
        pathname: '/**', // Allow all paths under the domain
      },
    ],
    minimumCacheTTL: 60,
    formats: ['image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    unoptimized: false // Changed to false for better optimization
  }
};

export default nextConfig;