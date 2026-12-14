import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAdminApi } from './AdminContext';
import type { WeeklyShort } from './adminApi';
import styles from './admin.module.css';

const fileName = (s: WeeklyShort) => `mukpick-week-${s.weekStart}.mp4`;
const weekLabel = (ymd: string) => { const [, m, d] = ymd.split('-').map(Number); return `${m}/${d} 주`; };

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

function ShortCard({ s, autoLoad }: { s: WeeklyShort; autoLoad: boolean }) {
  const api = useAdminApi();
  const [show, setShow] = useState(autoLoad);
  const [error, setError] = useState('');
  const video = useQuery({ queryKey: ['admin', 'shortUrl', s.videoPath], queryFn: () => api.shortUrl(s.videoPath), enabled: show, staleTime: 50 * 60_000 });
  const download = async () => {
    setError('');
    try { window.location.assign(await api.shortUrl(s.videoPath, fileName(s))); } catch { setError('영상 주소를 받지 못했어요.'); }
  };
  return (
    <article className={styles.shortCard} aria-label={`${weekLabel(s.weekStart)} 숏츠`}>
      <div className={styles.shortVideo}>
        {video.data
          ? <video src={video.data} controls playsInline preload="metadata" aria-label={`${weekLabel(s.weekStart)} 영상`} />
          : <button type="button" className={styles.btn} onClick={() => setShow(true)} disabled={show && video.isFetching}>
              {show && video.isFetching ? '불러오는 중' : '영상 보기'}
            </button>}
        {video.isError && <p role="alert" className={styles.msg}>영상을 불러오지 못했어요.</p>}
      </div>
      <div className={styles.shortInfo}>
        <div className={styles.bar}>
          <h3>{weekLabel(s.weekStart)}</h3>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={download}>내려받기</button>
        </div>
        {error && <p role="alert" className={styles.msg}>{error}</p>}
        <ol className={styles.shortDishes}>
          {s.dishes.map((d) => <li key={d.dayName}><b>{d.dayName}</b> {d.name} <span>{d.kcal}kcal</span></li>)}
        </ol>
        <CopyField label="제목" value={s.title} rows={2} />
        <CopyField label="설명" value={s.description} rows={6} />
        <CopyField label="해시태그" value={s.hashtags} rows={2} />
      </div>
    </article>
  );
}

export function ShortsAdmin() {
  const api = useAdminApi();
  const q = useQuery({ queryKey: ['admin', 'weeklyShorts'], queryFn: () => api.weeklyShorts() });
  return (
    <div>
      <h2>매주 숏츠</h2>
      <p className={styles.hint}>관리자 컴퓨터가 매주 월요일 오전 9시에 "이번 주 냉장고 파먹기 메뉴" 영상을 만들어 여기에 올려요.
        영상을 확인한 뒤 내려받아, 아래 제목·설명·해시태그를 복사해 올리면 돼요. 최근 8주치만 남아요.</p>
      {q.isError && <p role="alert" className={styles.msg}>목록을 불러오지 못했어요.</p>}
      {q.data && (q.data.length === 0
        ? <p>아직 만든 영상이 없어요. 컴퓨터가 켜져 있는 월요일 오전 9시 이후에 생겨요.</p>
        : q.data.map((s, i) => <ShortCard key={s.weekStart} s={s} autoLoad={i === 0} />))}
    </div>
  );
}
