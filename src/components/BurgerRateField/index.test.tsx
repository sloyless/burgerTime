import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';

import BurgerRateField from 'components/BurgerRateField';
import { starCount, stars } from 'test-utils/ratings';

test('shows the rating and reports a new one', async () => {
  const onChange = vi.fn();
  const { container } = render(
    <BurgerRateField label="Meat" value={2} onChange={onChange}>
      How was it?
    </BurgerRateField>
  );
  expect(screen.getByRole('radiogroup', { name: 'Meat' })).toBeInTheDocument();
  expect(starCount(container)).toBe(2);
  expect(screen.getByText('How was it?')).toBeInTheDocument();
  await userEvent.click(stars(container)[3]);
  expect(onChange).toHaveBeenCalledWith(4);
});

test('cannot be changed when disabled', async () => {
  const onChange = vi.fn();
  const { container } = render(
    <BurgerRateField label="Meat" disabled value={2} onChange={onChange} />
  );
  await userEvent.click(stars(container)[3]);
  expect(onChange).not.toHaveBeenCalled();
});

test('prices use dollar signs', () => {
  const { container } = render(<BurgerRateField label="Meat" isValue />);
  expect(stars(container)[0]).toHaveTextContent('$');
  expect(starCount(container)).toBe(0);
});
