import { useQuery } from '@tanstack/react-query';
import { Suspense, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { signInWithPassword, signOutAdmin } from '../../data/auth';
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
  { to: '/admin/clicks', label: '쿠팡 클릭' },
  { to: '/admin/shorts', label: '숏츠' },
];

function Usage({ api }: { api: AdminApi }) {
  const q = useQuery({ queryKey: ['admin', 'usage'], queryFn: () => api.usage(), retry: false });
  if (!q.data) return null;
  return <><UsageBanner usage={q.data} /><UsageLine usage={q.data} /></>;
}

type SignIn = (email: string, password: string) => Promise<void>;

/** 일반 로그인(카카오·구글)이 꺼져 있어도 관리자는 들어올 수 있게, /admin 에만 이메일 로그인을 둔다 */
function AdminLogin({ signIn }: { signIn: SignIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await signIn(email.trim(), password); } catch { setError('이메일이나 비밀번호가 맞지 않아요.'); } finally { setBusy(false); }
  };
  return (
    <section className={styles.page}>
      <h1>관리자 로그인</h1>
      <form className={`${styles.form} ${styles.login}`} onSubmit={submit}>
        <label>이메일<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>비밀번호<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={busy}>로그인</button>
        {error && <p role="alert" className={styles.msg}>{error}</p>}
      </form>
      <Link to="/">홈으로</Link>
    </section>
  );
}

export function AdminLayout({ api = defaultApi, signIn = signInWithPassword, signOut = signOutAdmin }: { api?: AdminApi; signIn?: SignIn; signOut?: () => Promise<void> }) {
  const { session, profile, loading } = useSession();
  if (loading) return <p>불러오는 중</p>;
  if (!session) return <AdminLogin signIn={signIn} />;
  const logout = <button type="button" className={styles.btn} onClick={() => { void signOut(); }}>로그아웃</button>;
  if (profile?.role !== 'admin') {
    return (
      <section className={styles.page}>
        <h1>관리자만 볼 수 있어요</h1>
        <div className={styles.bar}><Link to="/">홈으로</Link>{logout}</div>
      </section>
    );
  }
  return (
    <AdminProvider api={api}>
      <section className={styles.page}>
        <div className={styles.head}><h1>카탈로그 관리</h1>{logout}</div>
        <Usage api={api} />
        <nav aria-label="관리 메뉴" className={styles.nav}>
          {SECTIONS.map((s) => <NavLink key={s.to} to={s.to} end={s.end} className={({ isActive }) => (isActive ? styles.on : undefined)}>{s.label}</NavLink>)}
        </nav>
        <Suspense fallback={<p>불러오는 중</p>}><Outlet /></Suspense>
      </section>
    </AdminProvider>
  );
}
