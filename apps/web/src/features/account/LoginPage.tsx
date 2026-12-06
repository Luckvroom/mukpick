import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { safeNext, signInWithProvider, type Provider } from '../../data/auth';
import styles from './account.module.css';

export function LoginPage({ signIn = signInWithProvider }: { signIn?: (p: Provider, next: string) => Promise<void> }) {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const [age, setAge] = useState(false);
  const [error, setError] = useState('');

  const go = async (p: Provider) => {
    setError('');
    try { await signIn(p, next); } catch { setError('로그인 화면을 열지 못했어요. 잠시 뒤에 다시 시도해 주세요.'); }
  };

  return (
    <section className={styles.panel} aria-labelledby="login-title">
      <h1 id="login-title">로그인</h1>
      <p>로그인하면 냉장고와 저장한 메뉴를 휴대폰과 PC에서 함께 볼 수 있어요. 지금까지 넣은 재료는 계정으로 옮겨져요.</p>
      <label className={styles.check}>
        <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />
        만 14세 이상이에요
      </label>
      <div className={styles.providers}>
        <button type="button" className={styles.kakao} disabled={!age} onClick={() => go('kakao')}>카카오로 계속하기</button>
        <button type="button" className={styles.google} disabled={!age} onClick={() => go('google')}>구글로 계속하기</button>
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <p className={styles.small}>
        로그인하면 <Link to="/terms">이용약관</Link>과 <Link to="/privacy">개인정보 처리방침</Link>에 동의하게 돼요. 닉네임 말고 다른 정보는 받지 않아요.
      </p>
    </section>
  );
}
