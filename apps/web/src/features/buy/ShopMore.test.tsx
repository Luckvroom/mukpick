import { render, screen, within } from '@testing-library/react';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { ShopMore } from './ShopMore';

const extras = [
  { key: 'kitchen-towel', name: '키친타월', why: '기름 닦고 물기 빼기', url: 'https://link.coupang.com/a/k' },
  { key: 'zipper-bag', name: '지퍼백', why: '남은 재료 소분 보관', url: 'https://link.coupang.com/a/z' },
];

test('nothing without links or widget', () => {
  const { container } = render(<ShopMore extras={[]} widget={null} />);
  expect(container).toBeEmptyDOMElement();
});

test('extras open sponsored partners links in a new tab, with the notice', () => {
  render(<ShopMore extras={extras} widget={null} />);
  const box = screen.getByRole('region', { name: '함께 사면 좋은 것' });
  const a = within(box).getByRole('link', { name: '키친타월 쿠팡에서 보기' });
  expect(a).toHaveAttribute('href', 'https://link.coupang.com/a/k');
  expect(a).toHaveAttribute('target', '_blank');
  expect(a).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  expect(within(box).getAllByRole('link')).toHaveLength(2);
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(screen.queryByTitle('쿠팡 검색')).toBeNull();
});

test('search widget is a lazy iframe, notice can be left to the page', () => {
  render(<ShopMore extras={[]} widget="https://coupa.ng/abc" notice={false} />);
  const frame = screen.getByTitle('쿠팡 검색');
  expect(frame).toHaveAttribute('src', 'https://coupa.ng/abc');
  expect(frame).toHaveAttribute('loading', 'lazy');
  expect(screen.queryByText(COUPANG_NOTICE)).toBeNull();
  expect(screen.queryByRole('region', { name: '함께 사면 좋은 것' })).toBeNull();
});
