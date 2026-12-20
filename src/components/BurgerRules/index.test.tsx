import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import BurgerRules from 'components/BurgerRules';
import { calculateScore, calculateScoreColor } from 'functions';

test('the tier colors match the score badges', () => {
  render(<BurgerRules />);
  for (const [range, lowest] of [
    ['95–100', 95],
    ['80–95', 80],
    ['50–80', 50],
    ['20–50', 20],
    ['< 20', 0],
  ] as const) {
    expect(screen.getByText(range)).toHaveClass(calculateScoreColor(lowest));
  }
});

test('the weights match how scores are calculated', () => {
  render(<BurgerRules />);
  const worst = { appearance: 1, bun: 1, cheese: 1, meat: 1, sauce: 1, veg: 1 };
  for (const [label, category] of [
    ['Appearance', 'appearance'],
    ['Bun', 'bun'],
    ['Meat', 'meat'],
    ['Cheese', 'cheese'],
    ['Vegetables', 'veg'],
    ['Sauces', 'sauce'],
  ] as const) {
    const weight = calculateScore({ ...worst, [category]: 5 });
    expect(screen.getByText(label).nextSibling).toHaveTextContent(
      new RegExp(`^${weight}%`)
    );
  }
});
