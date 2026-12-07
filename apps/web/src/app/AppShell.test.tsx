import { screen } from '@testing-library/react';
import { renderApp } from '../test/render';
import { AppShell } from './AppShell';

test('shell shows brand and tagline', async () => {
  renderApp(<AppShell />);
  expect(await screen.findByRole('link', { name: '먹픽' })).toBeInTheDocument();
  expect(screen.getByText('냉장고에 있는 걸로 뭐 해 먹지?')).toBeInTheDocument();
});

// 약관·개인정보 처리방침·정보 출처 링크는 지금 화면에 내보이지 않는다(app/features.ts)
test('shell shows no legal links', async () => {
  renderApp(<AppShell />);
  await screen.findByRole('link', { name: '먹픽' });
  for (const name of ['이용약관', '개인정보 처리방침', '정보 출처']) expect(screen.queryByRole('link', { name })).not.toBeInTheDocument();
  expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
});
