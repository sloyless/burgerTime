import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';

import Button from 'components/Button';

test('runs its action when clicked', async () => {
  const onClick = vi.fn();
  render(
    <Button status="primary" onClick={onClick}>
      Save
    </Button>
  );
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toHaveAttribute('type', 'button');
  await userEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();
});

test.each([{ disabled: true }, { loading: true }])(
  'ignores clicks with %o',
  async (props) => {
    const onClick = vi.fn();
    render(
      <Button status="primary" onClick={onClick} {...props}>
        Save
      </Button>
    );
    await userEvent.click(screen.getByRole('button'), {
      pointerEventsCheck: 0,
    });
    expect(onClick).not.toHaveBeenCalled();
  }
);

test('is a link when it has a url', () => {
  render(
    <Button status="link" url="/about">
      About
    </Button>
  );
  expect(screen.getByRole('link')).toHaveAttribute('href', '/about');
});

test.each([
  ['primary', 'ant-btn-primary'],
  ['success', 'ant-btn-primary'],
  ['danger', 'ant-btn-dangerous'],
  ['warning', 'ant-btn-default'],
  ['text', 'ant-btn-text'],
  ['link', 'ant-btn-link'],
] as const)('the %s style', (status, className) => {
  render(<Button status={status}>Go</Button>);
  expect(screen.getByRole('button')).toHaveClass(className);
});
