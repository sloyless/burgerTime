import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';

import { formControlClass } from './formStyles';
import TextField from './TextField';

function Field() {
  const [value, setValue] = useState('');
  return (
    <TextField
      id="venue"
      value={value}
      onChange={(event) => setValue(event.target.value)}
    >
      Where you ate
    </TextField>
  );
}

test('can be typed in and is described by its help text', async () => {
  render(<Field />);
  const input = screen.getByRole('textbox');
  await userEvent.type(input, 'Corner Bistro');
  expect(input).toHaveValue('Corner Bistro');
  expect(input).toHaveAccessibleDescription('Where you ate');
  expect(input).toHaveClass(formControlClass);
});

test('can have its own type and style', () => {
  render(
    <TextField
      id="site"
      type="url"
      inputClassName="plain"
      value=""
      onChange={() => undefined}
      required
      disabled
    />
  );
  const input = screen.getByRole('textbox');
  expect(input).toHaveAttribute('type', 'url');
  expect(input).toHaveAttribute('class', 'plain');
  expect(input).toBeRequired();
  expect(input).toBeDisabled();
  expect(input).not.toHaveAttribute('aria-describedby');
});
