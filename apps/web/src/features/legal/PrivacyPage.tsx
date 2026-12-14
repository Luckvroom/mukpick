import styles from './legal.module.css';

export function PrivacyPage() {
  return (
    <article className={styles.doc}>
      <h1>개인정보 처리방침</h1>
      <p className={styles.date}>시행일: 출시일</p>

      <h2>받는 정보</h2>
      <p>먹픽은 회원가입이나 로그인 없이 써요. 이름, 이메일, 전화번호처럼 누구인지 알 수 있는 정보는 받지 않아요.</p>
      <p>냉장고에 넣은 재료는 이 기기(브라우저)에만 저장되고 먹픽 서버로 보내지 않아요.
        목록에 없는 재료 이름을 직접 적으면 어떤 이름이 자주 쓰이는지 세기 위해 이름만 보내요. 누가 적었는지는 저장하지 않아요.</p>

      <h2>쓰는 곳</h2>
      <p>직접 적은 재료 이름은 재료 목록을 늘리는 데만 써요. 광고나 마케팅에는 쓰지 않아요.</p>
      <p>일부 재료 옆의 쿠팡 링크를 누르면 쿠팡으로 이동하고, 그 뒤에는 쿠팡의 개인정보 처리방침이 적용돼요. 먹픽은 쿠팡에 사용자 정보를 보내지 않아요.</p>

      <h2>보관과 삭제</h2>
      <p>기기에 저장된 냉장고 재료는 냉장고의 "비우기"나 브라우저의 사이트 데이터 삭제로 언제든 지울 수 있어요.
        직접 적은 재료 이름은 누가 적었는지 없이 이름과 횟수만 남아요.</p>

      <h2>처리 위탁</h2>
      <ul>
        <li>Supabase: 메뉴·재료 목록과 직접 적은 재료 이름의 횟수 저장</li>
        <li>Cloudflare: 웹사이트 전송과 방문 통계(쿠키를 쓰지 않는 Web Analytics)</li>
        <li>Sentry: 오류 기록(개인정보는 넣지 않도록 설정)</li>
      </ul>

      <h2>문의</h2>
      <p>개인정보 관련 문의: <a href="mailto:makshorts.ai@gmail.com">makshorts.ai@gmail.com</a></p>
    </article>
  );
}
