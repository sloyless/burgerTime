import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form } from 'antd';
import { expect, test } from 'vitest';

import { makeBurger } from 'test-utils/burger';
import { formItem, starCount, stars } from 'test-utils/ratings';

import BurgerFormFields from './BurgerFormFields';
import type { BurgerFormValues } from './types';
import { burgerDocumentToFormValues } from './useBurgerForm';

function Fields({ intro, prefix }: { intro?: boolean; prefix?: string }) {
  const [form] = Form.useForm<BurgerFormValues>();
  return (
    <Form
      form={form}
      initialValues={burgerDocumentToFormValues(
        makeBurger({ cookType: 'Campfire', meat: 5 })
      )}
    >
      <BurgerFormFields
        form={form}
        idPrefix={prefix}
        isUploading={false}
        onImageFile={async () => undefined}
        score={88}
        showRatingIntro={intro}
      />
    </Form>
  );
}

test('shows the review being edited', () => {
  render(<Fields />);
  expect(screen.getByLabelText('Venue')).toHaveValue('Corner Bistro');
  expect(screen.getByLabelText('Review date')).toHaveValue('Jan 2, 2026');
  expect(screen.getByLabelText('Location')).toHaveValue(
    '331 W 4th St, New York, NY 10014'
  );
  expect(screen.getByLabelText('Burger name')).toHaveValue('Bistro Burger');
  expect(screen.getByLabelText('Notes')).toHaveValue('Messy and great.');
  expect(starCount(formItem('Meat'))).toBe(5);
  expect(starCount(formItem('Price level'))).toBe(2);
  expect(screen.getByText('Campfire')).toBeInTheDocument();
  expect(screen.getByText('88')).toBeInTheDocument();
});

test('ratings can be changed', async () => {
  render(<Fields />);
  await userEvent.click(stars(formItem('Bun'))[0]);
  expect(starCount(formItem('Bun'))).toBe(1);
});

test('the intro and id prefix are optional', () => {
  const { unmount } = render(<Fields />);
  expect(screen.queryByText(/5-star scale/)).toBeNull();
  expect(screen.getByLabelText('Venue')).toHaveAttribute('id', 'venue');
  unmount();
  render(<Fields intro prefix="edit-" />);
  expect(screen.getByText(/5-star scale/)).toBeInTheDocument();
  expect(screen.getByLabelText('Venue')).toHaveAttribute('id', 'edit-venue');
});

test('screen readers hear what each set of stars is for', () => {
  render(<Fields />);
  const groups = screen.getAllByRole('radiogroup');
  const names = [
    'Appearance',
    'Bun',
    'Meat',
    'Cheese',
    'Vegetables',
    'Sauces',
    'Price level',
  ];
  expect(groups).toHaveLength(names.length);
  names.forEach((name, i) => expect(groups[i]).toHaveAccessibleName(name));
});
