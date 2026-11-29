import { kendoShots } from './kendoShots';

type Props = {
  language: 'zh' | 'en';
  shot: number;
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
 * Frameless Cinema Storyboard UI overlay for 06 Kendo.
 * Matches Figma Page 3 Artboard 3 (`03 · 招式分鏡 · 無框電影模式`, node 35:309).
 * GUARDRAIL: Preserves all underlying KendoFilm 3D point-cloud models, CRT subtle atmosphere, and camera timing.
 */
export function KendoPreparation({ language, shot, paused, fallback, onShot, onPause, onPlay, onBack }: Props) {
  const tx = (zh: string, en: string) => (language === 'zh' ? zh : en);
  const frame = kendoShots[shot];

  return (
    <section
      className="frameless-film-overlay kendo-preparation"
      aria-labelledby="kendo-title"
      lang={language === 'zh' ? 'zh-Hant' : 'en'}
      data-shot={frame.id}
    >
      <div className="cinema-scrim-bottom" aria-hidden="true" />
      <div className="cinema-line-top" aria-hidden="true" />
      <div className="cinema-line-bottom" aria-hidden="true" />

      <div className="cinema-top-bar">
        <button className="cinema-back-link" type="button" onClick={onBack}>
          <i aria-hidden="true" />
          <span aria-hidden="true">←</span>
          {tx('返回山圖', 'Back to mountain')}
        </button>
        <div className="cinema-chapter-tag">
          <span className="overline">06 / 06</span>
          <i aria-hidden="true">·</i>
          <h1 id="kendo-title">{tx('劍道', 'Kendo')}</h1>
          <i aria-hidden="true">·</i>
          <span className="cinema-place-tag">{tx('御風台', 'WINDBORNE TERRACE')}</span>
        </div>
      </div>

      <div className="cinema-subtitle" key={frame.id} aria-live="polite">
        <div className="cinema-subtitle-act">
          <span>{tx(ACT_LABELS_ZH[shot] ?? '第一幕', ACT_LABELS_EN[shot] ?? 'ACT I')}</span>
          <i aria-hidden="true">·</i>
          <h2>{tx(frame.title, frame.en)}</h2>
        </div>
        <p>{tx(frame.line, frame.lineEn)}</p>
        {fallback && (
          <small className="cinema-note">
            {tx('三維鏡頭暫時無法顯示，仍可直接進入御風。', 'The 3D sequence is unavailable. You can still launch Windborne.')}
          </small>
        )}
      </div>

      <div className="cinema-bottom-bar">
        <div className="cinema-shot-rail">
          <div className="cinema-shot-ticks" role="group" aria-label={tx('選擇分鏡', 'Choose a shot')}>
            {kendoShots.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={`cinema-tick-btn ${shot === index ? 'is-active' : ''}`}
                onClick={() => onShot(index)}
                aria-pressed={shot === index}
              >
                <small>{item.number}</small>
                <span>{tx(item.title, item.en)}</span>
              </button>
            ))}
          </div>
          <i className="cinema-rail-sep" aria-hidden="true" />
          <button className="cinema-pause-btn" type="button" onClick={onPause} aria-pressed={paused}>
            <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
            {paused ? tx('繼續', 'Play') : tx('暫停', 'Pause')}
          </button>
        </div>

        <div className="cinema-cta-slot">
          <button className="editorial-hairline-cta is-vermilion" type="button" onClick={onPlay}>
            <span>{tx('進入御風', 'Play Windborne')}</span>
            <i aria-hidden="true">↗</i>
          </button>
        </div>
      </div>
    </section>
  );
}
