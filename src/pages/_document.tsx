import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs';
import Document, {
  Head,
  Html,
  Main,
  NextScript,
  type DocumentContext,
} from 'next/document';

/** Inlines the Ant Design styles used by the page so it renders styled before JS loads. */
export default class BurgerDocument extends Document {
  static async getInitialProps(ctx: DocumentContext) {
    const cache = createCache();
    const originalRenderPage = ctx.renderPage;

    ctx.renderPage = () =>
      originalRenderPage({
        enhanceApp: (App) =>
          function StyledApp(props) {
            return (
              <StyleProvider cache={cache}>
                <App {...props} />
              </StyleProvider>
            );
          },
      });

    const initialProps = await Document.getInitialProps(ctx);

    return {
      ...initialProps,
      styles: (
        <>
          {initialProps.styles}
          <style
            data-antd-ssr=""
            dangerouslySetInnerHTML={{ __html: extractStyle(cache, true) }}
          />
        </>
      ),
    };
  }

  render() {
    return (
      <Html lang="en">
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
