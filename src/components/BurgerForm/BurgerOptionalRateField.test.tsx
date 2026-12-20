import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';

import { stars } from 'test-utils/ratings';

import BurgerOptionalRateField from './BurgerOptionalRateField';

test('can be rated or marked as not applicable', async () => {
  const onChange = vi.fn();
  const onNAToggle = vi.fn();
  const { container } = render(
    <BurgerOptionalRateField
      label="Cheese"
      na={false}
      onChange={onChange}
      onNAToggle={onNAToggle}
    >
      How was the cheese?
    </BurgerOptionalRateField>
  );
  expect(screen.getByText('How was the cheese?')).toBeInTheDocument();
  await userEvent.click(stars(container)[2]);
  expect(onChange).toHaveBeenCalledWith(3);
  await userEvent.click(screen.getByRole('button', { name: 'Not applicable' }));
  expect(onNAToggle).toHaveBeenCalledOnce();
});

test('the button shows when it is on', () => {
  render(
    <BurgerOptionalRateField label="Cheese" na onNAToggle={() => undefined} />
  );
  expect(
    screen.getByRole('button', { name: 'Mark as applicable', pressed: true })
  ).toBeInTheDocument();
});

test('can be disabled', async () => {
  const onNAToggle = vi.fn();
  render(
    <BurgerOptionalRateField
      label="Cheese"
      disabled
      na={false}
      onNAToggle={onNAToggle}
    />
  );
  await userEvent.click(screen.getByRole('button'));
  expect(onNAToggle).not.toHaveBeenCalled();
});
