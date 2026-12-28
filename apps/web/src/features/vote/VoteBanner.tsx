import { Link } from 'react-router-dom';
import { VOTE_PATH } from '../../domain/poll';
import styles from './vote.module.css';

/** 첫 화면의 같이 고르기 안내 한 줄 */
export function VoteBanner() {
  return (
    <Link className={styles.banner} to={VOTE_PATH}>
      <span className={styles.bannerIcon} aria-hidden="true"><span /><span /><span /></span>
      <span className={styles.bannerText}><strong>뭐 먹을지 같이 고르기</strong>메뉴 투표 링크를 카톡으로 보내요</span>
      <span className={styles.bannerGo} aria-hidden="true">→</span>
    </Link>
  );
}
