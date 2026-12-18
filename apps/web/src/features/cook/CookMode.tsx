import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { clock, stepTimers, type StepTimer } from '../../domain/stepTimers';
import type { Dish, Ingredient } from '../../domain/types';
import { Shape } from '../../shapes/Shape';
import { MissingBuyLinks } from '../buy/BuyLink';
import styles from './cook.module.css';
import { useWakeLock } from './useWakeLock';

interface RunningTimer { id: number; label: string; step: number; endsAt: number; done: boolean }

/** 타이머가 끝났을 때 짧은 소리 세 번. 소리를 낼 수 없는 환경이면 조용히 넘어간다 */
function beep(ctx: AudioContext | null) {
  if (!ctx) return;
  try {
    for (let n = 0; n < 3; n++) {
      const at = ctx.currentTime + n * 0.35;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.3);
    }
  } catch { /* 소리는 덤이다 */ }
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" width="1.1em" height="1.1em" aria-hidden="true" focusable="false">
      <circle cx="10" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10 7.5V11l2.5 1.5M8 2.5h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 요리 모드: 만드는 순서를 큰 글씨로 한 단계씩 보여 준다.
 * 0번은 재료 준비(확인 표시), 그다음이 단계들, 마지막은 완성 화면.
 * 단계 글의 시간("15분")으로 타이머를 켤 수 있고, 다른 단계로 넘어가도 타이머는 계속 돈다.
 */
export function CookMode({ dish, ingredients, have, onClose, now = () => Date.now() }: {
  dish: Dish;
  ingredients: Ingredient[];
  /** 냉장고에 있는 재료(준비 화면에서 미리 확인 표시) */
  have: Set<string>;
  onClose: () => void;
  now?: () => number;
}) {
  const steps = dish.steps ?? [];
  const last = steps.length + 1; // 완성 화면
  const [at, setAt] = useState(0);
  const [checked, setChecked] = useState(() => new Set(ingredients.filter((i) => have.has(i.id)).map((i) => i.id)));
  const [timers, setTimers] = useState<RunningTimer[]>([]);
  const [tick, setTick] = useState(() => now());
  const [announce, setAnnounce] = useState('');
  const audio = useRef<AudioContext | null>(null);
  const nextId = useRef(1);
  const dialog = useRef<HTMLDivElement>(null);
  const awake = useWakeLock(true);

  const go = useCallback((to: number) => setAt(Math.max(0, Math.min(last, to))), [last]);

  // 열리면 대화상자로 초점을 옮기고, 뒤쪽 페이지가 함께 스크롤되지 않게 막는다
  useEffect(() => {
    dialog.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(at + 1);
      else if (e.key === 'ArrowLeft') go(at - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [at, go, onClose]);

  // 도는 타이머가 있을 때만 시계를 돌린다. 남은 시간은 끝나는 시각에서 계산해서, 화면이 잠깐 멈춰도 어긋나지 않는다
  const running = timers.some((t) => !t.done);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick(now()), 250);
    return () => window.clearInterval(id);
  }, [running, now]);

  useEffect(() => {
    const finished = timers.filter((t) => !t.done && t.endsAt <= tick);
    if (finished.length === 0) return;
    setTimers((xs) => xs.map((t) => (finished.some((f) => f.id === t.id) ? { ...t, done: true } : t)));
    setAnnounce(`${finished.map((t) => t.label).join(', ')} 타이머가 끝났어요`);
    beep(audio.current);
    try { navigator.vibrate?.([300, 150, 300]); } catch { /* 진동은 덤이다 */ }
  }, [tick, timers]);

  const start = (t: StepTimer) => {
    // 소리는 사용자가 누른 순간에 준비해야 휴대폰 브라우저가 막지 않는다
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!audio.current && Ctx) audio.current = new Ctx();
      void audio.current?.resume();
    } catch { /* 소리 없이도 타이머는 돈다 */ }
    const t0 = now();
    setTick(t0);
    setTimers((xs) => [...xs, { id: nextId.current++, label: t.label, step: at, endsAt: t0 + t.seconds * 1000, done: false }]);
    setAnnounce(`${t.label} 타이머를 시작했어요`);
  };
  const stop = (id: number) => setTimers((xs) => xs.filter((t) => t.id !== id));

  useEffect(() => () => { void audio.current?.close().catch(() => undefined); }, []);

  const toggle = (id: string) => setChecked((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const stepNo = at >= 1 && at <= steps.length ? at : null;
  const progress = Math.round((at / last) * 100);

  return (
    <div ref={dialog} className={styles.cook} role="dialog" aria-modal="true" aria-label={`${dish.name} 요리 모드`} tabIndex={-1}>
      <header className={styles.top}>
        <div className={styles.title}>
          <strong>{dish.name}</strong>
          <span>{at === 0 ? '재료 준비' : stepNo ? `${stepNo} / ${steps.length}단계` : '완성'}</span>
        </div>
        <button type="button" className={styles.close} onClick={onClose}>닫기</button>
      </header>
      <div className={styles.bar} role="progressbar" aria-label="진행" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span style={{ width: `${progress}%` }} />
      </div>

      {timers.length > 0 && (
        <ul className={styles.timers} aria-label="타이머">
          {timers.map((t) => (
            <li key={t.id} className={t.done ? styles.timerDone : undefined}>
              <ClockIcon />
              <span className={styles.timerLabel}>{t.step}단계 {t.label}</span>
              <strong className={styles.timerLeft}>{t.done ? '끝!' : clock((t.endsAt - tick) / 1000)}</strong>
              <button type="button" onClick={() => stop(t.id)} aria-label={`${t.step}단계 ${t.label} 타이머 ${t.done ? '지우기' : '멈추기'}`}>
                {t.done ? '확인' : '멈추기'}
              </button>
            </li>
          ))}
        </ul>
      )}

      <main className={styles.body} key={at}>
        {at === 0 && (
          <>
            <h2 className={styles.kicker}>재료 준비</h2>
            <p className={styles.hint}>준비한 재료를 눌러 확인해요. 냉장고에 있는 재료는 미리 표시했어요.</p>
            <ul className={styles.checklist} aria-label="재료">
              {ingredients.map((i) => (
                <li key={i.id}>
                  <button type="button" aria-pressed={checked.has(i.id)} onClick={() => toggle(i.id)}>
                    <Shape kind={i.shape} color={i.color} size={30} />
                    <span>{i.name}</span>
                    <span className={styles.tick} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {dish.amounts && dish.amounts.length > 0 && (
              <>
                <h3 className={styles.amountsTitle}>2인분 분량</h3>
                <ul className={styles.amounts} aria-label="2인분 재료 분량">
                  {dish.amounts.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </>
            )}
            <MissingBuyLinks place="cook" nextBar={false} kit={dish} ingredients={ingredients.filter((i) => !checked.has(i.id))} title="준비 안 된 재료 사기" />
          </>
        )}
        {stepNo && (
          <>
            <h2 className={styles.kicker}>{stepNo}단계</h2>
            <p className={styles.step}>{steps[stepNo - 1]}</p>
            {stepTimers(steps[stepNo - 1]).length > 0 && (
              <div className={styles.timerButtons}>
                {stepTimers(steps[stepNo - 1]).map((t) => (
                  <button key={t.label} type="button" onClick={() => start(t)}><ClockIcon />{t.label} 타이머</button>
                ))}
              </div>
            )}
          </>
        )}
        {at === last && (
          <div className={styles.done}>
            <h2>다 됐어요!</h2>
            <p>맛있게 드세요. {dish.name} 1인분 약 {dish.kcalPerServing}kcal예요.</p>
            <div className={styles.doneActions}>
              <button type="button" className={styles.primary} onClick={onClose}>레시피로 돌아가기</button>
              <Link className={styles.plain} to="/shopping">이번 주 장보기 목록 보기</Link>
            </div>
          </div>
        )}
      </main>

      <nav className={styles.nav} aria-label="단계 이동">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0}>이전</button>
        {at < last && (
          <button type="button" className={styles.primary} onClick={() => go(at + 1)}>
            {at === 0 ? '요리 시작' : at === steps.length ? '완성' : '다음 단계'}
          </button>
        )}
      </nav>

      <p className={styles.status} role="status" aria-live="polite">
        <span className={styles.sr}>{announce}</span>
        {awake && <span className={styles.awake}>요리하는 동안 화면이 꺼지지 않아요</span>}
      </p>
    </div>
  );
}
