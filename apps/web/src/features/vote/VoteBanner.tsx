import { PlayRow } from '../fridge/PlayCard';
import { VOTE_PATH } from '../../domain/poll';
import styles from './vote.module.css';

/** 첫 화면의 같이 고르기 안내 한 줄 */
export function VoteBanner() {
  return (
    <PlayRow
      to={VOTE_PATH}
      icon={<span className={styles.bannerIcon}><span /><span /><span /></span>}
      title="뭐 먹을지 같이 고르기"
      text="메뉴 투표 링크를 카톡으로 보내요"
    />
  );
}
