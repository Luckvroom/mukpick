import { useState } from 'react';
import { errandPath, errandShareText } from '../../domain/errand';
import type { Ingredient } from '../../domain/types';
import { shareLink } from '../share/shareLink';
import styles from './errand.module.css';

/**
 * 장보기 목록을 카톡(휴대폰 공유 창)으로 보내는 버튼. 받은 사람은 /errand 에서 재료마다 쿠팡을 열고 체크한다.
 * 컴퓨터처럼 공유 창이 없으면 글과 주소를 복사한다
 */
export function SendErrand({ ingredients, forWhat = '' }: { ingredients: Ingredient[]; forWhat?: string }) {
  const [msg, setMsg] = useState('');
  if (ingredients.length === 0) return null;
  const send = async () => setMsg(await shareLink({
    title: '장보기 부탁 | 먹픽',
    text: errandShareText(ingredients, forWhat),
    url: `${window.location.origin}${errandPath(ingredients, forWhat)}`,
  }));
  return (
    <div className={styles.send}>
      <button type="button" className={styles.sendBtn} onClick={send}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M10 3C5.6 3 2 5.8 2 9.2c0 2.2 1.5 4.1 3.7 5.2l-.8 3 3.4-2.2c.6.1 1.1.1 1.7.1 4.4 0 8-2.8 8-6.1S14.4 3 10 3z" fill="currentColor" /></svg>
        카톡으로 장보기 부탁하기
      </button>
      <p className={styles.sendHint} aria-live="polite">{msg || '받은 사람이 재료마다 쿠팡에서 바로 담을 수 있어요.'}</p>
    </div>
  );
}
