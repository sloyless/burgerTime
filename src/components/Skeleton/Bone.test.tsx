import { render } from '@testing-library/react';
import { expect, test } from 'vitest';

import Bone from './Bone';

test('is hidden from screen readers and takes a size', () => {
  const { container } = render(<Bone className="h-4" />);
  expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  expect(container.firstChild).toHaveClass('h-4', 'animate-pulse');
});
