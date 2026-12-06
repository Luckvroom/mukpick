import { useSession } from '../../data/session';
import { Fridge } from './Fridge';
import styles from './fridge.module.css';
import { Pantry } from './Pantry';
import { useFridge } from './useFridge';

function FridgeScreen() {
  const fridge = useFridge();
  return (
    <section className={styles.kitchen} aria-label="냉장고와 재료 고르기">
      <Fridge fridge={fridge} />
      <Pantry fridge={fridge} />
    </section>
  );
}

export function FridgePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <FridgeScreen />;
}
