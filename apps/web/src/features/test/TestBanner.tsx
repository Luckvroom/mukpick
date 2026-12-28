import { Link } from 'react-router-dom';
import { TEST_PATH } from '../../domain/fridgeType';
import { Shape } from '../../shapes/Shape';
import styles from './test.module.css';

/** 첫 화면의 테스트 안내 한 줄 */
export function TestBanner() {
  return (
    <Link className={styles.banner} to={TEST_PATH}>
      <span className={styles.bannerShapes} aria-hidden="true">
        <Shape kind="oval" color="#FFF6E0" size={26} /><Shape kind="leaf" color="#E4572E" size={26} /><Shape kind="wave" color="#E9B949" size={26} />
      </span>
      <span className={styles.bannerText}><strong>내 냉장고는 무슨 유형?</strong> 재료만 누르는 10초 테스트</span>
      <span className={styles.bannerGo} aria-hidden="true">→</span>
    </Link>
  );
}
