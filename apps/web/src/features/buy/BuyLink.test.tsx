import { fireEvent, render, screen, within } from '@testing-library/react';
import * as stats from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName, dishByName } from '../../test/catalog';
import { act } from 'react';
import { BuyLink, CoupangNotice, KitBox, MissingBuyLinks, NextBuyBar } from './BuyLink';
import { markBuySeen } from './useBuySeen';

const pa = { ...byName('대파'), buyUrl: 'https://link.coupang.com/a/x' };

beforeEach(() => localStorage.clear());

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

test('named link puts the ingredient in the label', () => {
  render(<BuyLink ingredient={pa} place="nextbuy" named />);
  expect(screen.getByRole('link', { name: '대파 쿠팡에서 보기' })).toHaveTextContent(/^쿠팡에서 대파 보기$/);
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

const onion = { ...byName('양파'), buyUrl: 'https://link.coupang.com/a/o' };
const tofu = { ...byName('두부'), buyUrl: 'https://link.coupang.com/a/t' };

test('a clicked link stays marked as seen today, and every copy of it updates', () => {
  vi.spyOn(stats, 'bumpBuyClick').mockImplementation(() => undefined);
  render(<><BuyLink ingredient={pa} place="dish" /><BuyLink ingredient={pa} place="plan" compact /></>);
  fireEvent.click(screen.getAllByRole('link', { name: '대파 쿠팡에서 보기' })[0]);
  const seen = screen.getAllByRole('link', { name: '대파 쿠팡에서 보기, 오늘 봤어요' });
  expect(seen).toHaveLength(2);
  expect(seen[0]).toHaveTextContent(/^다시 보기$/);
  expect(seen[1]).toHaveTextContent(/^쿠팡$/);
  expect(JSON.parse(localStorage.getItem('buy.seen') ?? '{}').ids).toEqual([pa.id]);
});

test('yesterday\'s record does not count', () => {
  localStorage.setItem('buy.seen', JSON.stringify({ day: '2000-01-01', ids: [pa.id] }));
  render(<BuyLink ingredient={pa} place="dish" />);
  expect(screen.getByRole('link', { name: '대파 쿠팡에서 보기' })).toBeInTheDocument();
});

test('next bar appears only after the first ingredient was opened, then walks the list', () => {
  const bump = vi.spyOn(stats, 'bumpBuyClick').mockImplementation(() => undefined);
  render(<NextBuyBar place="plan" ingredients={[pa, { ...byName('달걀'), buyUrl: null }, onion, tofu]} />);
  expect(screen.queryByRole('region', { name: '다음에 살 재료' })).toBeNull();

  act(() => markBuySeen(pa.id));
  const bar = screen.getByRole('region', { name: '다음에 살 재료' });
  expect(bar).toHaveTextContent('다음 재료 2/3');
  const next = within(bar).getByRole('link', { name: '다음 재료 양파 쿠팡에서 보기' });
  expect(next).toHaveAttribute('href', onion.buyUrl);
  expect(next).toHaveAttribute('target', '_blank');

  fireEvent.click(next);
  expect(bump).toHaveBeenCalledWith(onion.id, 'plan');
  expect(bar).toHaveTextContent('다음 재료 3/3');
  fireEvent.click(within(bar).getByRole('link', { name: '다음 재료 두부 쿠팡에서 보기' }));
  expect(bar).toHaveTextContent('다 봤어요');
  expect(within(bar).queryByRole('link')).toBeNull();

  fireEvent.click(within(bar).getByRole('button', { name: '다음 재료 막대 닫기' }));
  expect(screen.queryByRole('region', { name: '다음에 살 재료' })).toBeNull();
});

test('no next bar for a single linked ingredient or when turned off', () => {
  act(() => markBuySeen(pa.id));
  const { rerender } = render(<NextBuyBar place="dish" ingredients={[pa]} />);
  expect(screen.queryByRole('region', { name: '다음에 살 재료' })).toBeNull();
  rerender(<MissingBuyLinks place="cook" nextBar={false} ingredients={[pa, onion]} />);
  expect(screen.queryByRole('region', { name: '다음에 살 재료' })).toBeNull();
  rerender(<MissingBuyLinks place="today" ingredients={[pa, onion]} />);
  expect(screen.getByRole('region', { name: '다음에 살 재료' })).toHaveTextContent('양파');
});
