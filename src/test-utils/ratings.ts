import { screen, within } from '@testing-library/react';

/** The form section with this label, e.g. "Meat". */
export function formItem(label: RegExp | string): HTMLElement {
  const item = screen.getByText(label).closest<HTMLElement>('.ant-form-item');
  if (!item) throw new Error(`No form section labelled ${label}`);
  return item;
}

export const stars = (container: HTMLElement) =>
  within(container).getAllByRole('radio');

export const starCount = (container: HTMLElement) =>
  stars(container).filter((star) => star.ariaChecked === 'true').length;
