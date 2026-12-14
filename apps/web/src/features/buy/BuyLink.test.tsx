import { render, screen } from '@testing-library/react';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { BuyLink, CoupangNotice } from './BuyLink';

test('opens the partners link in a new tab as a sponsored link', () => {
  render(<BuyLink url="https://link.coupang.com/a/x" ingredientName="대파" />);
  const a = screen.getByRole('link', { name: '대파 쿠팡에서 보기' });
  expect(a).toHaveAttribute('href', 'https://link.coupang.com/a/x');
  expect(a).toHaveAttribute('target', '_blank');
  expect(a).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  expect(a).toHaveTextContent(/^쿠팡에서 보기$/);
});

test('marks the link as leaving the site with a decorative icon', () => {
  render(<BuyLink url="https://link.coupang.com/a/x" ingredientName="대파" />);
  const icon = screen.getByRole('link', { name: '대파 쿠팡에서 보기' }).querySelector('svg');
  expect(icon).not.toBeNull();
  expect(icon).toHaveAttribute('aria-hidden', 'true');
});

test('compact link shows a short label', () => {
  render(<BuyLink url="https://link.coupang.com/a/x" ingredientName="대파" compact />);
  expect(screen.getByRole('link', { name: '대파 쿠팡에서 보기' })).toHaveTextContent(/^쿠팡$/);
});

test('notice shows the partners disclosure', () => {
  render(<CoupangNotice />);
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(COUPANG_NOTICE).toBe('쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있어요.');
});
