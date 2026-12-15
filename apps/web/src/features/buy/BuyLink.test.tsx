import { fireEvent, render, screen } from '@testing-library/react';
import * as stats from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName } from '../../test/catalog';
import { BuyLink, CoupangNotice } from './BuyLink';

const pa = { ...byName('대파'), buyUrl: 'https://link.coupang.com/a/x' };

test('opens the partners link in a new tab as a sponsored link', () => {
  render(<BuyLink ingredient={pa} place="dish" />);
  const a = screen.getByRole('link', { name: '대파 쿠팡에서 보기' });
  expect(a).toHaveAttribute('href', 'https://link.coupang.com/a/x');
  expect(a).toHaveAttribute('target', '_blank');
  expect(a).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  expect(a).toHaveTextContent(/^쿠팡에서 보기$/);
});

test('marks the link as leaving the site with a decorative icon', () => {
  render(<BuyLink ingredient={pa} place="dish" />);
  const icon = screen.getByRole('link', { name: '대파 쿠팡에서 보기' }).querySelector('svg');
  expect(icon).not.toBeNull();
  expect(icon).toHaveAttribute('aria-hidden', 'true');
});

test('compact link shows a short label', () => {
  render(<BuyLink ingredient={pa} place="dish" compact />);
  expect(screen.getByRole('link', { name: '대파 쿠팡에서 보기' })).toHaveTextContent(/^쿠팡$/);
});

test('nothing is drawn for an ingredient without a link', () => {
  const { container } = render(<BuyLink ingredient={{ ...pa, buyUrl: null }} place="dish" />);
  expect(container).toBeEmptyDOMElement();
});

test('a click is counted with the ingredient and the place', () => {
  const bump = vi.spyOn(stats, 'bumpBuyClick').mockImplementation(() => undefined);
  render(<BuyLink ingredient={pa} place="shopping" />);
  fireEvent.click(screen.getByRole('link', { name: '대파 쿠팡에서 보기' }));
  expect(bump).toHaveBeenCalledWith(pa.id, 'shopping');
  bump.mockRestore();
});

test('notice shows the partners disclosure', () => {
  render(<CoupangNotice />);
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(COUPANG_NOTICE).toBe('쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있어요.');
});
