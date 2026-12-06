import { screen } from '@testing-library/react';
import { renderApp } from '../test/render';
import { AppShell } from './AppShell';

test('shell shows brand and tagline', async () => {
  renderApp(<AppShell />);
  expect(await screen.findByRole('link', { name: '먹픽' })).toBeInTheDocument();
  expect(screen.getByText('냉장고에 있는 걸로 뭐 해 먹지?')).toBeInTheDocument();
});
