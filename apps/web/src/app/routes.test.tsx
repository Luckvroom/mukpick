import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from '../data/session';
import { guestAuth } from '../test/render';
import { routes } from './routes';

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SessionProvider client={guestAuth}><RouterProvider router={router} /></SessionProvider>
    </QueryClientProvider>,
  );
  return router;
}

// 계정 기능이 꺼져 있는 동안 그 화면들은 주소로 들어와도 냉장고로 보낸다
test.each(['/favorites', '/me', '/login', '/login?next=%2Fme'])('%s goes back to the fridge while accounts are off', async (path) => {
  const router = open(path);
  expect(await screen.findByRole('heading', { name: '내 냉장고' })).toBeInTheDocument();
  expect(router.state.location.pathname).toBe('/');
});
