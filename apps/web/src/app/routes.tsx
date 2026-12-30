import { lazy, type ReactElement } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import { FridgePage } from '../features/fridge/FridgePage';
import { AppShell } from './AppShell';
import { ErrorBoundary } from './ErrorBoundary';
import { ACCOUNT_ENABLED } from './features';

// 첫 화면(냉장고)만 처음 묶음에 넣고, 나머지 화면은 열 때 받는다
const AuthCallback = lazy(() => import('../features/account/AuthCallback').then((m) => ({ default: m.AuthCallback })));
const LoginPage = lazy(() => import('../features/account/LoginPage').then((m) => ({ default: m.LoginPage })));
const MePage = lazy(() => import('../features/account/MePage').then((m) => ({ default: m.MePage })));
const DishPage = lazy(() => import('../features/dish/DishPage').then((m) => ({ default: m.DishPage })));
const FavoritesPage = lazy(() => import('../features/favorites/FavoritesPage').then((m) => ({ default: m.FavoritesPage })));
const ResultsPage = lazy(() => import('../features/search/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const PrivacyPage = lazy(() => import('../features/legal/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const SourcesPage = lazy(() => import('../features/legal/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const TermsPage = lazy(() => import('../features/legal/TermsPage').then((m) => ({ default: m.TermsPage })));
const ListPage = lazy(() => import('../features/list/ListPage').then((m) => ({ default: m.ListPage })));
const TodayPage = lazy(() => import('../features/today/TodayPage').then((m) => ({ default: m.TodayPage })));
const WithPage = lazy(() => import('../features/with/WithPage').then((m) => ({ default: m.WithPage })));
const WithIndexPage = lazy(() => import('../features/with/WithIndexPage').then((m) => ({ default: m.WithIndexPage })));
const SharePage = lazy(() => import('../features/share/SharePage').then((m) => ({ default: m.SharePage })));
const FridgeTestPage = lazy(() => import('../features/test/FridgeTestPage').then((m) => ({ default: m.FridgeTestPage })));
const FridgeTypePage = lazy(() => import('../features/test/FridgeTypePage').then((m) => ({ default: m.FridgeTypePage })));
const QuizPage = lazy(() => import('../features/quiz/QuizPage').then((m) => ({ default: m.QuizPage })));
const VoteNewPage = lazy(() => import('../features/vote/VoteNewPage').then((m) => ({ default: m.VoteNewPage })));
const VotePage = lazy(() => import('../features/vote/VotePage').then((m) => ({ default: m.VotePage })));
const SwapPage = lazy(() => import('../features/swap/SwapPage').then((m) => ({ default: m.SwapPage })));
const ErrandPage = lazy(() => import('../features/errand/ErrandPage').then((m) => ({ default: m.ErrandPage })));
const SwapIndexPage = lazy(() => import('../features/swap/SwapPage').then((m) => ({ default: m.SwapIndexPage })));
const CupPage = lazy(() => import('../features/cup/CupPage').then((m) => ({ default: m.CupPage })));
const ShoppingPage = lazy(() => import('../features/shopping/ShoppingPage').then((m) => ({ default: m.ShoppingPage })));
const PlanPage = lazy(() => import('../features/plan/PlanPage').then((m) => ({ default: m.PlanPage })));
const WeekPage = lazy(() => import('../features/week/WeekPage').then((m) => ({ default: m.WeekPage })));

// 계정 기능이 꺼져 있으면 그 화면 대신 냉장고로 보낸다
const account = (el: ReactElement) => (ACCOUNT_ENABLED ? el : <Navigate to="/" replace />);

const admin = () => import('../features/admin/module');
const AdminLayout = lazy(() => admin().then((m) => ({ default: m.AdminLayout })));
const IngredientsAdmin = lazy(() => admin().then((m) => ({ default: m.IngredientsAdmin })));
const AliasesAdmin = lazy(() => admin().then((m) => ({ default: m.AliasesAdmin })));
const DishesAdmin = lazy(() => admin().then((m) => ({ default: m.DishesAdmin })));
const DayThemesAdmin = lazy(() => admin().then((m) => ({ default: m.DayThemesAdmin })));
const CustomStatsAdmin = lazy(() => admin().then((m) => ({ default: m.CustomStatsAdmin })));
const BuyClicksAdmin = lazy(() => admin().then((m) => ({ default: m.BuyClicksAdmin })));
const ShortsAdmin = lazy(() => admin().then((m) => ({ default: m.ShortsAdmin })));

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorBoundary />,
    children: [
      { index: true, element: <FridgePage /> },
      { path: 'results', element: <ResultsPage /> },
      { path: 'dish/:slug', element: <DishPage /> },
      { path: 'with', element: <WithIndexPage /> },
      { path: 'with/:slug', element: <WithPage /> },
      { path: 'share', element: <SharePage /> },
      { path: 'test', element: <FridgeTestPage /> },
      { path: 'test/:slug', element: <FridgeTypePage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'swap', element: <SwapIndexPage /> },
      { path: 'errand', element: <ErrandPage /> },
      { path: 'swap/:slug', element: <SwapPage /> },
      { path: 'vote', element: <VoteNewPage /> },
      { path: 'vote/:id', element: <VotePage /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'cup', element: <CupPage /> },
      { path: 'list/:slug', element: <ListPage /> },
      { path: 'plan/:slug', element: <PlanPage /> },
      { path: 'week', element: <WeekPage /> },
      { path: 'shopping', element: <ShoppingPage /> },
      { path: 'favorites', element: account(<FavoritesPage />) },
      { path: 'me', element: account(<MePage />) },
      {
        path: 'admin', element: <AdminLayout />, children: [
          { index: true, element: <IngredientsAdmin /> },
          { path: 'aliases', element: <AliasesAdmin /> },
          { path: 'dishes', element: <DishesAdmin /> },
          { path: 'themes', element: <DayThemesAdmin /> },
          { path: 'custom', element: <CustomStatsAdmin /> },
          { path: 'clicks', element: <BuyClicksAdmin /> },
          { path: 'shorts', element: <ShortsAdmin /> },
        ],
      },
      { path: 'terms', element: <TermsPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'login', element: account(<LoginPage />) },
      { path: 'auth/callback', element: <AuthCallback /> },
    ],
  },
];
