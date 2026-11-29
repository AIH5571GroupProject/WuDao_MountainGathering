import { arenaExperiences } from './experiences/registry';
import { ExperiencePortal } from './experiences/ExperiencePortal';
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { MountainArenaId as ArenaId } from './mountain/model';
import { dispatchAudioIntent, mountainArenas, type CameraCommand, type Phase, type Quality } from './mountain/model';

import { KendoPreparation } from './mountain/KendoPreparation';
import { kendoShots } from './mountain/kendoShots';
import { MountainEntrance } from './mountain/MountainEntrance';
import { TrainingPreparation } from './mountain/TrainingPreparation';
import { isTrainingFilm, trainingFilms } from './mountain/trainingFilm';
import { chapterGuides } from './mountain/chapterGuides';
import { WingbronePortal } from './mountain/WingbronePortal';
import { ExplorerCursor } from './mountain/ExplorerCursor';
import { EditorialIndexOverlay } from './mountain/EditorialIndexOverlay';

const MountainWorld = lazy(() => import('./mountain/MountainWorld'));

class SceneBoundary extends Component<{ children: ReactNode; onError: (message: string) => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { this.props.onError(error.message); }
  render() { return this.state.failed ? null : this.props.children; }
}

function readVisits(): ArenaId[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('wudao:mountain-visits:v1') ?? '[]');
    return Array.isArray(value) ? [...new Set(value.filter((id): id is ArenaId => mountainArenas.some((a) => a.id === id)))] : [];
  } catch { return []; }
}

const CHAPTER_NUMERALS = ['壹', '貳', '參'] as const;

export default function MountainApp() {
  const [language, setLanguage] = useState<'zh' | 'en'>('zh');
  const tx = (zh: string, en: string) => (language === 'zh' ? zh : en);
  const [phase, setPhase] = useState<Phase>('welcome');
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  const [indexOpen, setIndexOpen] = useState(false);
  const [activeId, setActiveId] = useState<ArenaId | null>(null);
  const [hovered, setHovered] = useState<ArenaId | null>(null);
  const [visits, setVisits] = useState<ArenaId[]>(readVisits);
  const [quality, setQuality] = useState<Quality>('balanced');
  const [calm, setCalm] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [kendoShot, setKendoShot] = useState(0);
  const [kendoPaused, setKendoPaused] = useState(calm);
  const [filmShot, setFilmShot] = useState(0);
  const [filmReadyShot, setFilmReadyShot] = useState(0);
  const [filmPaused, setFilmPaused] = useState(calm);
  const restoreFilmFocus = useRef(false);
  const [sparring, setSparring] = useState(true);
  const [help, setHelp] = useState(false);
  const sound = false;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [command, setCommand] = useState<CameraCommand>({ kind: 'reset', sequence: 0 });
  const hoverRef = useRef<ArenaId | null>(null);
  const intentRef = useRef<ArenaId | null>(null);
  const arena = mountainArenas.find((a) => a.id === activeId) ?? null;
  const hoveredArena = mountainArenas.find((a) => a.id === hovered) ?? null;
  const featuredArena = hoveredArena ?? mountainArenas.find((a) => !visits.includes(a.id)) ?? mountainArenas[1];
  const experience = activeId && activeId !== 'kendo' ? arenaExperiences[activeId] : null;
  const guide = activeId && activeId in chapterGuides ? chapterGuides[activeId as keyof typeof chapterGuides] : null;

  useEffect(() => { document.documentElement.lang = language === 'zh' ? 'zh-Hant' : 'en'; }, [language]);

  const pageIntent = useRef<'details' | 'game'>('details');
  const kendoPreparation = phase === 'details' && activeId === 'kendo';
  const filmId = isTrainingFilm(activeId) ? activeId : null;
  const filmPreparation = phase === 'details' && filmId !== null && !guideOpen;
  const filmTransition = filmId !== null && phase === 'opening';
  const filmSettled = filmReadyShot === filmShot || Boolean(error);
  const atEntrance = phase === 'welcome' || phase === 'arrival';
  const inFramelessFilm = kendoPreparation || filmPreparation;
  const inEditorialDetail = phase === 'details' && Boolean(arena) && !kendoPreparation && !filmPreparation;

  const begin = () => {
    if (phase !== 'welcome') return;
    if (error) { setPhase('overview'); return; }
    if (!ready) return;
    setPhase('arrival'); setProgress(0); setCommand((v) => ({ kind: 'begin', sequence: v.sequence + 1 }));
  };
  const switchLanguage = () => setLanguage((value) => (value === 'zh' ? 'en' : 'zh'));
  const atStage = phase === 'arena' || phase === 'details';
  const travelling = ['approach', 'returning', 'opening', 'closing'].includes(phase);
  const hasError = Boolean(error);

  const onReady = useCallback(() => { setReady(true); setError(''); }, []);
  const onError = useCallback((message: string) => { setError(message); setReady(false); }, []);
  const onHover = useCallback((id: ArenaId | null) => {
    if (hoverRef.current === id) return;
    hoverRef.current = id; setHovered(id);
    if (id) dispatchAudioIntent({ kind: 'near', arenaId: id, enabled: sound });
  }, [sound]);

  const enter = useCallback((id: ArenaId) => {
    if (!mountainArenas.some((a) => a.id === id)) return;
    setGuideOpen(false);
    setGuideStep(0);
    setIndexOpen(false);
    if (id === 'kendo' && intentRef.current !== 'kendo') { setKendoShot(0); setKendoPaused(calm); }
    if (isTrainingFilm(id)) { setFilmShot(0); setFilmReadyShot(0); setFilmPaused(calm); restoreFilmFocus.current = false; }
    intentRef.current = id; setActiveId(id); setHovered(null); setHelp(false); setProgress(0); setSparring(true);
    if (hasError) { setPhase('details'); return; }
    setPhase('approach'); setCommand((v) => ({ kind: 'enter', id, sequence: v.sequence + 1 }));
  }, [hasError, calm]);

  const arrive = useCallback((id: ArenaId) => {
    if (intentRef.current !== id) return;
    setPhase(id === 'kendo' || isTrainingFilm(id) ? 'details' : 'arena'); setProgress(1);
    setVisits((value) => {
      const next = value.includes(id) ? value : [...value, id];
      try { localStorage.setItem('wudao:mountain-visits:v1', JSON.stringify(next)); } catch { /* Storage is optional. */ }
      return next;
    });
    dispatchAudioIntent({ kind: 'enter', arenaId: id, enabled: sound });
  }, [sound]);

  const returnToMountain = useCallback((reset = false) => {
    dispatchAudioIntent({ kind: 'leave', arenaId: intentRef.current ?? undefined, enabled: sound });
    intentRef.current = null; setHelp(false); setIndexOpen(false); setGuideOpen(false); setProgress(0); setHovered(null);
    if (hasError) { setPhase('overview'); setActiveId(null); return; }
    setPhase('returning'); setCommand((v) => ({ kind: reset ? 'reset' : 'return', sequence: v.sequence + 1 }));
  }, [hasError, sound]);

  const openChapter = useCallback((destination: 'details' | 'game' = 'details') => {
    pageIntent.current = destination; setHelp(false); setIndexOpen(false); setProgress(0);
    if (hasError) { setPhase(destination); return; }
    setPhase('opening'); setCommand((v) => ({ kind: 'chapter', sequence: v.sequence + 1 }));
  }, [hasError]);

  const chapterReady = useCallback(() => { setPhase(pageIntent.current); setProgress(1); }, []);
  const encounterReady = useCallback(() => setPhase('arena'), []);
  const closeChapter = useCallback(() => {
    if (hasError) { setPhase('overview'); setActiveId(null); return; }
    setPhase('closing'); setProgress(0); setCommand((v) => ({ kind: 'encounter', sequence: v.sequence + 1 }));
  }, [hasError]);
  const closeGame = useCallback(() => {
    if (isTrainingFilm(intentRef.current)) restoreFilmFocus.current = true;
    openChapter('details');
  }, [openChapter]);
  const overview = useCallback(() => { setPhase('overview'); setActiveId(null); setProgress(0); }, []);
  const pullBack = useCallback(() => returnToMountain(), [returnToMountain]);
  const toggleSparring = useCallback(() => setSparring((value) => !value), []);
  const zoom = (direction: number) => setCommand((v) => ({ kind: 'zoom', direction, sequence: v.sequence + 1 }));

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (phase === 'welcome' || phase === 'arrival') return;
      if ((event.target as HTMLElement)?.matches?.('input, textarea, select')) return;
      if (event.key === 'Escape') {
        if (indexOpen) setIndexOpen(false);
        else if (help) setHelp(false);
        else if (phase === 'game') closeGame();
        else if (guideOpen) setGuideOpen(false);
        else if (kendoPreparation || filmPreparation) returnToMountain();
        else if (phase === 'details') closeChapter();
        else if (ready) returnToMountain();
      }
      if (!event.altKey && !event.ctrlKey && !event.metaKey && phase !== 'game' && /^[1-6]$/.test(event.key) && (ready || hasError)) {
        enter(mountainArenas[Number(event.key) - 1].id);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [ready, hasError, help, indexOpen, phase, guideOpen, kendoPreparation, filmPreparation, enter, returnToMountain, closeChapter, closeGame]);

  useEffect(() => {
    const duration = kendoShots[kendoShot].duration;
    if (!kendoPreparation || kendoPaused || calm || !duration) return;
    const timer = window.setTimeout(() => setKendoShot((shot) => shot + 1), duration);
    return () => window.clearTimeout(timer);
  }, [kendoPreparation, kendoPaused, kendoShot, calm]);

  const endFilmShot = useCallback((shot: number) => {
    setFilmShot((current) => (current === shot && current < 2 ? current + 1 : current));
  }, []);

  useEffect(() => {
    const duration = filmId ? trainingFilms[filmId].shots[filmShot].duration : 0;
    if (!filmPreparation || !hasError || filmPaused || !duration) return;
    const timer = window.setTimeout(() => endFilmShot(filmShot), duration);
    return () => window.clearTimeout(timer);
  }, [endFilmShot, hasError, filmId, filmPreparation, filmPaused, filmShot]);

  useEffect(() => {
    if (filmPreparation && filmSettled && restoreFilmFocus.current) {
      document.getElementById(`${filmId}-enter`)?.focus();
      restoreFilmFocus.current = false;
    }
    if (guideOpen && phase === 'details' && restoreFilmFocus.current) {
      document.getElementById('chapter-guide-enter')?.focus();
      restoreFilmFocus.current = false;
    }
  }, [filmId, filmPreparation, filmSettled, guideOpen, phase]);

  const helpRows = [
    tx('拖動：山外環視無界山勢；場內微調視角。', 'Drag to orbit the boundless mountain, or gently shift your angle inside a clearing.'),
    tx('點選山中引線，或懸停境地並向前滾輪，即可直入分鏡。', 'Click any clearing pin, or hover over it and scroll forward to enter.'),
    tx('移動游標輕推宣紙墨點，點擊山體泛起漣漪。', 'Move your cursor to stir ink particles; click the terrain for a gentle ripple.'),
    tx('點選左上「山集 / 索引」展開全境網格菜單，切換粒子疏密與靜息模式。', 'Open the top-left Index menu to jump across all six clearings or adjust density & stillness.'),
    tx('按 Esc 返回上一層；數字鍵 1–6 可直達六處境地。', 'Press Esc to step back. Keys 1–6 select a clearing directly.'),
  ];

  const arenaIndex = arena ? mountainArenas.indexOf(arena) + 1 : 0;

  return (
    <main
      className={`mountain-experience phase-${phase} ${atStage ? 'is-close' : ''} ${kendoPreparation ? 'is-kendo-film' : ''} ${filmPreparation || filmTransition ? `is-${filmId}-film` : ''} ${indexOpen ? 'is-index-open' : ''}`}
      data-phase={phase}
      lang={language === 'zh' ? 'zh-Hant' : 'en'}
    >
      <SceneBoundary onError={onError}>
        <Suspense fallback={null}>
          <MountainWorld
            command={command}
            phase={phase}
            arena={arena}
            language={language}
            quality={quality}
            calm={calm}
            sparring={sparring}
            suspended={indexOpen || inEditorialDetail}
            kendoShot={kendoShot}
            kendoPaused={kendoPaused}
            filmShot={filmShot}
            filmPaused={filmPaused}
            onFilmShotReady={setFilmReadyShot}
            onFilmShotEnd={endFilmShot}
            onEnter={enter}
            onHover={onHover}
            onArrive={arrive}
            onOverview={overview}
            onProgress={setProgress}
            onPullBack={pullBack}
            onChapter={chapterReady}
            onEncounter={encounterReady}
            onReady={onReady}
            onError={onError}
            onToggleSparring={toggleSparring}
          />
        </Suspense>
      </SceneBoundary>

      {/* 02_Atmosphere_Lighting: Four-sided seamless xuan-paper mist feathering (NO hard terrain borders!) */}
      <div className="paper-edges" aria-hidden="true" />
      <div className="crt-glass" aria-hidden="true" />

      {atEntrance && (
        <MountainEntrance
          language={language}
          sound={sound}
          calm={calm}
          ready={ready || hasError}
          departure={phase === 'arrival' ? progress : null}
          onEnter={begin}
          onLanguage={switchLanguage}
          onSound={() => {}}
          showSound={false}
        />
      )}

      {/* 03_UI_Chrome: Minimal Chartogne-Taillet Corner Header (2x2 山集/索引 + 山圖/繁EN) */}
      {!atEntrance && (
        <header className="mountain-header">
          <button
            type="button"
            className="editorial-menu-trigger"
            onClick={() => setIndexOpen((v) => !v)}
            aria-label={tx('山集索引', 'Open index menu')}
            aria-expanded={indexOpen}
          >
            <span className="menu-trigger-grid" aria-hidden="true">
              <i>{language === 'zh' ? '山' : 'M'}</i>
              <i>{language === 'zh' ? '集' : 'E'}</i>
              <i>{language === 'zh' ? '索' : 'N'}</i>
              <i>{language === 'zh' ? '引' : 'U'}</i>
            </span>
            <b className="menu-trigger-bar" aria-hidden="true" />
            <em className="menu-trigger-vbar" aria-hidden="true" />
          </button>

          <div className="editorial-top-right">
            <button
              type="button"
              className="editorial-map-btn"
              onClick={() => returnToMountain(true)}
              aria-label={tx('回到全景', 'Reset overview')}
            >
              <span>{tx('山 圖', 'ATLAS')}</span>
              <svg width="26" height="10" viewBox="0 0 26 10" fill="none" aria-hidden="true">
                <path d="M1 5H24M20.5 1.5L24 5L20.5 8.5" stroke="currentColor" strokeWidth="1" strokeLinecap="square" />
              </svg>
            </button>
            <i className="top-right-sep" aria-hidden="true" />
            <button
              type="button"
              className="language-button"
              aria-label="Switch language"
              onClick={switchLanguage}
            >
              <b className={language === 'zh' ? 'active' : ''}>繁</b>
              <em>/</em>
              <b className={language === 'en' ? 'active' : ''}>EN</b>
            </button>
          </div>
        </header>
      )}

      {/* 04_Typography_Content: Overview Left Editorial Title Block (matches Figma Page 3 Artboard 1) */}
      {!atEntrance && !filmTransition && !['details', 'game'].includes(phase) && (
        <section className={`scene-intro ${travelling ? 'travelling' : ''}`} aria-live="polite" lang={language === 'zh' ? 'zh-Hant' : 'en'}>
          <p className="overline">
            {arena
              ? `0${mountainArenas.indexOf(arena) + 1} / 06 · ${arena.en.toUpperCase()}`
              : 'WUDAO · MOUNTAIN GATHERING'}
          </p>
          <h1>{arena ? tx(arena.place, arena.placeEn) : tx('山海總圖', 'Mountain Atlas')}</h1>
          <p className="intro-vermilion-sub">
            {arena ? tx(arena.cn, arena.en) : tx('武道六境', 'Six Martial Clearings')}
          </p>
          <span className="intro-stem" aria-hidden="true" />
          <p className="intro-copy">
            {arena
              ? tx(arena.invitation, arena.lineEn)
              : tx(
                  '六處武道境地散落於墨點山巒與雲石竹林之間。滑動滾輪或點選山中引線，步入每一招式之起落呼吸。',
                  'Six martial clearings rest across the ink-stippled peaks and bamboo valleys. Scroll or select a pin to step into each study.'
                )}
          </p>
          {phase === 'overview' && featuredArena && (
            <button
              type="button"
              className="editorial-hairline-cta is-vermilion intro-enter-cta"
              onClick={() => enter(featuredArena.id)}
              disabled={!ready && !hasError}
            >
              <span>
                {tx(`步入${featuredArena.place}`, `Enter ${featuredArena.placeEn}`)}
              </span>
              <i aria-hidden="true">↗</i>
            </button>
          )}
          {phase === 'arena' && (
            <button
              type="button"
              className="editorial-hairline-cta is-vermilion intro-enter-cta"
              onClick={() => openChapter()}
            >
              <span>{tx(arena?.id === 'kendo' ? '進入劍道 · 御風' : '進入篇章', arena?.id === 'kendo' ? 'Enter Kendo · Windborne' : 'Enter chapter')}</span>
              <i aria-hidden="true">↗</i>
            </button>
          )}
        </section>
      )}

      {!atEntrance && !ready && !hasError && (
        <div className="scene-loading" role="status">
          <span className="loading-mountain">∧</span>
          <p>{tx('山形漸顯…', 'The mountain is gathering…')}</p>
        </div>
      )}

      {!atEntrance && hasError && !['details', 'game'].includes(phase) && (
        <div className="scene-error" role="alert">
          <h2>{tx('三維場景暫時無法顯示', 'The 3D scene is unavailable')}</h2>
          <p>{tx('場景未能載入。請重新載入頁面，或直接點選下方境地進入章節。', 'The scene could not load. Reload the page or select a clearing below.')}</p>
          <pre tabIndex={0} aria-label={tx('錯誤詳細資訊', 'Error details')}>{error}</pre>
          <button className="editorial-hairline-cta is-vermilion" onClick={() => window.location.reload()}>
            <span>{tx('重新載入場景', 'Reload the scene')}</span>
            <i aria-hidden="true">↗</i>
          </button>
        </div>
      )}

      {!atEntrance && !['details', 'game'].includes(phase) && (
        <>
          {travelling && (
            <div className="journey-status" role="status">
              <span>
                {phase === 'returning'
                  ? tx('山海重現', 'BACK TO THE MOUNTAIN')
                  : phase === 'opening'
                    ? tx('散作風 · 聚成境', 'SCATTER · GATHER')
                    : phase === 'closing'
                      ? tx('竹影重聚', 'THE GROVE RETURNS')
                      : progress < 0.4
                        ? tx('風起 · 散出', 'SCATTER')
                        : progress < 0.53
                          ? tx('換幕', 'CUT')
                          : tx('聚成新境', 'GATHER')}
              </span>
              <i><b style={{ width: `${progress * 100}%` }} /></i>
            </div>
          )}
          {phase === 'arena' && (
            <div className="encounter-controls">
              <p>{tx('兩人，先過兩招。', 'Two figures. One encounter.')}</p>
              <button onClick={toggleSparring} aria-pressed={!sparring}>
                <span>{sparring ? 'Ⅱ' : '▶'}</span>
                {sparring ? tx('暫停切磋', 'Pause sparring') : tx('繼續切磋', 'Resume sparring')}
              </button>
            </div>
          )}
        </>
      )}

      {/* 03 · Frameless Clearing Storyboards (ZERO inner box, ZERO OS scrollbar, ZERO 3D model modifications) */}
      {kendoPreparation && (
        <KendoPreparation
          language={language}
          shot={kendoShot}
          paused={kendoPaused}
          fallback={hasError}
          onShot={setKendoShot}
          onPause={() => setKendoPaused((v) => !v)}
          onPlay={() => openChapter('game')}
          onBack={() => returnToMountain()}
        />
      )}

      {filmId && filmPreparation && (
        <TrainingPreparation
          arenaId={filmId}
          gameAvailable={Boolean(experience?.entry)}
          language={language}
          shot={filmShot}
          settled={filmSettled}
          paused={filmPaused}
          fallback={hasError}
          onShot={setFilmShot}
          onPause={() => setFilmPaused((v) => !v)}
          onPlay={() => (guide ? setGuideOpen(true) : openChapter('game'))}
          onBack={() => returnToMountain()}
        />
      )}

      {/* 04 · Asymmetric Editorial Detail Spread (Chartogne-Taillet 32.29vw Spine + Cross Fleuron + Staggered Vermilion Title) */}
      {inEditorialDetail && arena && (
        <section className="full-story editorial-detail-spread" aria-labelledby="story-title">
          {/* Continuous 32.29vw vertical spine + strata rules + 4-point vermilion cross fleuron */}
          <div className="detail-spine" aria-hidden="true" />
          <div className="detail-fleuron" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 1L11.8 8.2L19 10L11.8 11.8L10 19L8.2 11.8L1 10L8.2 8.2L10 1Z" stroke="#C23D2A" strokeWidth="1" />
            </svg>
          </div>

          <div className="detail-left-rail">
            <button
              type="button"
              className="story-close"
              aria-label={tx('返回場景', 'Back to the scene')}
              onClick={() => (guide ? setGuideOpen(false) : closeChapter())}
            >
              <i aria-hidden="true" />
              <span>← {tx('返回分鏡', 'Back to film')}</span>
            </button>

            {guide && (
              <nav className="detail-chapter-axis" aria-label={tx('章節刻度', 'Chapter sections')}>
                {guide.steps.map(([zhTitle, enTitle], i) => (
                  <button
                    key={enTitle}
                    type="button"
                    className={guideStep === i ? 'is-active' : ''}
                    onClick={() => setGuideStep(i)}
                  >
                    <b aria-hidden="true" />
                    <span>{CHAPTER_NUMERALS[i]}</span>
                    <em>{tx(zhTitle, enTitle)}</em>
                  </button>
                ))}
              </nav>
            )}

            <div className="detail-specs">
              <p className="overline">SPECIFICATIONS · {tx('境地錄', 'NOTES')}</p>
              <dl>
                {guide ? (
                  (language === 'zh' ? guide.specs : guide.specsEn).map(([label, val]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{val}</dd>
                    </div>
                  ))
                ) : (
                  <>
                    <div>
                      <dt>{tx('境地編號', 'CLEARING')}</dt>
                      <dd>0{arenaIndex} / 06 · {tx(arena.place, arena.placeEn)}</dd>
                    </div>
                    <div>
                      <dt>{tx('空間介質', 'MEDIUM')}</dt>
                      <dd>{tx('宣紙墨點雲 · 三維境地', 'Xuan-paper 3D Point Cloud')}</dd>
                    </div>
                  </>
                )}
              </dl>
            </div>
          </div>

          <div className="detail-right-column">
            <header className="story-heading">
              <p className="overline">
                CHAPTER 0{arenaIndex} · {arena.en.toUpperCase()} · {arena.placeEn.toUpperCase()}
              </p>
              <h1 id="story-title" className="sr-only">{tx(arena.cn, arena.en)}</h1>
              <div className="detail-stagger-title" aria-hidden="true">
                <span className="stagger-line-1">
                  {guide ? tx(guide.displayStagger[0], guide.displayStaggerEn[0]) : tx(arena.cn, arena.en)}
                </span>
                <span className="stagger-line-2">
                  {guide ? tx(guide.displayStagger[1], guide.displayStaggerEn[1]) : tx(arena.place, arena.placeEn)}
                </span>
              </div>
              <p className="detail-prose">
                {guide ? tx(guide.intro[0], guide.intro[1]) : tx(arena.line, arena.lineEn)}
              </p>
            </header>

            {guide && (
              <div className="chapter-guide">
                <p className="overline detail-strata-heading">
                  {tx(guide.kind[0], guide.kind[1])} · {tx('篇章結構', 'CHAPTER STRUCTURE')}
                </p>
                <div className="chapter-guide-steps">
                  {guide.steps.map(([zh, en, body, bodyEn], i) => (
                    <article
                      key={en}
                      className={guideStep === i ? 'is-focused' : ''}
                      onMouseEnter={() => setGuideStep(i)}
                    >
                      <span>0{i + 1}</span>
                      <h4>{tx(zh, en)}</h4>
                      <p>{tx(body, bodyEn)}</p>
                    </article>
                  ))}
                </div>
                <p className="chapter-source">{tx(guide.source[0], guide.source[1])}</p>
              </div>
            )}

            <div className="detail-footer-actions">
              <button
                type="button"
                className="editorial-hairline-cta story-return"
                onClick={() => returnToMountain()}
              >
                <span>{tx('返回山圖', 'Back to mountain')}</span>
                <i aria-hidden="true">↗</i>
              </button>
              {guide && experience?.entry && (
                <button
                  id="chapter-guide-enter"
                  type="button"
                  className="editorial-hairline-cta is-vermilion chapter-enter"
                  onClick={() => openChapter('game')}
                >
                  <span>{tx('進入體驗', 'Enter experience')}</span>
                  <i aria-hidden="true">↗</i>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {phase === 'game' && activeId === 'kendo' && <WingbronePortal language={language} onClose={closeGame} />}
      {phase === 'game' && experience && (experience.entry || experience.id === 'boxing') && (
        <ExperiencePortal
          key={experience.id}
          definition={experience}
          context={{ version: 1, arenaId: experience.id, language, soundEnabled: sound, reducedMotion: calm, quality, assets: experience.assets }}
          onClose={closeGame}
        />
      )}

      {/* Quiet zero-radius help sheet (high z-index 60 so 3D markers NEVER pierce it!) */}
      {help && (
        <aside className="exploration-help" aria-label={tx('操作說明', 'How to explore')}>
          <div className="help-head">
            <div>
              <p className="overline">GUIDE · {tx('導覽', 'EXPLORATION')}</p>
              <strong>{tx('操作說明', 'How to explore')}</strong>
            </div>
            <button type="button" onClick={() => setHelp(false)} aria-label="Close help">×</button>
          </div>
          <ol>
            {helpRows.map((row) => <li key={row}>{row}</li>)}
          </ol>
        </aside>
      )}

      {/* 02 · Full-screen Cartographic Index Menu Overlay */}
      {!atEntrance && phase !== 'game' && (
        <EditorialIndexOverlay
          open={indexOpen}
          language={language}
          activeId={activeId}
          visits={visits}
          quality={quality}
          calm={calm}
          disabled={!ready && !hasError}
          onSelect={enter}
          onQuality={setQuality}
          onCalm={() => setCalm((v) => !v)}
          onHelp={() => setHelp(true)}
          onClose={() => setIndexOpen(false)}
        />
      )}

      {/* Ultra-minimal 1px Bottom Progress Rail (matches Figma Artboard 1; hidden in frameless film & editorial detail) */}
      {!atEntrance && !inFramelessFilm && !inEditorialDetail && (
        <footer className="mountain-footer">
          <span
            className="editorial-visit-readout"
            aria-label={`${tx('已尋訪', 'Discovered')} ${visits.length}/6`}
          >
            {tx(`已歷  ${String(visits.length).padStart(2, '0')} / 06  境`, `DISCOVERED  ${String(visits.length).padStart(2, '0')} / 06`)}
          </span>

          <nav className="editorial-progress-rail" aria-label="Martial arts clearings">
            {mountainArenas.map((a, i) => {
              const isCurrent = activeId === a.id || hovered === a.id;
              const isVisited = visits.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  className={isCurrent ? 'active' : ''}
                  aria-current={activeId === a.id ? 'location' : undefined}
                  onPointerEnter={() => phase === 'overview' && onHover(a.id)}
                  onPointerLeave={() => onHover(null)}
                  onClick={() => enter(a.id)}
                  disabled={phase === 'game' || (!ready && !hasError)}
                >
                  <span className="rail-stop-head">
                    <small>0{i + 1}</small>
                    <b>{tx(a.cn, a.en)}</b>
                    {isVisited && <i className="visited" title={tx('已尋訪', 'Discovered')} />}
                  </span>
                  <span className="rail-stop-track" aria-hidden="true" />
                </button>
              );
            })}
          </nav>

          <div className="editorial-micro-tools" aria-label={tx('視角與說明', 'View controls')}>
            <button type="button" aria-label={tx('靠近', 'Move closer')} title={tx('靠近', 'Move closer')} onClick={() => zoom(1)} disabled={!ready || travelling}>+</button>
            <button type="button" aria-label={tx('拉遠', 'Pull back')} title={tx('拉遠', 'Pull back')} onClick={() => zoom(-1)} disabled={!ready || travelling}>−</button>
            <button type="button" aria-label={tx('重設全景', 'Reset overview')} title={tx('重設全景', 'Reset overview')} onClick={() => returnToMountain(true)} disabled={!ready || travelling}>○</button>
            <button type="button" aria-label={tx('操作說明', 'How to explore')} title={tx('操作說明', 'How to explore')} aria-expanded={help} onClick={() => setHelp((v) => !v)}>?</button>
          </div>
        </footer>
      )}

      {/* 05_Interactive_Cursor: Minimal ○ EXPLORER ring cursor for mountain/index/film/detail views (entrance keeps original 96×96 exclusion square) */}
      <ExplorerCursor tone="light" hidden={atEntrance || phase === 'game'} calm={calm} />
    </main>
  );
}
