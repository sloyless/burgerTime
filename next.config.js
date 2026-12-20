const FIREBASE_AUTH_HOST = 'https://burgertime-48011.firebaseapp.com';

/**
 * App Hosting provides the web app's Firebase config at build time. Values set
 * in the environment (such as `.env.local`) win.
 */
function firebaseWebConfigEnv() {
  const config = JSON.parse(process.env.FIREBASE_WEBAPP_CONFIG || '{}');
  const env = {
    NEXT_PUBLIC_FIREBASE_API_KEY: config.apiKey,
    NEXT_PUBLIC_FIREBASE_APP_ID: config.appId,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: config.messagingSenderId,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: config.projectId,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: config.storageBucket,
  };
  return Object.fromEntries(
    Object.entries(env)
      .map(([name, value]) => [name, process.env[name] ?? value])
      .filter(([, value]) => value)
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['antd'],
  serverExternalPackages: ['firebase-admin'],
  env: firebaseWebConfigEnv(),
  /**
   * Google sign-in runs on burgertime.app (`authDomain`), so its pages under
   * `/__/auth/` are passed through to Firebase, which serves them.
   * https://firebase.google.com/docs/auth/web/redirect-best-practices (option 3)
   */
  async rewrites() {
    return [
      {
        source: '/__/auth/:path*',
        destination: `${FIREBASE_AUTH_HOST}/__/auth/:path*`,
      },
    ];
  },
  experimental: {
    optimizePackageImports: ['antd', '@fortawesome/free-solid-svg-icons'],
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
    ],
  },
};

module.exports = nextConfig;
