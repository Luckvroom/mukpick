import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useAfterLogin } from '../data/useAfterLogin';
import { BottomTabs } from './BottomTabs';
import { LEGAL_LINKS_ENABLED } from './features';
import styles from './AppShell.module.css';

export function AppShell() {
  useAfterLogin();
  return (
    <>
      <header className={styles.top}>
        <Link className={styles.logo} to="/">먹픽</Link>
        <p className={styles.tagline}>냉장고에 있는 걸로 뭐 해 먹지?</p>
      </header>
      <main className={styles.main}>
        <Suspense fallback={<p>불러오는 중</p>}>
          <Outlet />
        </Suspense>
      </main>
      {LEGAL_LINKS_ENABLED && (
        <footer className={styles.foot}>
          <Link to="/terms">이용약관</Link>
          <Link to="/privacy">개인정보 처리방침</Link>
          <Link to="/sources">정보 출처</Link>
        </footer>
      )}
      <BottomTabs />
    </>
  );
}
