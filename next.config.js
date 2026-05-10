/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  experimental: {
    // Tree-shake heavy icon + chart libraries on the server bundle
    optimizePackageImports: ['lucide-react', 'recharts', 'framer-motion'],
  },

  // Exclude Three.js packages from the webpack bundle analysis pass.
  // AuthCanvas is now pure CSS so these should no longer be imported,
  // but this guard prevents any accidental re-import from slowing HMR.
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        // If three is accidentally re-imported, alias it to an empty stub
        // rather than letting webpack parse 3 MB of WebGL code.
        // Remove these lines only if you intentionally re-add Three.js.
        'three/examples/jsm': false,
      }
    }
    return config
  },
}

module.exports = nextConfig
