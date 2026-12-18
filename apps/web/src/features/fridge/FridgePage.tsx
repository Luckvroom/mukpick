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
      {/* 오늘 저녁 바로 해결 → 내 냉장고(재료 고르기) → 메뉴 찾기(음식 구분·상황) 순서 */}
      <TonightCard ingredientIds={fridge.ingredientIds} />
      <section className={styles.kitchen} aria-label="냉장고와 재료 고르기">
        <Fridge fridge={fridge} />
        <Pantry fridge={fridge} />
      </section>
      <CategoryPicker fridgeCount={fridge.ingredientIds.length} />
      <NextBuy ingredientIds={fridge.ingredientIds} />
      <InstallCard />
      <DinnerAlert place="home" />
      <WeekSection />
      <QuickSearch names={fridge.display.map((d) => d.name)} />
    </>
  );
}

export function FridgePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <FridgeScreen />;
}
