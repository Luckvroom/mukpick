import { useEffect, useState } from 'react';
import { deletePushSubscription, savePushSubscription } from '../../data/push';
import { isIos, isStandalone } from '../../platform/install';
import { currentSubscription, DINNER_HOUR_LABEL, permission, pushSupported, subscribePush, toKeys, vapidKey } from '../../platform/push';
import styles from './install.module.css';
import { ShareIcon } from './ShareIcon';

type Status = 'checking' | 'off' | 'on' | 'busy' | 'denied' | 'iosInstall' | 'hidden';

export const HOME_DISMISS_KEY = 'dinner.homeDismissed';

function initial(): Status {
  if (pushSupported()) return permission() === 'denied' ? 'denied' : 'checking';
  // 아이폰 사파리는 홈 화면에 추가한 앱에서만 알림을 켤 수 있다
  return vapidKey() && isIos() && !isStandalone() ? 'iosInstall' : 'hidden';
}

/**
 * 저녁 메뉴 알림 켜고 끄기.
 * today: "오늘 뭐 먹지" 화면에 늘 보인다. home: 홈 화면 앱으로 열었을 때 아직 안 켰으면 냉장고 화면에 한 번 권한다.
 */
export function DinnerAlert({ place }: { place: 'today' | 'home' }) {
  const [status, setStatus] = useState<Status>(initial);
  const [error, setError] = useState('');
  const [homeDismissed, setHomeDismissed] = useState(() => {
    try { return localStorage.getItem(HOME_DISMISS_KEY) === '1'; } catch { return false; }
  });

  useEffect(() => {
    if (status !== 'checking') return;
    let live = true;
    void currentSubscription().then((sub) => {
      if (!live) return;
      setStatus(sub ? 'on' : 'off');
      // 브라우저가 주소를 바꿨을 수 있으니 켜져 있으면 서버에도 다시 적어 둔다(실패해도 조용히)
      const k = sub && toKeys(sub);
      if (k) savePushSubscription(k).catch(() => undefined);
    });
    return () => { live = false; };
  }, [status]);

  const turnOn = async () => {
    setError('');
    setStatus('busy');
    try {
      const sub = await subscribePush();
      if (!sub) { setStatus(permission() === 'denied' ? 'denied' : 'off'); return; }
      const k = toKeys(sub);
      if (!k) throw new Error('no keys');
      try {
        await savePushSubscription(k);
      } catch (e) {
        await sub.unsubscribe().catch(() => false);
        throw e;
      }
      setStatus('on');
    } catch {
      setError('알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요.');
      setStatus('off');
    }
  };

  const turnOff = async () => {
    setError('');
    setStatus('busy');
    try {
      const sub = await currentSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        // 서버에서 못 지워도 더는 전달되지 않는 주소라 보낼 때 정리된다
        await deletePushSubscription(endpoint).catch(() => undefined);
      }
      setStatus('off');
    } catch {
      setError('알림을 끄지 못했어요. 잠시 뒤 다시 해 주세요.');
      setStatus('on');
    }
  };

  if (place === 'home') {
    if (status !== 'off' || homeDismissed || !isStandalone()) return null;
  }
  if (status === 'hidden' || status === 'checking') return null;

  const dismissHome = () => {
    try { localStorage.setItem(HOME_DISMISS_KEY, '1'); } catch { /* 다음에 다시 보일 뿐 */ }
    setHomeDismissed(true);
  };

  return (
    <aside className={styles.card} aria-label="저녁 메뉴 알림">
      <div className={styles.text}>
        <strong>저녁 메뉴 알림</strong>
        {status === 'on' && <p>매일 {DINNER_HOUR_LABEL}에 오늘 저녁 메뉴 하나를 알려 드려요.</p>}
        {(status === 'off' || status === 'busy') && <p>고민될 때를 위해 매일 {DINNER_HOUR_LABEL}에 저녁 메뉴 하나를 골라 알려 드려요.</p>}
        {status === 'denied' && <p>이 기기에서 먹픽 알림이 꺼져 있어요. 브라우저나 휴대폰 설정에서 먹픽 알림을 허용하면 켤 수 있어요.</p>}
        {status === 'iosInstall' && (
          <p className={styles.how}>아이폰은 먹픽을 홈 화면에 추가한 뒤 그 앱에서 켤 수 있어요.
            화면 아래 <span className={styles.share}><ShareIcon />공유</span> 버튼 → <b>홈 화면에 추가</b>.</p>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
      {(status === 'off' || status === 'on' || status === 'busy') && (
        <div className={styles.actions}>
          {status === 'on'
            ? <button type="button" className={styles.later} onClick={() => void turnOff()}>알림 끄기</button>
            : <button type="button" className={styles.primary} disabled={status === 'busy'} onClick={() => void turnOn()}>알림 켜기</button>}
          {place === 'home' && status !== 'on' && <button type="button" className={styles.later} onClick={dismissHome}>괜찮아요</button>}
        </div>
      )}
    </aside>
  );
}
