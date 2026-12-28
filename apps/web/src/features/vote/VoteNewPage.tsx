import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { usePollApi } from '../../data/polls';
import { matchDishes } from '../../domain/match';
import { MAX_OPTIONS, MAX_QUESTION, MIN_OPTIONS, QUESTIONS, votePath } from '../../domain/poll';
import type { Dish } from '../../domain/types';
import { useFridge } from '../fridge/useFridge';
import styles from './vote.module.css';

const FROM_FRIDGE = 8;

/**
 * 같이 고르기 투표 만들기(/vote). 질문을 고르고 메뉴를 2~4개 누른 뒤 링크를 만든다.
 * 냉장고로 만들 수 있는 메뉴를 먼저 보여 주고, 나머지는 음식 구분별로 고른다. ?d=<메뉴 slug> 로 오면 그 메뉴를 넣어 둔다
 */
export function VoteNewPage() {
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const api = usePollApi();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const active = useMemo(() => catalog.dishes.filter((d) => d.isActive), [catalog]);
  const byId = useMemo(() => new Map(active.map((d) => [d.id, d])), [active]);
  const [picked, setPicked] = useState<string[]>(() => {
    const d = active.find((x) => x.slug === params.get('d'));
    return d ? [d.id] : [];
  });
  const [question, setQuestion] = useState(QUESTIONS[0]);
  // 한식을 먼저 연다(가장 많이 고르는 구분)
  const [cat, setCat] = useState(() => (catalog.categories.find((c) => c.id === 'korean') ?? catalog.categories[0])?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const ready = useMemo(() => fridge.ingredientIds.length === 0 ? [] :
    matchDishes(catalog, fridge.ingredientIds, catalog.categories.map((c) => c.id)).slice(0, FROM_FRIDGE).map((m) => m.dish), [catalog, fridge.ingredientIds]);
  const full = picked.length >= MAX_OPTIONS;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_OPTIONS ? p : [...p, id]));
  const q = question.trim();
  const canMake = picked.length >= MIN_OPTIONS && q.length > 0 && !busy;

  const make = async () => {
    setBusy(true);
    setMsg('');
    try {
      const id = await api.create(q, picked);
      navigate(votePath(id), { state: { created: true } });
    } catch {
      setMsg('링크를 만들지 못했어요. 잠시 뒤에 다시 눌러 주세요.');
      setBusy(false);
    }
  };

  const chip = (d: Dish) => {
    const on = picked.includes(d.id);
    return (
      <button key={d.id} type="button" className={styles.chip} aria-pressed={on} disabled={!on && full} onClick={() => toggle(d.id)}>{d.name}</button>
    );
  };

  return (
    <article className={styles.page}>
      <p className={styles.kicker}>같이 고르기</p>
      <h1>메뉴 투표 링크 만들기</h1>
      <p className={styles.lead}>메뉴를 {MIN_OPTIONS}~{MAX_OPTIONS}개 고르고 링크를 보내면, 가족·연인·룸메이트가 가입 없이 눌러서 투표해요.</p>

      <section className={styles.block} aria-label="질문">
        <h2>질문</h2>
        <div className={styles.chips}>
          {QUESTIONS.map((x) => <button key={x} type="button" className={styles.chip} aria-pressed={question === x} onClick={() => setQuestion(x)}>{x}</button>)}
        </div>
        <label className={styles.ask}>
          <span>직접 쓰기</span>
          <input value={question} maxLength={MAX_QUESTION} onChange={(e) => setQuestion(e.target.value)} />
        </label>
      </section>

      <section className={styles.block} aria-label="고른 메뉴">
        <h2>고른 메뉴 <span>{picked.length}/{MAX_OPTIONS}</span></h2>
        {picked.length === 0
          ? <p className={styles.empty}>아래에서 메뉴를 눌러 주세요.</p>
          : <ul className={styles.picked}>
              {picked.map((id) => byId.get(id)).filter((d): d is Dish => !!d).map((d) => (
                <li key={d.id}>{d.name}<button type="button" aria-label={`${d.name} 빼기`} onClick={() => toggle(d.id)}>×</button></li>
              ))}
            </ul>}
        {full && <p className={styles.empty}>{MAX_OPTIONS}개까지 고를 수 있어요. 바꾸려면 하나를 빼 주세요.</p>}
      </section>

      {ready.length > 0 && (
        <section className={styles.block} aria-label="내 냉장고로 만들 수 있는 메뉴">
          <h2>내 냉장고로 만들 수 있는 메뉴</h2>
          <div className={styles.chips}>{ready.map(chip)}</div>
        </section>
      )}

      <section className={styles.block} aria-label="음식 구분별 메뉴">
        <h2>음식 구분별 메뉴</h2>
        <div className={styles.tabs} role="group" aria-label="음식 구분">
          {catalog.categories.map((c) => <button key={c.id} type="button" className={styles.tab} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</button>)}
        </div>
        <div className={styles.chips}>{active.filter((d) => d.categoryId === cat).map(chip)}</div>
      </section>

      <div className={styles.bar}>
        <button type="button" className={styles.cta} disabled={!canMake} onClick={make}>
          {picked.length < MIN_OPTIONS ? `메뉴를 ${MIN_OPTIONS - picked.length}개 더 골라 주세요` : busy ? '만드는 중…' : `투표 링크 만들기 (${picked.length}개)`}
        </button>
        {msg && <p role="alert" className={styles.err}>{msg}</p>}
      </div>
    </article>
  );
}
