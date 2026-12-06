import { Link } from 'react-router-dom';
import styles from './legal.module.css';

export function TermsPage() {
  return (
    <article className={styles.doc}>
      <h1>이용약관</h1>
      <p className={styles.date}>시행일: 출시일</p>

      <h2>서비스</h2>
      <p>먹픽은 냉장고에 있는 재료로 만들 수 있는 메뉴를 찾아 주고, 레시피를 볼 수 있는 외부 사이트로 연결해 주는 무료 서비스예요.</p>

      <h2>가입</h2>
      <p>카카오나 구글 계정으로 로그인할 수 있어요. 만 14세 미만은 가입할 수 없어요. 로그인하지 않아도 냉장고와 검색은 쓸 수 있어요.</p>

      <h2>정보의 정확성</h2>
      <p>칼로리는 참고용 추정값이에요. 알레르기나 질환이 있다면 재료 표시와 전문가 안내를 따라 주세요.
        연결된 레시피의 내용은 각 사이트가 책임져요.</p>

      <h2>탈퇴</h2>
      <p>내 정보 화면에서 언제든 탈퇴할 수 있고, 탈퇴하면 계정과 저장한 정보가 바로 지워져요.
        자세한 내용은 <Link to="/privacy">개인정보 처리방침</Link>을 봐 주세요.</p>

      <h2>문의</h2>
      <p>{'{{문의 이메일}}'}</p>
    </article>
  );
}
