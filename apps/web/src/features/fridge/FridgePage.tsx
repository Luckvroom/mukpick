import { useSession } from '../../data/session';
import { DinnerAlert } from '../install/DinnerAlert';
import { InstallCard } from '../install/InstallCard';
import { CategoryPicker } from '../search/CategoryPicker';
import { QuickSearch } from '../search/QuickSearch';
import { TonightCard } from '../tonight/TonightCard';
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
      <TonightCard ingredientIds={fridge.ingredientIds} />
      <section className={styles.kitchen} aria-label="냉장고와 재료 고르기">
        <Fridge fridge={fridge} />
        <Pantry fridge={fridge} />
      </section>
      <InstallCard />
      <DinnerAlert place="home" />
      <NextBuy ingredientIds={fridge.ingredientIds} />
      <CategoryPicker fridgeCount={fridge.ingredientIds.length} />
      <WeekSection />
      <QuickSearch names={fridge.display.map((d) => d.name)} />
    </>
  );
}

export function FridgePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <FridgeScreen />;
}
