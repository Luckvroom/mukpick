import { bumpBuyClick, bumpKitClick, type BuyPlace, type KitPlace } from '../../data/stats';
import { useEffect, useState } from 'react';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { buyProgress } from '../../domain/buySeen';
import type { Dish, Ingredient } from '../../domain/types';
import styles from './buy.module.css';
import { markBuySeen, useBuySeen } from './useBuySeen';

/** 다른 사이트로 나간다는 표시(새 탭). 링크 문구가 이미 말하므로 화면 읽기에서는 숨긴다 */
function ExternalIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d="M6 3h7v7M13 3 5.5 10.5M11 9.5V13H3V5h3.5" fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 오늘 이미 쿠팡에서 본 재료 표시(체크) */
function SeenIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d="m3 8.5 3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 재료를 쿠팡에서 사러 가는 링크. 광고 링크라서 검색 엔진에 sponsored 로 알린다.
 *  앱 안의 다른 버튼(남색 테두리)과 한눈에 구분되도록 빨간 바탕 + 바깥 링크 아이콘으로 보여 준다.
 *  누르면 어느 화면(place)에서 눌렸는지 익명으로 센다. 링크가 없는 재료면 아무것도 그리지 않는다 */
// 오늘 이미 본 재료는 흰 바탕 + 체크로 바뀌어, 쿠팡에서 돌아왔을 때 어디까지 봤는지 보인다(다시 눌러 볼 수는 있다)
// named 면 버튼에 재료 이름을 넣는다("쿠팡에서 대파 보기"): 버튼만 따로 보여도 무엇을 사러 가는지 알 수 있게
export function BuyLink({ ingredient, place, compact = false, named = false }: {
  ingredient: Ingredient; place: BuyPlace; compact?: boolean; named?: boolean;
}) {
  const seen = useBuySeen().has(ingredient.id);
  const url = ingredient.buyUrl;
  if (!url) return null;
  return (
    <a className={`${compact ? styles.compact : styles.link}${seen ? ` ${styles.seen}` : ''}`} href={url} target="_blank"
      rel="sponsored noopener noreferrer" aria-label={`${ingredient.name} 쿠팡에서 보기${seen ? ', 오늘 봤어요' : ''}`}
      onClick={() => { bumpBuyClick(ingredient.id, place); markBuySeen(ingredient.id); }}>
      {compact ? '쿠팡' : seen ? '다시 보기' : named ? `쿠팡에서 ${ingredient.name} 보기` : '쿠팡에서 보기'}
      {seen ? <SeenIcon /> : <ExternalIcon />}
    </a>
  );
}

/**
 * 화면 아래에 붙는 '다음 재료' 막대. 목록에서 하나라도 쿠팡에서 본 뒤에만 나타나,
 * 돌아왔을 때 아직 안 본 다음 재료를 한 번에 열 수 있게 한다. 다 보면 '다 봤어요'로 바뀌고 닫을 수 있다.
 * 링크가 있는 재료가 2개 이상인 목록에만 붙인다(하나뿐이면 다음이 없다)
 */
export function NextBuyBar({ ingredients, place }: { ingredients: Ingredient[]; place: BuyPlace }) {
  const seenIds = useBuySeen();
  const [closed, setClosed] = useState(false);
  const linked = ingredients.filter((i) => i.buyUrl);
  const { next, seen, total } = buyProgress(linked, seenIds);
  const shown = !closed && total >= 2 && seen > 0;
  // 막대가 떠 있는 동안 페이지 맨 아래에 여백을 둬서 마지막 버튼이 막대에 가리지 않게 한다
  useEffect(() => {
    if (!shown) return;
    document.documentElement.dataset.nextBuyBar = '1';
    return () => { delete document.documentElement.dataset.nextBuyBar; };
  }, [shown]);
  if (!shown) return null;
  return (
    <>
      <div className={styles.bar} role="region" aria-label="다음에 살 재료">
        <p className={styles.barText}>
          {next
            ? <><span>다음 재료 {seen + 1}/{total}</span><strong>{next.name}</strong></>
            : <><span>장보기 {total}/{total}</span><strong>다 봤어요</strong></>}
        </p>
        {next?.buyUrl && (
          <a className={styles.barBtn} href={next.buyUrl} target="_blank" rel="sponsored noopener noreferrer"
            aria-label={`다음 재료 ${next.name} 쿠팡에서 보기`}
            onClick={() => { bumpBuyClick(next.id, place); markBuySeen(next.id); }}>
            쿠팡에서 보기
            <ExternalIcon />
          </a>
        )}
        <button type="button" className={styles.barClose} aria-label="다음 재료 막대 닫기" onClick={() => setClosed(true)}>
          <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
            <path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </>
  );
}

/** 메뉴의 밀키트를 쿠팡에서 보는 링크. 링크가 없는 메뉴면 아무것도 그리지 않는다 */
export function KitLink({ dish, place, label = '밀키트 보기', className }: { dish: Dish; place: KitPlace; label?: string; className?: string }) {
  const url = dish.kitUrl;
  if (!url) return null;
  return (
    <a className={className ? `${styles.link} ${className}` : styles.link} href={url} target="_blank" rel="sponsored noopener noreferrer"
      aria-label={`${dish.name} 밀키트 쿠팡에서 보기`} onClick={() => bumpKitClick(dish.id, place)}>
      {label}
      <ExternalIcon />
    </a>
  );
}

/** "밀키트로 한 번에" 한 줄(재료를 따로 사는 것과 나란히 보여 준다) */
export function KitOffer({ dish, place }: { dish: Dish; place: KitPlace }) {
  if (!dish.kitUrl) return null;
  return (
    <div className={styles.kit}>
      <p><strong>밀키트로 한 번에</strong><span>재료를 따로 살 필요 없이 {dish.name} 한 끼가 한 상자에</span></p>
      <KitLink dish={dish} place={place} />
    </div>
  );
}

/** 메뉴 화면처럼 재료 링크가 따로 있는 곳에 붙는 밀키트 상자(고지 포함 여부는 부르는 쪽이 정한다) */
export function KitBox({ dish, place, notice = true }: { dish: Dish; place: KitPlace; notice?: boolean }) {
  if (!dish.kitUrl) return null;
  return (
    <div className={styles.missing} role="group" aria-label="밀키트로 사기">
      <KitOffer dish={dish} place={place} />
      {notice && <CoupangNotice />}
    </div>
  );
}

/** 구매 링크가 보이는 구역 아래에 붙는 파트너스 고지 */
export function CoupangNotice() {
  return <p className={styles.notice}>{COUPANG_NOTICE}</p>;
}

/**
 * 쿠팡에 한 번만 다녀오게 하는 버튼: 없는 재료 이름을 모두 복사하고, 아직 안 본 첫 재료의 쿠팡 링크를 연다.
 * 나머지 재료는 쿠팡 안에서 검색해 담으면 되므로 먹픽과 쿠팡을 재료마다 오가지 않아도 된다.
 * 무엇을 하는지 버튼과 안내 글에 그대로 적는다(누르지 않으면 아무 데도 가지 않는다)
 */
export function OneTripLink({ ingredients, place, what = '없는 재료' }: {
  ingredients: Ingredient[]; place: BuyPlace;
  /** 안내 글에서 재료를 부르는 말(식단 장보기는 '살 재료') */
  what?: string;
}) {
  const seenIds = useBuySeen();
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const linked = ingredients.filter((i) => i.buyUrl);
  // 없는 재료가 하나뿐이거나 링크가 하나도 없으면 오갈 일이 없다
  if (ingredients.length < 2 || linked.length === 0) return null;
  const first = buyProgress(linked, seenIds).next ?? linked[0];
  const names = ingredients.map((i) => i.name).join(', ');
  const copy = () => {
    const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    if (!clip) { setCopied('fail'); return; }
    clip.writeText(names).then(() => setCopied('ok'), () => setCopied('fail'));
  };
  return (
    <div className={styles.oneTrip}>
      <div className={styles.oneTripText}>
        <p className={styles.oneTripTitle}>
          {copied === 'ok' ? '목록을 복사했어요' : copied === 'fail' ? '쿠팡에서 찾을 재료' : '쿠팡에 한 번만 다녀오기'}
        </p>
        <p className={styles.oneTripHint} role="status">
          {copied === 'ok' ? <><strong>{names}</strong> · 쿠팡 검색창에서 하나씩 찾아 장바구니에 담으세요.</>
            : copied === 'fail' ? <strong>{names}</strong>
            : <>{what} {ingredients.length}개 이름을 복사하고 {first.name}부터 열어요. 나머지는 쿠팡에서 검색해 담으면 돼요.</>}
        </p>
      </div>
      <a className={styles.oneTripBtn} href={first.buyUrl ?? undefined} target="_blank" rel="sponsored noopener noreferrer"
        aria-label={`재료 ${ingredients.length}개 목록 복사하고 쿠팡에서 ${first.name}부터 보기`}
        onClick={() => { copy(); bumpBuyClick(first.id, place); markBuySeen(first.id); }}>
        목록 복사하고 쿠팡 열기
        <ExternalIcon />
      </a>
    </div>
  );
}

/**
 * '없는 재료 사기' 한 줄: 링크가 있는 재료만 이름 + 쿠팡 버튼으로 늘어놓고, 아래에 파트너스 고지를 붙인다.
 * kit 에 밀키트 링크가 있는 메뉴를 주면 "밀키트로 한 번에 / 재료 따로 사기" 두 가지를 함께 보여 준다.
 * 링크 있는 재료도 밀키트도 없으면 아무것도 그리지 않는다
 */
export function MissingBuyLinks({ ingredients, place, title = '없는 재료 사기', kit, nextBar = true }: {
  ingredients: Ingredient[]; place: BuyPlace; title?: string; kit?: Dish;
  /** 화면 아래 '다음 재료' 막대를 붙일지(요리 모드처럼 화면을 덮는 곳에서는 끈다) */
  nextBar?: boolean;
}) {
  const linked = ingredients.filter((i) => i.buyUrl);
  const kitPlace = KIT_PLACES.has(place) ? place as KitPlace : null;
  const showKit = !!(kit?.kitUrl && kitPlace);
  if (linked.length === 0 && !showKit) return null;
  return (
    <div className={styles.missing} role="group" aria-label={title}>
      <p className={styles.missingTitle}>{title}</p>
      {showKit && kit && kitPlace && <KitOffer dish={kit} place={kitPlace} />}
      {linked.length > 0 && (
        <>
          {showKit && <p className={styles.separate}>재료 따로 사기</p>}
          <OneTripLink ingredients={ingredients} place={place} />
          {ingredients.length >= 2 && <p className={styles.oneByOne}>하나씩 보기</p>}
          <ul>
            {linked.map((i) => <li key={i.id}>{i.name}<BuyLink compact ingredient={i} place={place} /></li>)}
          </ul>
        </>
      )}
      <CoupangNotice />
      {nextBar && <NextBuyBar ingredients={linked} place={place} />}
    </div>
  );
}

const KIT_PLACES = new Set<string>(['dish', 'cook', 'cup', 'today', 'plan', 'quiz', 'vote']);
