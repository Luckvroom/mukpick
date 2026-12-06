import type { RouteObject } from 'react-router-dom';
import { AuthCallback } from '../features/account/AuthCallback';
import { LoginPage } from '../features/account/LoginPage';
import { MePage } from '../features/account/MePage';
import { DishPage } from '../features/dish/DishPage';
import { FavoritesPage } from '../features/favorites/FavoritesPage';
import { FridgePage } from '../features/fridge/FridgePage';
import { ResultsPage } from '../features/search/ResultsPage';
import { WeekPage } from '../features/week/WeekPage';
import { AppShell } from './AppShell';
import { ErrorBoundary } from './ErrorBoundary';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorBoundary />,
    children: [
      { index: true, element: <FridgePage /> },
      { path: 'results', element: <ResultsPage /> },
      { path: 'dish/:slug', element: <DishPage /> },
      { path: 'week', element: <WeekPage /> },
      { path: 'favorites', element: <FavoritesPage /> },
      { path: 'me', element: <MePage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'auth/callback', element: <AuthCallback /> },
    ],
  },
];
