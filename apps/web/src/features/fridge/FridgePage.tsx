import { PlayCard } from './PlayCard';
import { PlanPicks } from '../plan/PlanPicks';
import { useSession } from '../../data/session';
import { CategoryPicker } from '../search/CategoryPicker';
import { QuickSearch } from '../search/QuickSearch';
import { QuizBanner } from '../quiz/QuizBanner';
import { TestBanner } from '../test/TestBanner';
import { VoteBanner } from '../vote/VoteBanner';
import { TonightCard } from '../tonight/TonightCard';
import { WeekSection } from '../week/WeekPage';
import { WithLinks } from '../with/WithLinks';
import { Fridge } from './Fridge';
import { NextBuy } from './NextBuy';
import styles from './fridge.module.css';
import { Pantry } from './Pantry';
import { useFridge } from './useFridge';

function FridgeScreen() {
  const fridge = useFridge();
  return (
    <>
      {/* 오늘 저녁 바로 해결 → 일주일 식단 → 유형 테스트·오늘의 문제·같이 고르기 안내 → 내 냉장고(재료 고르기) → 메뉴 찾기(음식 구분·상황) 순서 */}
      <TonightCard ingredientIds={fridge.ingredientIds} />
      <PlanPicks ingredientIds={fridge.ingredientIds} />
      <PlayCard>
        <TestBanner />
        <QuizBanner />
        <VoteBanner />
      </PlayCard>
      <section className={styles.kitchen} aria-label="냉장고와 재료 고르기">
        <Fridge fridge={fridge} />
        <Pantry fridge={fridge} />
      </section>
      <CategoryPicker fridgeCount={fridge.ingredientIds.length} />
      <NextBuy ingredientIds={fridge.ingredientIds} />
      <WeekSection />
      <WithLinks />
      <QuickSearch names={fridge.display.map((d) => d.name)} />
    </>
  );
}

export function FridgePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <FridgeScreen />;
}
