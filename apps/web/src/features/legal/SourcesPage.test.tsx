import { render, screen, within } from '@testing-library/react';
import { cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { MemoryRouter } from 'react-router-dom';
import { PrivacyPage } from './PrivacyPage';
import { SourcesPage, SourcesTable } from './SourcesPage';
import { TermsPage } from './TermsPage';

test('sources page credits MFDS', async () => {
  renderApp(<SourcesPage />, { route: '/sources' });
  expect(await screen.findByText('영양 정보 출처: 식품의약품안전처 식품영양성분 데이터베이스(공공데이터포털)')).toBeInTheDocument();
});

test('table marks each ingredient source', () => {
  const c = cloneCat();
  c.ingredients[0] = { ...c.ingredients[0], nutritionSource: 'mfds:R101', kcalPer100g: 34 };
  render(<SourcesTable catalog={c} />);
  const first = screen.getByRole('row', { name: new RegExp(c.ingredients[0].name) });
  expect(within(first).getByText('식약처 (R101)')).toBeInTheDocument();
  const second = screen.getByRole('row', { name: new RegExp(`^${c.ingredients[1].name}`) });
  expect(within(second).getByText('추정값')).toBeInTheDocument();
});

test('privacy says no sign-up, what is kept on the device, and who processes data', () => {
  render(<PrivacyPage />);
  const text = document.body.textContent ?? '';
  for (const s of ['회원가입이나 로그인 없이', '이 기기(브라우저)에만 저장', '누가 적었는지는 저장하지 않아요', 'Supabase', 'Cloudflare', 'Sentry', 'makshorts.ai@gmail.com']) {
    expect(text).toContain(s);
  }
  for (const s of ['닉네임', '소셜 로그인', '탈퇴', '만 14세', '계정']) {
    expect(text).not.toContain(s);
  }
});

test('terms have no sign-up section and give the contact email', () => {
  render(<MemoryRouter><TermsPage /></MemoryRouter>);
  expect(screen.queryByRole('heading', { name: '가입' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '탈퇴' })).not.toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/로그인|탈퇴|내 정보/);
  expect(screen.getByRole('link', { name: 'makshorts.ai@gmail.com' })).toHaveAttribute('href', 'mailto:makshorts.ai@gmail.com');
  expect(document.body.textContent).not.toContain('{{');
});

test('privacy page tells that coupang link clicks are counted without who clicked', () => {
  renderApp(<PrivacyPage />);
  expect(screen.getByText(/쿠팡 링크를 누르면 어느 화면에서 어떤 재료의 링크가 눌렸는지 날짜별 횟수만 세요/)).toBeInTheDocument();
  expect(screen.getByText(/180일이 지나면 지워요/)).toBeInTheDocument();
});

test('privacy page explains the dinner alert address and when it is deleted', () => {
  renderApp(<PrivacyPage />);
  expect(screen.getByText(/저녁 메뉴 알림을 켜면 알림을 보내기 위해 브라우저가 만든 알림 주소와 암호화 키를 저장해요/)).toBeInTheDocument();
  expect(screen.getByText(/알림 주소는 알림을 끄면 바로 지우고/)).toBeInTheDocument();
  expect(screen.getByText(/브라우저 알림 서버/)).toBeInTheDocument();
});
