import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { fridgeType, testGroups, testResultPath } from '../../domain/fridgeType';
import { Shape } from '../../shapes/Shape';
import { useFridge } from '../fridge/useFridge';
import styles from './test.module.css';

/**
 * 냉장고 유형 테스트(/test). 냉장고에 있는 재료를 누르고 "결과 보기"를 누르면 유형 결과로 간다.
 * 내 냉장고에 넣어 둔 재료는 미리 골라 둔다. 고른 재료는 냉장고에 넣지 않는다(결과 화면에서 원하면 넣는다).
 */
function TestScreen() {
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const navigate = useNavigate();
  const groups = testGroups(catalog);
  const pickable = new Set(groups.flatMap((g) => g.ingredients.map((i) => i.id)));
  const [picked, setPicked] = useState<Set<string>>(() => new Set(fridge.ingredientIds.filter((id) => pickable.has(id))));
  const prefilled = fridge.ingredientIds.some((id) => pickable.has(id));

  const toggle = (id: string) => setPicked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const show = () => {
    const ings = groups.flatMap((g) => g.ingredients).filter((i) => picked.has(i.id));
    navigate(testResultPath(fridgeType(ings), ings), { state: { mine: true } });
  };

  return (
    <article className={styles.page}>
      <p className={styles.kicker}>냉장고 유형 테스트</p>
      <h1>내 냉장고는 무슨 유형?</h1>
      <p className={styles.lead}>
        지금 냉장고에 있는 재료를 모두 눌러 주세요. 10초면 끝나요.
        {prefilled && ' 내 냉장고에 넣어 둔 재료는 미리 골라 뒀어요.'}
      </p>
      {groups.map(({ group, ingredients }) => (
        <section key={group.id} className={styles.group} aria-label={group.name}>
          <h2>{group.name}</h2>
          <div className={styles.chips}>
            {ingredients.map((i) => (
              <button key={i.id} type="button" className={styles.chip} aria-pressed={picked.has(i.id)} onClick={() => toggle(i.id)}>
                <Shape kind={i.shape} color={i.color} size={20} />{i.name}
              </button>
            ))}
          </div>
        </section>
      ))}
      <div className={styles.bar}>
        <button type="button" className={styles.cta} onClick={show} disabled={picked.size === 0}>
          {picked.size === 0 ? '재료를 눌러 주세요' : `결과 보기 (${picked.size}개)`}
        </button>
      </div>
    </article>
  );
}

export function FridgeTestPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <TestScreen />;
}
