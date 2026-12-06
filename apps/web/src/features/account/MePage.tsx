import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { deleteAccount, renameProfile, signOut } from '../../data/auth';
import { useSession } from '../../data/session';
import styles from './account.module.css';

export interface AccountActions {
  rename(userId: string, nickname: string): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
}
const defaultActions: AccountActions = { rename: renameProfile, signOut, deleteAccount };
const CONFIRM = '삭제할게요';

export function MePage({ actions = defaultActions }: { actions?: AccountActions }) {
  const { session, profile, loading, reloadProfile } = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (loading) return <p>불러오는 중</p>;
  if (!session) {
    return (
      <section className={styles.panel}>
        <h1>내 정보</h1>
        <p>로그인하면 냉장고와 저장한 메뉴를 여러 기기에서 함께 쓸 수 있어요.</p>
        <Link className={styles.btn} to="/login?next=%2Fme">로그인하기</Link>
      </section>
    );
  }

  const leave = async (fn: () => Promise<void>, failText: string) => {
    setBusy(true); setError('');
    try {
      await fn();
      qc.clear();
      navigate('/', { replace: true });
    } catch {
      setError(failText);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="me-title">
      <h1 id="me-title">내 정보</h1>
      <NicknameForm key={profile?.nickname ?? ''} initial={profile?.nickname ?? ''}
        save={async (n) => { await actions.rename(session.user.id, n); await reloadProfile(); }} />

      <h2>로그아웃</h2>
      <p className={styles.small}>이 기기에 남은 냉장고 정보도 함께 지워져요. 계정 정보는 그대로 남아요.</p>
      <button type="button" className={styles.btn} disabled={busy}
        onClick={() => leave(actions.signOut, '로그아웃하지 못했어요. 잠시 뒤에 다시 시도해 주세요.')}>로그아웃</button>

      <h2>계정 삭제</h2>
      <p className={styles.small}>냉장고, 저장한 메뉴, 이번 주 선택이 모두 바로 지워지고 되돌릴 수 없어요.</p>
      <label className={styles.field}>
        확인을 위해 "{CONFIRM}"를 입력해 주세요
        <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
      </label>
      <button type="button" className={`${styles.btn} ${styles.danger}`} disabled={busy || confirm.trim() !== CONFIRM}
        onClick={() => leave(actions.deleteAccount, '계정을 삭제하지 못했어요. 잠시 뒤에 다시 시도해 주세요.')}>계정 삭제</button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </section>
  );
}

function NicknameForm({ initial, save }: { initial: string; save(n: string): Promise<void> }) {
  const [nick, setNick] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const n = nick.trim();
    if (n.length < 1 || n.length > 20) { setMsg({ ok: false, text: '닉네임은 1~20자로 적어 주세요.' }); return; }
    try {
      await save(n);
      setMsg({ ok: true, text: '닉네임을 바꿨어요.' });
    } catch {
      setMsg({ ok: false, text: '닉네임을 바꾸지 못했어요. 잠시 뒤에 다시 시도해 주세요.' });
    }
  };
  return (
    <form onSubmit={onSubmit} noValidate>
      <label className={styles.field}>
        닉네임
        <input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} />
      </label>
      <button type="submit" className={styles.btn}>닉네임 저장</button>
      {msg && (msg.ok
        ? <p role="status" className={styles.ok}>{msg.text}</p>
        : <p role="alert" className={styles.error}>{msg.text}</p>)}
    </form>
  );
}
