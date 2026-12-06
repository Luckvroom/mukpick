import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from './AppShell';

test('shell shows brand and tagline', () => {
  render(<MemoryRouter><AppShell /></MemoryRouter>);
  expect(screen.getByRole('link', { name: '먹픽' })).toBeInTheDocument();
  expect(screen.getByText('냉장고에 있는 걸로 뭐 해 먹지?')).toBeInTheDocument();
});
