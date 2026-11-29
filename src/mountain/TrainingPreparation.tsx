import { trainingFilms, type TrainingFilmId } from './trainingFilm';
import { isDirectedFilm, isRitualShot } from './cinemaRig';
import { mountainArenas } from './model';

type Props = {
  arenaId: TrainingFilmId;
  gameAvailable: boolean;
  language: 'zh' | 'en';
  shot: number;
  settled: boolean;
  paused: boolean;
  fallback: boolean;
  onShot: (index: number) => void;
  onPause: () => void;
  onPlay: () => void;
  onBack: () => void;
};

const ACT_LABELS_ZH = ['第一幕', '第二幕', '第三幕'] as const;
const ACT_LABELS_EN = ['ACT I', 'ACT II', 'ACT III'] as const;

/**
 * Frameless Cinema Storyboard UI overlay for 01–05 martial clearings.
 * Matches Figma Page 3 Artboard 3 (`03 · 招式分鏡 · 無框電影模式`, node 35:309).
 * GUARDRAIL: Never alters any underlying 3D particle geometry, poses, or camera animation.
 * Removes inner framing box, bottom heavy console, OS scrollbar, and dev-flavor credit text.
 */
export function TrainingPreparation({
  arenaId,
  gameAvailable,
  language,
  shot,
  settled,
  paused,
  fallback,
  onShot,
  onPause,
  onPlay,
  onBack,
}: Props) {
  const tx = (zh: string, en: string) => (language === 'zh' ? zh : en);
  const boxing = arenaId === 'boxing';
  const ritual = isDirectedFilm(arenaId) && isRitualShot(arenaId, shot);
  const hasGuide = arenaId === 'shaolin' || arenaId === 'wingchun' || arenaId === 'taekwondo';
  const arena = mountainArenas.find((item) => item.id === arenaId)!;
  const number = mountainArenas.indexOf(arena) + 1;
  const { shots } = trainingFilms[arenaId];
  const frame = shots[shot];
  const last = shot === shots.length - 1;
  const titleId = `${arenaId}-title`;

  return (
    <section
      className="frameless-film-overlay sumo-preparation"
      aria-labelledby={titleId}
      lang={language === 'zh' ? 'zh-Hant' : 'en'}
      data-arena={arenaId}
      data-shot={shot}
    >
      {/* 02_Atmosphere_Lighting: Subtle top/bottom cinema horizon hairlines + bottom paper scrim (ZERO box!) */}
      <div className="cinema-scrim-bottom" aria-hidden="true" />
      <div className="cinema-line-top" aria-hidden="true" />
      <div className="cinema-line-bottom" aria-hidden="true" />

      {/* 03_UI_Chrome: Top borderless back link + quiet chapter overline */}
      <div className="cinema-top-bar">
        <button className="cinema-back-link" type="button" onClick={onBack}>
          <i aria-hidden="true" />
          <span aria-hidden="true">←</span>
          {tx('返回山圖', 'Back to mountain')}
        </button>
        <div className="cinema-chapter-tag">
          <span className="overline">0{number} / 06</span>
          <i aria-hidden="true">·</i>
          <h1 id={titleId}>{tx(arena.cn, arena.en)}</h1>
          <i aria-hidden="true">·</i>
          <span className="cinema-place-tag">{tx(arena.place, arena.placeEn.toUpperCase())}</span>
        </div>
      </div>

      {/* 04_Typography_Content: Frameless centered film subtitle — zero container box, zero dev credits */}
      <div className="cinema-subtitle" aria-live="polite">
        <div className="cinema-subtitle-act">
          <span>{tx(ACT_LABELS_ZH[shot] ?? '第一幕', ACT_LABELS_EN[shot] ?? 'ACT I')}</span>
          <i aria-hidden="true">·</i>
          <h2>{tx(frame.title, frame.en)}</h2>
        </div>
        <p>{tx(frame.caption, frame.captionEn)}</p>
        {boxing && last && !gameAvailable && (
          <small className="cinema-note">{tx('拳擊互動體驗籌備中', 'Boxing experience in development')}</small>
        )}
        {fallback && (
          <small className="cinema-note">{tx('三維畫面暫不可用，仍可打開篇章入口。', 'The 3D sequence is unavailable. You can still open the chapter.')}</small>
        )}
      </div>

      {/* 03_UI_Chrome: Bottom-left hairline shot ticks + bottom-right single vermilion hairline CTA */}
      <div className="cinema-bottom-bar">
        <div className="cinema-shot-rail">
          <div className="cinema-shot-ticks" role="group" aria-label={tx('選擇鏡頭', 'Choose a shot')}>
            {shots.map((item, index) => (
              <button
                key={item.title}
                type="button"
                className={`cinema-tick-btn ${shot === index ? 'is-active' : ''}`}
                onClick={() => onShot(index)}
                aria-pressed={shot === index}
                disabled={!settled}
              >
                <small aria-hidden="true">0{index + 1}</small>
                <span>{tx(item.title, item.en)}</span>
              </button>
            ))}
          </div>
          {!fallback && !(boxing && last) && (
            <>
              <i className="cinema-rail-sep" aria-hidden="true" />
              <button
                className="cinema-pause-btn"
                type="button"
                onClick={onPause}
                aria-pressed={paused}
                disabled={!settled}
              >
                <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
                {ritual
                  ? paused
                    ? tx('繼續畫卷', 'Resume tableau')
                    : tx('暫停畫卷', 'Pause tableau')
                  : last
                    ? paused
                      ? tx('恢復動效', 'Resume motion')
                      : tx('暫停動效', 'Pause motion')
                    : paused
                      ? tx('繼續', 'Play')
                      : tx('暫停', 'Pause')}
              </button>
            </>
          )}
        </div>

        <div className="cinema-cta-slot">
          {!last ? (
            <button
              className="editorial-hairline-cta"
              type="button"
              onClick={() => onShot(ritual ? shot + 1 : shots.length - 1)}
              disabled={!settled}
            >
              <span>
                {ritual
                  ? tx(`下一幕 · ${shots[shot + 1].title}`, `Next · ${shots[shot + 1].en}`)
                  : tx(`跳至${shots[2].title}`, `Skip to ${shots[2].en}`)}
              </span>
              <i aria-hidden="true">→</i>
            </button>
          ) : (
            <button
              className="editorial-hairline-cta is-vermilion"
              id={`${arenaId}-enter`}
              type="button"
              onClick={onPlay}
              disabled={!settled}
            >
              <span>{hasGuide ? tx('查看本章導覽', 'Open chapter guide') : tx(`進入${arena.cn}`, `Enter ${arena.en}`)}</span>
              <i aria-hidden="true">↗</i>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
