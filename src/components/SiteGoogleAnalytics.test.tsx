import { render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import SiteGoogleAnalytics from 'components/SiteGoogleAnalytics';

type ScriptProps = { children?: string; src?: string; strategy?: string };

vi.mock('next/script', () => ({
  default: ({ children, src, strategy }: ScriptProps) => (
    <div data-src={src} data-strategy={strategy}>
      {children}
    </div>
  ),
}));

test('loads and configures the same analytics id after the page', () => {
  const { container } = render(<SiteGoogleAnalytics />);
  const [loader, setup] = container.querySelectorAll('div');
  const id = new URL(loader.dataset.src ?? '').searchParams.get('id');
  expect(id).toMatch(/^G-/);
  expect(setup).toHaveTextContent(`gtag('config', '${id}')`);
  expect(loader.dataset.strategy).toBe('afterInteractive');
  expect(setup.dataset.strategy).toBe('afterInteractive');
});
