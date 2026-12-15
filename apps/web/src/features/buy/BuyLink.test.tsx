import { fireEvent, render, screen, within } from '@testing-library/react';
import * as stats from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName, dishByName } from '../../test/catalog';
import { BuyLink, CoupangNotice, KitBox, MissingBuyLinks } from './BuyLink';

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

const kimchi = { ...dishByName('김치찌개'), kitUrl: 'https://link.coupang.com/a/kit' };

test('missing ingredients box offers the meal kit first, then the ingredients separately, with one notice', () => {
  const bump = vi.spyOn(stats, 'bumpKitClick').mockImplementation(() => undefined);
  render(<MissingBuyLinks place="cup" title="이 메뉴에 없는 재료 사기" ingredients={[pa]} kit={kimchi} />);
  const box = screen.getByRole('group', { name: '이 메뉴에 없는 재료 사기' });
  expect(box).toHaveTextContent('밀키트로 한 번에');
  expect(box).toHaveTextContent('재료 따로 사기');
  const kit = within(box).getByRole('link', { name: '김치찌개 밀키트 쿠팡에서 보기' });
  expect(kit).toHaveAttribute('href', 'https://link.coupang.com/a/kit');
  expect(kit).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  expect(within(box).getAllByText(COUPANG_NOTICE)).toHaveLength(1);
  fireEvent.click(kit);
  expect(bump).toHaveBeenCalledWith(kimchi.id, 'cup');
  bump.mockRestore();
});

test('a dish with a kit but no linked missing ingredient still shows the kit', () => {
  render(<MissingBuyLinks place="today" ingredients={[]} kit={kimchi} />);
  const box = screen.getByRole('group', { name: '없는 재료 사기' });
  expect(within(box).getByRole('link', { name: '김치찌개 밀키트 쿠팡에서 보기' })).toBeInTheDocument();
  expect(box).not.toHaveTextContent('재료 따로 사기');
});

test('no kit link means the box looks as before', () => {
  render(<MissingBuyLinks place="cook" ingredients={[pa]} kit={dishByName('김치찌개')} />);
  expect(screen.queryByText('밀키트로 한 번에')).toBeNull();
  expect(screen.queryByText('재료 따로 사기')).toBeNull();
});

test('kit box on the dish page can leave the notice to the ingredient list', () => {
  const { rerender } = render(<KitBox dish={kimchi} place="dish" notice={false} />);
  expect(screen.getByRole('group', { name: '밀키트로 사기' })).not.toHaveTextContent(COUPANG_NOTICE);
  rerender(<KitBox dish={kimchi} place="dish" />);
  expect(screen.getByRole('group', { name: '밀키트로 사기' })).toHaveTextContent(COUPANG_NOTICE);
});
