import type { RouteObject } from 'react-router-dom';
import { FridgePage } from '../features/fridge/FridgePage';
import { ResultsPage } from '../features/search/ResultsPage';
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
    ],
  },
];
