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

test('privacy lists what is collected and when deleted', () => {
  render(<PrivacyPage />);
  const text = document.body.textContent ?? '';
  for (const s of ['닉네임', '소셜 로그인 식별자', '탈퇴하면 바로 지워요', '만 14세 미만', 'Supabase', 'Cloudflare', 'Sentry', 'makshorts.ai@gmail.com']) {
    expect(text).toContain(s);
  }
});

test('terms have no sign-up section and give the contact email', () => {
  render(<MemoryRouter><TermsPage /></MemoryRouter>);
  expect(screen.queryByRole('heading', { name: '가입' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'makshorts.ai@gmail.com' })).toHaveAttribute('href', 'mailto:makshorts.ai@gmail.com');
  expect(document.body.textContent).not.toContain('{{');
});
