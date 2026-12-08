import { useSession } from '../../data/session';
import { CategoryPicker } from '../search/CategoryPicker';
import { WeekSection } from '../week/WeekPage';
import { Fridge } from './Fridge';
import { NextBuy } from './NextBuy';
import styles from './fridge.module.css';
import { Pantry } from './Pantry';
import { useFridge } from './useFridge';

function FridgeScreen() {
  const fridge = useFridge();
  return (
    <>
      <section className={styles.kitchen} aria-label="냉장고와 재료 고르기">
        <Fridge fridge={fridge} />
        <Pantry fridge={fridge} />
      </section>
      <NextBuy ingredientIds={fridge.ingredientIds} />
      <CategoryPicker fridgeCount={fridge.ingredientIds.length} ingredientIds={fridge.ingredientIds} />
      <WeekSection />
    </>
  );
}

export function FridgePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <FridgeScreen />;
}
