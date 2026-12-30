import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './play.module.css';

/** 첫 화면의 가볍게 해 보기 묶음(카드 하나) */
export function PlayCard({ children }: { children: ReactNode }) {
  return <nav className={styles.play} aria-label="가볍게 해 보기">{children}</nav>;
}

/** 묶음 안의 한 줄: 그림, 제목과 한 줄 설명, 화살표 */
export function PlayRow({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link className={styles.row} to={to}>
      <span className={styles.icon} aria-hidden="true">{icon}</span>
      <span className={styles.text}><strong>{title}</strong>{text}</span>
      <span className={styles.go} aria-hidden="true">→</span>
    </Link>
  );
}
