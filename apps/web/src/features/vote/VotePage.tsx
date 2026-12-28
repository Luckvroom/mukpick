import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { usePollApi, voterId } from '../../data/polls';
import { isPollId, pollShareText, tally, totalVotes, VOTE_PATH, votePath, type Poll } from '../../domain/poll';
import { Shape } from '../../shapes/Shape';
import { MissingBuyLinks } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import { shareLink } from '../share/shareLink';
import styles from './vote.module.css';

/** 열려 있는 동안 이만큼마다 다시 읽어 다른 사람의 표를 보여 준다 */
const REFRESH_MS = 5000;

const closesIn = (p: Poll) => {
  const h = Math.max(0, Math.round((Date.parse(p.closesAt) - Date.now()) / 3600000));
  return h >= 24 ? `${Math.round(h / 24)}일 뒤 마감` : h >= 1 ? `${h}시간 뒤 마감` : '곧 마감';
};

/**
 * 같이 고르기 투표(/vote/<id>). 메뉴를 누르면 투표되고 결과가 보인다(투표 전에는 다른 사람 표를 가린다).
 * 다시 누르면 바꿀 수 있다. 1등 메뉴는 만드는 법과 없는 재료 사기로 이어진다
 */
export function VotePage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const created = (location.state as { created?: boolean } | null)?.created === true;
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const api = usePollApi();
  const qc = useQueryClient();
  const [voter] = useState(() => voterId());
  const [msg, setMsg] = useState('');
  const key = ['poll', id];
  const poll = useQuery({
    queryKey: key, enabled: isPollId(id), queryFn: () => api.get(id, voter),
    refetchInterval: (q) => (q.state.data && !q.state.data.closed ? REFRESH_MS : false),
  });
  const vote = useMutation({
    mutationFn: (dishId: string) => api.vote(id, voter, dishId),
    onSuccess: (p) => { if (p) qc.setQueryData(key, p); },
    onError: () => setMsg('투표하지 못했어요. 잠시 뒤에 다시 눌러 주세요.'),
  });
  const dishes = useMemo(() => new Map(catalog.dishes.map((d) => [d.id, d])), [catalog]);
  const ing = useMemo(() => new Map(catalog.ingredients.map((i) => [i.id, i])), [catalog]);

  if (!isPollId(id) || (poll.isSuccess && !poll.data)) {
    return (
      <section className={styles.page}>
        <h1>투표를 찾을 수 없어요</h1>
        <p className={styles.lead}>링크가 잘렸거나 오래되어 지워졌을 수 있어요.</p>
        <Link className={styles.cta} to={VOTE_PATH}>새 투표 만들기</Link>
      </section>
    );
  }
  if (poll.isError) return <section className={styles.page}><p role="alert">투표를 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.</p></section>;
  if (!poll.data) return <p>불러오는 중</p>;

  const p = poll.data;
  const rows = tally(p, dishes);
  const total = totalVotes(p);
  const show = !!p.mine || p.closed;
  const leaders = rows.filter((r) => r.leader);
  const top = leaders.length === 1 ? leaders[0].dish : null;
  const have = new Set(fridge.ingredientIds);
  const share = async () => setMsg(await shareLink({
    title: `${p.question} | 먹픽`, text: pollShareText(p.question, rows.map((r) => r.dish.name)), url: `${window.location.origin}${votePath(p.id)}`,
  }));

  return (
    <article className={styles.page}>
      <p className={styles.kicker}>같이 고르기 · {p.closed ? '투표 끝' : closesIn(p)}</p>
      <h1>{p.question}</h1>
      <p className={styles.lead}>
        {p.closed ? `투표가 끝났어요. ${total}명이 투표했어요.`
          : p.mine ? `${total}명 투표했어요. 다른 메뉴를 누르면 바꿀 수 있어요.`
          : '먹고 싶은 메뉴를 눌러 주세요. 누르면 결과가 보여요.'}
      </p>

      {created && (
        <div className={styles.created}>
          <p><strong>투표 링크를 만들었어요!</strong> 같이 먹을 사람에게 보내 주세요.</p>
        </div>
      )}

      <ul className={styles.options} aria-label="메뉴">
        {rows.map((r) => (
          <li key={r.dish.id}>
            <button type="button" className={styles.option} aria-pressed={r.mine} disabled={p.closed || vote.isPending}
              onClick={() => vote.mutate(r.dish.id)}>
              {show && <span className={styles.fill} style={{ width: `${r.pct}%` }} aria-hidden="true" />}
              <span className={styles.optName}>
                {r.dish.name}
                {r.mine && <small className={styles.mine}>내 선택</small>}
                {show && r.leader && <small className={styles.lead1}>1등</small>}
              </span>
              <span className={styles.optIngs} aria-hidden="true">
                {r.dish.keyIngredientIds.slice(0, 5).map((iid) => { const i = ing.get(iid); return i ? <Shape key={iid} kind={i.shape} color={i.color} size={18} /> : null; })}
              </span>
              {show && <span className={styles.optCount}>{r.votes}표 · {r.pct}%</span>}
            </button>
          </li>
        ))}
      </ul>

      <div className={styles.actions}>
        <button type="button" className={created ? styles.cta : styles.plainBtn} onClick={share}>투표 링크 보내기</button>
        <Link className={styles.plain} to={VOTE_PATH}>새 투표 만들기</Link>
        <p role="status" className={styles.msg}>{msg}</p>
      </div>

      {show && top && (
        <section className={styles.winner} aria-label={p.closed ? '결정된 메뉴' : '지금 1등'}>
          <h2>{p.closed ? '결정!' : '지금 1등'} {top.name}</h2>
          <Link className={styles.plain} to={`/dish/${encodeURIComponent(top.slug)}`}>{top.name} 만드는 법 보기</Link>
          <MissingBuyLinks place="vote" kit={top} title={`${top.name}에 없는 재료 사기`}
            ingredients={top.keyIngredientIds.filter((iid) => !have.has(iid)).map((iid) => ing.get(iid)).filter((i) => !!i)} />
        </section>
      )}
      {show && !top && leaders.length > 1 && <p className={styles.tie}>{leaders.map((r) => r.dish.name).join(', ')} 동점이에요!</p>}
    </article>
  );
}
