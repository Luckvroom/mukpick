import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import { AuthCallback } from '../features/account/AuthCallback';
import { LoginPage } from '../features/account/LoginPage';
import { MePage } from '../features/account/MePage';
import { DishPage } from '../features/dish/DishPage';
import { FavoritesPage } from '../features/favorites/FavoritesPage';
import { FridgePage } from '../features/fridge/FridgePage';
import { ResultsPage } from '../features/search/ResultsPage';
import { PrivacyPage } from '../features/legal/PrivacyPage';
import { SourcesPage } from '../features/legal/SourcesPage';
import { TermsPage } from '../features/legal/TermsPage';
import { WeekPage } from '../features/week/WeekPage';
import { AppShell } from './AppShell';
import { ErrorBoundary } from './ErrorBoundary';

const admin = () => import('../features/admin/module');
const AdminLayout = lazy(() => admin().then((m) => ({ default: m.AdminLayout })));
const IngredientsAdmin = lazy(() => admin().then((m) => ({ default: m.IngredientsAdmin })));
const AliasesAdmin = lazy(() => admin().then((m) => ({ default: m.AliasesAdmin })));
const DishesAdmin = lazy(() => admin().then((m) => ({ default: m.DishesAdmin })));
const DayThemesAdmin = lazy(() => admin().then((m) => ({ default: m.DayThemesAdmin })));
const CustomStatsAdmin = lazy(() => admin().then((m) => ({ default: m.CustomStatsAdmin })));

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
      {
        path: 'admin', element: <AdminLayout />, children: [
          { index: true, element: <IngredientsAdmin /> },
          { path: 'aliases', element: <AliasesAdmin /> },
          { path: 'dishes', element: <DishesAdmin /> },
          { path: 'themes', element: <DayThemesAdmin /> },
          { path: 'custom', element: <CustomStatsAdmin /> },
        ],
      },
      { path: 'terms', element: <TermsPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'auth/callback', element: <AuthCallback /> },
    ],
  },
];
