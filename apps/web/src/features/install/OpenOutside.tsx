import { externalBrowserHref, isIos } from '../../platform/install';
import styles from './install.module.css';

/** 앱 안의 브라우저에서 바깥 브라우저로 여는 버튼(열 방법이 없으면 메뉴 안내만) */
export function OpenOutside() {
  const href = externalBrowserHref(window.location.href);
  const name = isIos() ? '사파리' : '크롬';
  return href
    ? <a className={styles.primary} href={href}>{name}에서 열기</a>
    : <p className={styles.how}>화면 위 메뉴에서 <b>다른 브라우저로 열기</b>를 눌러 주세요.</p>;
}
