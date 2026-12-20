import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { Form, type FormInstance } from 'antd';
import { describe, expect, test } from 'vitest';

import { makeBurger } from 'test-utils/burger';

import type { BurgerFormValues } from './types';
import { burgerDocumentToFormValues } from './useBurgerForm';
import { isBurgerFormComplete, useBurgerFormComplete } from './validate';

const complete = burgerDocumentToFormValues(makeBurger());

describe('isBurgerFormComplete', () => {
  test('notes, cook type, price and photo are optional', () => {
    const values = { cookType: '', image: undefined, notes: '', price: 0 };
    expect(isBurgerFormComplete({ ...complete, ...values })).toBe(true);
  });

  test.each(['venue', 'address', 'burgerName', 'reviewDate'])(
    '%s is required',
    (field) => {
      expect(isBurgerFormComplete({ ...complete, [field]: '  ' })).toBe(false);
    }
  );

  test.each(['appearance', 'bun', 'meat', 'cheese', 'veg', 'sauce'])(
    'a rating for %s is required',
    (field) => {
      expect(isBurgerFormComplete({ ...complete, [field]: 0 })).toBe(false);
    }
  );

  test.each(['cheese', 'veg', 'sauce'])('%s can be N/A instead', (field) => {
    const values = { ...complete, [field]: 0, [`${field}NA`]: true };
    expect(isBurgerFormComplete(values)).toBe(true);
  });
});

const Field = () => null;

function Status({ form }: { form: FormInstance<BurgerFormValues> }) {
  const isComplete = useBurgerFormComplete(form);
  return (
    <Form form={form}>
      {Object.keys(complete).map((name) => (
        <Form.Item key={name} name={name}>
          <Field />
        </Form.Item>
      ))}
      <output>{isComplete ? 'complete' : 'incomplete'}</output>
    </Form>
  );
}

test('useBurgerFormComplete follows the form', async () => {
  const [form] = renderHook(() => Form.useForm<BurgerFormValues>()).result
    .current;
  render(<Status form={form} />);
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('incomplete');
  form.setFieldsValue(complete);
  await waitFor(() => expect(status).toHaveTextContent(/^complete$/));
  form.setFieldsValue({ sauce: 0 });
  await waitFor(() => expect(status).toHaveTextContent('incomplete'));
  form.setFieldsValue({ sauceNA: true });
  await waitFor(() => expect(status).toHaveTextContent(/^complete$/));
});
