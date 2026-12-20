import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form, type FormInstance } from 'antd';
import { expect, test, vi } from 'vitest';

import { starCount, stars } from 'test-utils/ratings';

import OptionalRatingFormItem from './OptionalRatingFormItem';
import type { BurgerFormValues } from './types';

type Props = {
  form: FormInstance<BurgerFormValues>;
  onChange?: () => void;
};

const newForm = () =>
  renderHook(() => Form.useForm<BurgerFormValues>()).result.current[0];

function CheeseForm({ form, onChange }: Props) {
  return (
    <Form form={form} initialValues={{ cheese: 3, cheeseNA: false }}>
      <OptionalRatingFormItem
        field={{ description: 'Melty?', key: 'cheese', label: 'Cheese' }}
        form={form}
        naField="cheeseNA"
        onNotifyValuesChange={onChange}
        ratingRule={(label) => ({
          validator: (_, value) =>
            value ? Promise.resolve() : Promise.reject(`Rate ${label}`),
        })}
      />
    </Form>
  );
}

const naButton = (name: string) => screen.getByRole('button', { name });

test('N/A clears the stars, and rating again clears N/A', async () => {
  const onChange = vi.fn();
  const form = newForm();
  const { container } = render(<CheeseForm form={form} onChange={onChange} />);
  expect(starCount(container)).toBe(3);

  await userEvent.click(naButton('Not applicable'));
  expect(form.getFieldsValue(true)).toMatchObject({
    cheese: 0,
    cheeseNA: true,
  });
  expect(starCount(container)).toBe(0);
  expect(onChange).toHaveBeenCalledTimes(1);

  await userEvent.click(stars(container)[4]);
  expect(form.getFieldsValue(true)).toMatchObject({
    cheese: 5,
    cheeseNA: false,
  });
  expect(naButton('Not applicable')).toBeInTheDocument();
  expect(onChange).toHaveBeenCalledTimes(2);
});

test('a rating is needed unless it is N/A', async () => {
  const form = newForm();
  render(<CheeseForm form={form} />);
  act(() => form.setFieldsValue({ cheese: 0 }));
  await expect(form.validateFields()).rejects.toMatchObject({
    errorFields: [{ name: ['cheese'] }],
  });
  expect(await screen.findByText('Rate Cheese')).toBeInTheDocument();

  await userEvent.click(naButton('Not applicable'));
  await waitFor(() => expect(screen.queryByText('Rate Cheese')).toBeNull());
  await expect(form.validateFields()).resolves.toMatchObject({
    cheeseNA: true,
  });
});
