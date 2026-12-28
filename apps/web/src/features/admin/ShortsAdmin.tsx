import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAdminApi } from './AdminContext';
import type { DailyShort, ShortCaption, ShortKind, ShortPlatform, WeeklyShort } from './adminApi';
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

/** 숏츠 한 편: 영상, 내려받기, 플랫폼마다 붙여 넣을 제목·설명·해시태그, 고정 댓글 */
interface Short {
  label: string; videoPath: string; fileName: string;
  captions: Partial<Record<ShortPlatform, ShortCaption>> & { youtube: ShortCaption };
  pinned: string | null;
}

const PLATFORMS: { id: ShortPlatform; name: string }[] = [
  { id: 'youtube', name: '유튜브' }, { id: 'naver', name: '네이버 클립' }, { id: 'instagram', name: '인스타그램' },
];
const KIND_NAME: Record<ShortKind, string> = { recipe: '레시피', topbuy: '월 · 활용도 TOP 5', leftover: '화 · 남았다면', type: '목 · 유형 퀴즈' };

/** 플랫폼을 골라 그 플랫폼용 글을 복사한다. 같은 영상을 세 곳에 올린다 */
function Captions({ s }: { s: Short }) {
  const have = PLATFORMS.filter((p) => s.captions[p.id]);
  const [on, setOn] = useState<ShortPlatform>('youtube');
  const cap = s.captions[on] ?? s.captions.youtube;
  return (
    <>
      {have.length > 1 && (
        <div className={styles.tabs} role="group" aria-label="올릴 곳">
          {have.map((p) => (
            <button key={p.id} type="button" className={styles.btn} aria-pressed={on === p.id} onClick={() => setOn(p.id)}>{p.name}</button>
          ))}
        </div>
      )}
      <CopyField label="제목" value={cap.title} rows={2} />
      <CopyField label="설명" value={cap.description} rows={6} />
      <CopyField label="해시태그" value={cap.hashtags} rows={2} />
      {s.pinned && <CopyField label="고정 댓글" value={s.pinned} rows={5} />}
    </>
  );
}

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
        <Captions s={s} />
      </div>
    </article>
  );
}

const fromDaily = (s: DailyShort): Short => ({
  label: `${dayLabel(s.day)} ${s.label}`, videoPath: s.videoPath, fileName: `mukpick-${s.day}.mp4`, captions: s.captions, pinned: s.pinned,
});
const fromWeekly = (s: WeeklyShort): Short => ({
  label: `${md(s.weekStart)} 주`, videoPath: s.videoPath, fileName: `mukpick-week-${s.weekStart}.mp4`,
  captions: { youtube: { title: s.title, description: s.description, hashtags: s.hashtags } }, pinned: null,
});

export function ShortsAdmin() {
  const api = useAdminApi();
  const daily = useQuery({ queryKey: ['admin', 'dailyShorts'], queryFn: () => api.dailyShorts() });
  const weekly = useQuery({ queryKey: ['admin', 'weeklyShorts'], queryFn: () => api.weeklyShorts() });
  return (
    <div>
      <h2>매일 숏츠</h2>
      <p className={styles.hint}>관리자 컴퓨터가 매일 오전 9시부터 영상을 만들어 여기에 올려요. 월요일은 활용도 TOP 5, 화요일은 "○○ 남았다면", 목요일은 냉장고 유형 퀴즈, 나머지 날은 메뉴 하나의 "재료·만드는 법"이에요.
        그 시간에 컴퓨터가 꺼져 있었으면 켜진 뒤 한 시간 안에 만들어요.
        영상을 확인한 뒤 내려받아, 올릴 곳(유튜브·네이버 클립·인스타그램)을 고르고 제목·설명·해시태그를 복사해 올리면 돼요. 고정 댓글이 있으면 올린 뒤 댓글로 달고 고정해 주세요. 최근 14일치만 남아요.</p>
      {daily.isError && <p role="alert" className={styles.msg}>목록을 불러오지 못했어요.</p>}
      {daily.data && (daily.data.length === 0
        ? <p>아직 만든 영상이 없어요. 컴퓨터가 켜져 있는 오전 9시 이후에 생겨요.</p>
        : daily.data.map((s, i) => (
            <ShortCard key={s.day} s={fromDaily(s)} autoLoad={i === 0}>
              <p className={styles.hint}>
                {KIND_NAME[s.kind]}
                {s.dishSlug && <> · 메뉴: <Link to={`/dish/${encodeURIComponent(s.dishSlug)}`}>{s.label}</Link></>}
              </p>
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
