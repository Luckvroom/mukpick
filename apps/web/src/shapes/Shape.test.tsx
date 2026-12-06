import { render, screen } from '@testing-library/react';
import { Shape } from './Shape';

test('shape has accessible name when labelled', () => {
  render(<Shape kind="circle" color="#EBCB9B" label="양파" />);
  expect(screen.getByRole('img', { name: '양파' })).toBeInTheDocument();
});

test('unlabelled shape is hidden from screen readers', () => {
  const { container } = render(<Shape kind="leaf" color="#3A7D44" />);
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
});

test('every kind renders something', () => {
  const kinds = ['circle', 'oval', 'ovalw', 'rect', 'square', 'roundsq', 'triangle', 'bar', 'leaf', 'drop', 'crescent', 'semicircle',
    'mushroom', 'cloud', 'heart', 'chili', 'sprout', 'wave', 'can', 'carton', 'cup', 'jar', 'bread', 'box'] as const;
  for (const k of kinds) {
    const { container, unmount } = render(<Shape kind={k} color="#ffffff" />);
    expect(container.querySelector('svg')!.children.length).toBeGreaterThan(0);
    unmount();
  }
});
