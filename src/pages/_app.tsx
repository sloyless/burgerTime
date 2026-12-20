import Head from 'next/head';
import { EB_Garamond, Roboto } from 'next/font/google';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { App, ConfigProvider } from 'antd';
import 'styles/globals.css';
import { AuthProvider } from 'context/AuthContext';
import ErrorBoundary from 'components/ErrorBoundary';
import ProtectedRoute from 'components/ProtectedRoute';
import SiteGoogleAnalytics from 'components/SiteGoogleAnalytics';
import { antdTheme } from 'theme/antd';

const garamond = EB_Garamond({
  display: 'swap',
  style: ['normal', 'italic'],
  subsets: ['latin'],
});

const roboto = Roboto({
  display: 'swap',
  preload: false,
  style: ['normal', 'italic'],
  subsets: ['latin'],
});

const protectedRoutes = new Set(['/add']);

function BurgerApp({ Component, pageProps }: AppProps) {
  const router = useRouter();

  return (
    <ConfigProvider theme={antdTheme}>
      <App>
        {/* On :root so `body` and Ant Design popups get the fonts too. */}
        <style jsx global>{`
          :root {
            --font-eb-garamond: ${garamond.style.fontFamily};
            --font-roboto: ${roboto.style.fontFamily};
          }
        `}</style>
        <AuthProvider>
          <Head>
            <meta charSet="utf-8" />
            <meta
              name="viewport"
              content="width=device-width, initial-scale=1"
            />
            <link rel="icon" href="/favicon.ico" />
            <link rel="apple-touch-icon" href="/logo.png" />
            <meta name="theme-color" content="#1c1917" />
          </Head>
          <ErrorBoundary>
            {protectedRoutes.has(router.pathname) ? (
              <ProtectedRoute requireAdmin>
                <Component {...pageProps} />
              </ProtectedRoute>
            ) : (
              <Component {...pageProps} />
            )}
          </ErrorBoundary>
          <SiteGoogleAnalytics />
        </AuthProvider>
      </App>
    </ConfigProvider>
  );
}

export default BurgerApp;
