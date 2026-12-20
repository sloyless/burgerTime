import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form } from 'antd';
import { beforeEach, expect, test, vi } from 'vitest';

import { makeBurger } from 'test-utils/burger';
import { formItem, stars } from 'test-utils/ratings';

import BurgerFormContainer from './BurgerFormContainer';
import type { BurgerFormValues } from './types';
import {
  burgerDocumentToFormValues,
  emptyBurgerFormValues,
} from './useBurgerForm';
import { useBurgerFormComplete } from './validate';

const onFinish = vi.fn();
const onValuesChange = vi.fn();

function TestForm({ initialValues }: { initialValues: BurgerFormValues }) {
  const [form] = Form.useForm<BurgerFormValues>();
  const isComplete = useBurgerFormComplete(form);
  return (
    <BurgerFormContainer
      form={form}
      initialValues={initialValues}
      isUploading={false}
      onFinish={onFinish}
      onImageFile={async () => undefined}
      onValuesChange={onValuesChange}
    >
      <p>{isComplete ? 'complete' : 'incomplete'}</p>
      <button type="submit">Save</button>
    </BurgerFormContainer>
  );
}

const score = () => screen.getByText('Score').parentElement;
const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Save' }));

beforeEach(() => {
  // antd scrolls to the first mistake; jsdom can't scroll.
  Element.prototype.scrollIntoView = () => undefined;
});

test('the score and completeness follow the ratings', async () => {
  const values = burgerDocumentToFormValues(makeBurger({ meat: 0 }));
  render(<TestForm initialValues={values} />);
  expect(score()).toHaveTextContent('75');
  expect(screen.getByText('incomplete')).toBeInTheDocument();

  await userEvent.click(stars(formItem('Meat'))[4]);
  expect(score()).toHaveTextContent('83');
  expect(screen.getByText('complete')).toBeInTheDocument();
  expect(onValuesChange).toHaveBeenCalled();
});

test('submits everything, including the hidden photo addresses', async () => {
  const burger = makeBurger();
  render(<TestForm initialValues={burgerDocumentToFormValues(burger)} />);
  await userEvent.type(screen.getByLabelText('Venue'), ' II');
  await save();
  await waitFor(() => expect(onFinish).toHaveBeenCalledOnce());
  expect(onFinish).toHaveBeenCalledWith({
    ...burgerDocumentToFormValues(burger),
    venue: 'Corner Bistro II',
  });
});

test('submits a changed date in the saved format', async () => {
  const values = burgerDocumentToFormValues(makeBurger());
  render(<TestForm initialValues={values} />);
  const date = screen.getByLabelText('Review date');
  await userEvent.clear(date);
  await userEvent.type(date, 'Mar 8, 2026{Enter}');
  await save();
  await waitFor(() =>
    expect(onFinish).toHaveBeenCalledWith({
      ...values,
      reviewDate: '2026-03-08',
    })
  );
});

test('an empty form explains what is missing instead of saving', async () => {
  render(<TestForm initialValues={emptyBurgerFormValues()} />);
  await save();
  expect(await screen.findByText('Enter a venue name.')).toBeInTheDocument();
  expect(screen.getByText('Enter a location.')).toBeInTheDocument();
  expect(screen.getByText('Enter the burger name.')).toBeInTheDocument();
  expect(screen.getByText('Please rate meat.')).toBeInTheDocument();
  expect(screen.getByText('Please rate cheese.')).toBeInTheDocument();
  expect(onFinish).not.toHaveBeenCalled();
});
