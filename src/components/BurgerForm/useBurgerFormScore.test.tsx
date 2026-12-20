import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { Form, type FormInstance } from 'antd';
import { expect, test } from 'vitest';

import type { BurgerFormValues } from './types';
import { useBurgerFormScore } from './useBurgerFormScore';

const Field = () => null;

function Score({ form }: { form: FormInstance<BurgerFormValues> }) {
  const score = useBurgerFormScore(form);
  return (
    <Form form={form}>
      {['meat', 'cheese', 'cheeseNA'].map((name) => (
        <Form.Item key={name} name={name}>
          <Field />
        </Form.Item>
      ))}
      <output>{score}</output>
    </Form>
  );
}

test('recalculates as the form changes', async () => {
  const [form] = renderHook(() => Form.useForm<BurgerFormValues>()).result
    .current;
  render(<Score form={form} />);
  const score = screen.getByRole('status');
  expect(score).toHaveTextContent(/^0$/);
  form.setFieldsValue({ cheese: 1, meat: 5 });
  await waitFor(() => expect(score).toHaveTextContent(/^55$/));
  form.setFieldsValue({ cheeseNA: true });
  await waitFor(() => expect(score).toHaveTextContent(/^100$/));
});
