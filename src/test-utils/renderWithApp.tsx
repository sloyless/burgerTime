import { render } from '@testing-library/react';
import { App } from 'antd';
import type { ReactElement } from 'react';

/** Renders inside antd's `App`, which components need to show messages. */
export function renderWithApp(ui: ReactElement) {
  return render(ui, { wrapper: ({ children }) => <App>{children}</App> });
}
