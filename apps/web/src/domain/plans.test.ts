import { cloneCat } from '../test/catalog';
import { findPlan, planPath, weekPlans } from './plans';

const c = cloneCat();
const plans = weekPlans(c);

test('both plans have seven different dinners, Monday to Sunday', () => {
  expect(plans.map((p) => p.slug)).toEqual(['다이어트-일주일-식단', '자취-일주일-식단']);
  for (const p of plans) {
    expect(p.days.map((d) => d.dayName)).toEqual(['월', '화', '수', '목', '금', '토', '일']);
    expect(new Set(p.days.map((d) => d.dish.id)).size).toBe(7);
    for (const { dish } of p.days) {
      expect(dish.isActive).toBe(true);
      expect(dish.categoryId).not.toBe('snack');
      expect(dish.kcalPerServing).toBeGreaterThanOrEqual(250);
      expect(dish.steps?.length).toBeGreaterThan(0);
    }
    expect(p.totalKcal).toBe(p.days.reduce((s, d) => s + d.dish.kcalPerServing, 0));
    expect(p.avgKcal).toBe(Math.round(p.totalKcal / 7));
  }
});

test('diet plan keeps every dinner at 500kcal or less and says the average in the title', () => {
  const p = findPlan(c, '다이어트-일주일-식단')!;
  expect(p.days.every((d) => d.dish.kcalPerServing <= 500)).toBe(true);
  expect(p.title).toContain(`평균 ${p.avgKcal}kcal`);
});

test('the 자취 plan reuses ingredients so the shopping list stays short, without one ingredient every day', () => {
  const p = findPlan(c, '자취-일주일-식단')!;
  expect(p.days.every((d) => d.dish.keyIngredientIds.length <= 4)).toBe(true);
  const distinct = new Set(p.days.flatMap((d) => d.dish.keyIngredientIds)).size;
  expect(p.shopping.length).toBe(distinct);
  expect(p.shopping.length).toBeLessThan(7 * 3);
  expect(Math.max(...p.shopping.map((x) => x.uses))).toBeLessThanOrEqual(3);
  expect(p.title).toContain(`재료 ${p.shopping.length}가지`);
});

test('shopping list counts uses, leaves out staples and lists meal kits', () => {
  const c2 = cloneCat();
  const first = weekPlans(c2)[1];
  const staple = first.shopping[0].ingredient.id;
  c2.ingredients.find((i) => i.id === staple)!.isStaple = true;
  c2.dishes.find((d) => d.id === first.days[0].dish.id)!.kitUrl = 'https://link.coupang.com/a/k';
  const p = findPlan(c2, first.slug)!;
  expect(p.shopping.some((x) => x.ingredient.id === staple)).toBe(false);
  expect(p.kits.map((d) => d.id)).toEqual([first.days[0].dish.id]);
  expect([...p.shopping].sort((a, b) => b.uses - a.uses)).toEqual(p.shopping);
});

test('the same catalog gives the same plan, and too few dishes gives none', () => {
  expect(weekPlans(cloneCat()).map((p) => p.days.map((d) => d.dish.id))).toEqual(plans.map((p) => p.days.map((d) => d.dish.id)));
  expect(weekPlans({ ...c, dishes: c.dishes.slice(0, 5) })).toEqual([]);
  expect(planPath('자취-일주일-식단')).toBe(`/plan/${encodeURIComponent('자취-일주일-식단')}`);
});
