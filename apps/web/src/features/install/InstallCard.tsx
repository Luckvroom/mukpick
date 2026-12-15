import { useEffect, useState, useSyncExternalStore } from 'react';
import { parseNudge, recordVisit, shouldNudge, type NudgeState } from '../../domain/installNudge';
import { canPromptInstall, inAppBrowser, isIos, isStandalone, promptInstall, subscribeInstall } from '../../platform/install';
import { vapidKey } from '../../platform/push';
import styles from './install.module.css';
import { OpenOutside } from './OpenOutside';
import { ShareIcon } from './ShareIcon';

export const NUDGE_KEY = 'install.nudge';

function load(): NudgeState {
  try { return parseNudge(localStorage.getItem(NUDGE_KEY)); } catch { return parseNudge(null); }
}
function save(s: NudgeState) {
  try { localStorage.setItem(NUDGE_KEY, JSON.stringify(s)); } catch { /* 저장 못 해도 안내만 다시 보일 뿐 */ }
}

/** 두 번째 방문한 날부터 냉장고 화면에 보이는 "홈 화면에 추가" 안내 */
export function InstallCard() {
  const [state, setState] = useState(() => recordVisit(load(), new Date()));
  const [hidden, setHidden] = useState(false);
  const canPrompt = useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
  useEffect(() => { save(state); }, [state]);

  const ios = isIos();
  const inApp = inAppBrowser() !== null;
  if (hidden || isStandalone() || !shouldNudge(state, new Date()) || !(canPrompt || ios || inApp)) return null;

  const later = () => { setState((s) => ({ ...s, dismissedAt: new Date().toISOString() })); setHidden(true); };
  const install = async () => { if (await promptInstall()) setHidden(true); };

  return (
    <aside className={styles.card} aria-label="홈 화면에 추가">
      <div className={styles.text}>
        <strong>먹픽을 홈 화면에 추가하세요</strong>
        <p>{vapidKey()
          ? '앱처럼 바로 열리고, 매일 저녁 메뉴 알림도 받을 수 있어요.'
          : '앱처럼 바로 열리고, 냉장고 재료도 그대로 남아 있어요.'}</p>
        {inApp && <p className={styles.how}>지금은 앱 안의 브라우저라 홈 화면에 추가할 수 없어요. {ios ? '사파리' : '크롬'}에서 열어 주세요.</p>}
        {!inApp && !canPrompt && ios && (
          <p className={styles.how}>화면 아래 <span className={styles.share}><ShareIcon />공유</span> 버튼을 누르고 <b>홈 화면에 추가</b>를 고르세요.</p>
        )}
      </div>
      <div className={styles.actions}>
        {inApp && <OpenOutside />}
        {!inApp && canPrompt && <button type="button" className={styles.primary} onClick={() => void install()}>홈 화면에 추가</button>}
        <button type="button" className={styles.later} onClick={later}>나중에</button>
      </div>
    </aside>
  );
}
