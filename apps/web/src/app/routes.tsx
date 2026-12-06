import type { RouteObject } from 'react-router-dom';
import { DishPage } from '../features/dish/DishPage';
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
    ],
  },
];
