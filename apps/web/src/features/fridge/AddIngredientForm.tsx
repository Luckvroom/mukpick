import { useId, useState, type FormEvent } from 'react';
import { useCatalog } from '../../data/catalog';
import { MAX_CUSTOM_NAME } from '../../domain/aliases';
import styles from './fridge.module.css';
import type { AddResult, FridgeApi } from './useFridge';

function message(r: AddResult, kcal: (id: string) => number | null): { text: string; ok: boolean } {
  switch (r.kind) {
    case 'invalid': return { text: r.reason === 'empty' ? '재료 이름을 입력해 주세요.' : `재료 이름은 ${MAX_CUSTOM_NAME}자까지 쓸 수 있어요.`, ok: false };
    case 'duplicate': return { text: `${r.name}은(는) 이미 냉장고에 있어요.`, ok: false };
    case 'custom': return { text: `${r.name}을(를) 넣었어요. 목록에 없는 재료라 반찬통 모양으로 보이고 칼로리 정보는 없어요.`, ok: true };
    case 'known': {
      const k = kcal(r.ingredientId);
      return { text: `${r.name}을(를) 넣었어요.${k != null ? ` 100g당 약 ${k}kcal예요.` : ''}`, ok: true };
    }
  }
}

export function AddIngredientForm({ fridge, onAdded }: { fridge: FridgeApi; onAdded?: (r: AddResult) => void }) {
  const { catalog } = useCatalog();
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const listId = useId();
  const inputId = useId();
  const kcal = (id: string) => catalog.ingredients.find((i) => i.id === id)?.kcalPer100g ?? null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = fridge.addByName(value);
    setMsg(message(r, kcal));
    if (r.kind === 'known' || r.kind === 'custom') { setValue(''); onAdded?.(r); }
  };

  const options = [...catalog.ingredients.filter((i) => i.isActive).map((i) => i.name), ...Object.keys(catalog.aliases)];
  return (
    <>
      <form className={styles.addForm} onSubmit={submit} autoComplete="off">
        <label htmlFor={inputId} className="sr-only">재료 이름</label>
        <input id={inputId} list={listId} value={value} onChange={(e) => setValue(e.target.value)} placeholder="재료 이름 입력 (예: 두부)" />
        <datalist id={listId}>{options.map((o) => <option key={o} value={o} />)}</datalist>
        <button type="submit">넣기</button>
      </form>
      <p className={`${styles.formMsg} ${msg?.ok ? styles.ok : ''}`} role="status">{msg?.text}</p>
    </>
  );
}
