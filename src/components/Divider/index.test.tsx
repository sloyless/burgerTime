import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import Divider from 'components/Divider';

test('has less space around it when compact', () => {
  const { rerender } = render(<Divider />);
  expect(screen.getByRole('separator')).toHaveClass('my-8');
  rerender(<Divider compact />);
  expect(screen.getByRole('separator')).toHaveClass('my-4');
});
