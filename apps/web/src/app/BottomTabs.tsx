import { NavLink } from 'react-router-dom';
import styles from './BottomTabs.module.css';
import { ACCOUNT_ENABLED } from './features';

const TABS = [
  { to: '/', label: '냉장고', end: true },
  { to: '/today', label: '오늘 뭐 먹지' },
  { to: '/week', label: '이번 주' },
  ...(ACCOUNT_ENABLED ? [{ to: '/favorites', label: '즐겨찾기' }, { to: '/me', label: '내 정보' }] : []),
];

export function BottomTabs() {
  return (
    <nav className={styles.tabs} aria-label="주요 메뉴">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? styles.active : undefined)}>{t.label}</NavLink>
      ))}
    </nav>
  );
}
