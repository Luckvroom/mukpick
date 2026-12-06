import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';

export function ErrorBoundary() {
  const err = useRouteError();
  const notFound = isRouteErrorResponse(err) && err.status === 404;
  return (
    <main style={{ maxWidth: 640, margin: '60px auto', padding: '0 20px' }}>
      <h1>{notFound ? '찾는 페이지가 없어요' : '화면을 그리다 문제가 생겼어요'}</h1>
      <p>{notFound ? '주소를 다시 확인해 주세요.' : '새로고침해도 계속되면 잠시 뒤에 다시 들어와 주세요.'}</p>
      <Link to="/">냉장고로 돌아가기</Link>
    </main>
  );
}
