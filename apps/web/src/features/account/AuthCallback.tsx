import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { safeNext } from '../../data/auth';
import { useSession } from '../../data/session';
import styles from './account.module.css';

/** 카카오·구글에서 돌아오는 곳. 세션이 잡히면 원래 보던 화면으로 간다(14세 확인 저장·합치기는 useAfterLogin). */
export function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { session, loading } = useSession();
  const [timedOut, setTimedOut] = useState(false);
  const next = safeNext(params.get('next'));
  const failed = params.has('error') || params.has('error_description');

  useEffect(() => {
    if (!session) return;
    navigate(next, { replace: true });
  }, [session, next, navigate]);

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 10_000);
    return () => clearTimeout(t);
  }, []);

  if (failed || (!loading && !session && timedOut)) {
    return (
      <section className={styles.panel}>
        <h1>로그인하지 못했어요</h1>
        <p role="alert" className={styles.error}>로그인이 취소됐거나 연결이 끊겼어요. 다시 시도해 주세요.</p>
        <Link className={styles.btn} to={`/login?next=${encodeURIComponent(next)}`}>다시 로그인하기</Link>
      </section>
    );
  }
  return <p role="status">로그인하는 중</p>;
}
