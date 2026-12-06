import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useSession } from '../../data/session';
import { AdminProvider } from './AdminContext';
import { supabaseAdminApi, type AdminApi } from './adminApi';
import styles from './admin.module.css';
import { UsageBanner, UsageLine } from './UsageBanner';

const defaultApi = supabaseAdminApi();
const SECTIONS = [
  { to: '/admin', label: '재료', end: true },
  { to: '/admin/aliases', label: '다른 이름' },
  { to: '/admin/dishes', label: '음식' },
  { to: '/admin/themes', label: '요일 테마' },
  { to: '/admin/custom', label: '직접 입력 재료' },
];

function Usage({ api }: { api: AdminApi }) {
  const q = useQuery({ queryKey: ['admin', 'usage'], queryFn: () => api.usage(), retry: false });
  if (!q.data) return null;
  return <><UsageBanner usage={q.data} /><UsageLine usage={q.data} /></>;
}

export function AdminLayout({ api = defaultApi }: { api?: AdminApi }) {
  const { profile, loading } = useSession();
  if (loading) return <p>불러오는 중</p>;
  if (profile?.role !== 'admin') {
    return (
      <section className={styles.page}>
        <h1>관리자만 볼 수 있어요</h1>
        <Link to="/">홈으로</Link>
      </section>
    );
  }
  return (
    <AdminProvider api={api}>
      <section className={styles.page}>
        <h1>카탈로그 관리</h1>
        <Usage api={api} />
        <nav aria-label="관리 메뉴" className={styles.nav}>
          {SECTIONS.map((s) => <NavLink key={s.to} to={s.to} end={s.end} className={({ isActive }) => (isActive ? styles.on : undefined)}>{s.label}</NavLink>)}
        </nav>
        <Suspense fallback={<p>불러오는 중</p>}><Outlet /></Suspense>
      </section>
    </AdminProvider>
  );
}
