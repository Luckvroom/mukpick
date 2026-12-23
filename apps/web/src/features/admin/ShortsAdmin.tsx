import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAdminApi } from './AdminContext';
import type { DailyShort, WeeklyShort } from './adminApi';
import styles from './admin.module.css';

const md = (ymd: string) => { const [, m, d] = ymd.split('-').map(Number); return `${m}/${d}`; };
const WEEKDAY = '일월화수목금토';
const dayLabel = (ymd: string) => `${md(ymd)}(${WEEKDAY[new Date(`${ymd}T00:00:00Z`).getUTCDay()]})`;

function CopyField({ label, value, rows }: { label: string; value: string; rows: number }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { setDone(false); }
  };
  return (
    <div className={styles.copyField}>
      <div className={styles.copyHead}>
        <span>{label}</span>
        <button type="button" className={styles.btn} onClick={copy} aria-label={`${label} 복사`}>{done ? '복사했어요' : '복사'}</button>
      </div>
      <textarea readOnly rows={rows} value={value} aria-label={label} />
    </div>
  );
}

/** 숏츠 한 편: 영상, 내려받기, 올릴 때 붙여 넣을 제목·설명·해시태그 */
interface Short { label: string; videoPath: string; fileName: string; title: string; description: string; hashtags: string }

function ShortCard({ s, autoLoad, children }: { s: Short; autoLoad: boolean; children?: ReactNode }) {
  const api = useAdminApi();
  const [show, setShow] = useState(autoLoad);
  const [error, setError] = useState('');
  const video = useQuery({ queryKey: ['admin', 'shortUrl', s.videoPath], queryFn: () => api.shortUrl(s.videoPath), enabled: show, staleTime: 50 * 60_000 });
  const download = async () => {
    setError('');
    try { window.location.assign(await api.shortUrl(s.videoPath, s.fileName)); } catch { setError('영상 주소를 받지 못했어요.'); }
  };
  return (
    <article className={styles.shortCard} aria-label={`${s.label} 숏츠`}>
      <div className={styles.shortVideo}>
        {video.data
          ? <video src={video.data} controls playsInline preload="metadata" aria-label={`${s.label} 영상`} />
          : <button type="button" className={styles.btn} onClick={() => setShow(true)} disabled={show && video.isFetching}>
              {show && video.isFetching ? '불러오는 중' : '영상 보기'}
            </button>}
        {video.isError && <p role="alert" className={styles.msg}>영상을 불러오지 못했어요.</p>}
      </div>
      <div className={styles.shortInfo}>
        <div className={styles.bar}>
          <h3>{s.label}</h3>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={download}>내려받기</button>
        </div>
        {error && <p role="alert" className={styles.msg}>{error}</p>}
        {children}
        <CopyField label="제목" value={s.title} rows={2} />
        <CopyField label="설명" value={s.description} rows={6} />
        <CopyField label="해시태그" value={s.hashtags} rows={2} />
      </div>
    </article>
  );
}

const fromDaily = (s: DailyShort): Short => ({
  label: `${dayLabel(s.day)} ${s.dishName}`, videoPath: s.videoPath,
  fileName: `mukpick-${s.day}.mp4`,
  title: s.title, description: s.description, hashtags: s.hashtags,
});
const fromWeekly = (s: WeeklyShort): Short => ({
  label: `${md(s.weekStart)} 주`, videoPath: s.videoPath, fileName: `mukpick-week-${s.weekStart}.mp4`,
  title: s.title, description: s.description, hashtags: s.hashtags,
});

export function ShortsAdmin() {
  const api = useAdminApi();
  const daily = useQuery({ queryKey: ['admin', 'dailyShorts'], queryFn: () => api.dailyShorts() });
  const weekly = useQuery({ queryKey: ['admin', 'weeklyShorts'], queryFn: () => api.weeklyShorts() });
  return (
    <div>
      <h2>매일 숏츠</h2>
      <p className={styles.hint}>관리자 컴퓨터가 매일 오전 9시부터 메뉴 하나의 "재료·만드는 법" 영상을 만들어 여기에 올려요.
        그 시간에 컴퓨터가 꺼져 있었으면 켜진 뒤 한 시간 안에 만들어요.
        영상을 확인한 뒤 내려받아, 아래 제목·설명·해시태그를 복사해 올리면 돼요. 최근 14일치만 남아요.</p>
      {daily.isError && <p role="alert" className={styles.msg}>목록을 불러오지 못했어요.</p>}
      {daily.data && (daily.data.length === 0
        ? <p>아직 만든 영상이 없어요. 컴퓨터가 켜져 있는 오전 9시 이후에 생겨요.</p>
        : daily.data.map((s, i) => (
            <ShortCard key={s.day} s={fromDaily(s)} autoLoad={i === 0}>
              <p className={styles.hint}>메뉴: <Link to={`/dish/${encodeURIComponent(s.dishSlug)}`}>{s.dishName}</Link></p>
            </ShortCard>
          )))}
      {!!weekly.data?.length && (
        <section aria-label="지난 매주 숏츠">
          <h2>지난 매주 숏츠</h2>
          {weekly.data.map((s) => (
            <ShortCard key={s.weekStart} s={fromWeekly(s)} autoLoad={false}>
              <ol className={styles.shortDishes}>
                {s.dishes.map((d) => <li key={d.dayName}><b>{d.dayName}</b> {d.name} <span>{d.kcal}kcal</span></li>)}
              </ol>
            </ShortCard>
          ))}
        </section>
      )}
    </div>
  );
}
