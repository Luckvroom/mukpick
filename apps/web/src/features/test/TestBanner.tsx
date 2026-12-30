import { PlayRow } from '../fridge/PlayCard';
import { TEST_PATH } from '../../domain/fridgeType';
import { Shape } from '../../shapes/Shape';
import styles from './test.module.css';

/** 첫 화면의 테스트 안내 한 줄 */
export function TestBanner() {
  return (
    <PlayRow
      to={TEST_PATH}
      icon={<span className={styles.bannerShapes}><Shape kind="oval" color="#FFF6E0" size={16} /><Shape kind="leaf" color="#E4572E" size={16} /><Shape kind="wave" color="#E9B949" size={16} /></span>}
      title="내 냉장고는 무슨 유형?"
      text="재료만 누르는 10초 테스트"
    />
  );
}
