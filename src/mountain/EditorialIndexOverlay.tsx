import { useState } from 'react';
import { mountainArenas, type MountainArenaId as ArenaId, type Quality } from './model';

type Props = {
  open: boolean;
  language: 'zh' | 'en';
  activeId: ArenaId | null;
  visits: ArenaId[];
  quality: Quality;
  calm: boolean;
  disabled: boolean;
  onSelect: (id: ArenaId) => void;
  onQuality: (q: Quality) => void;
  onCalm: () => void;
  onHelp: () => void;
  onClose: () => void;
};

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const POETIC_NOTES: Record<ArenaId, [string, string]> = {
  shaolin:   ['拳從靜處起 · 山風記招', 'Stillness · Mountain Wind'],
  wingchun:  ['中線聽勁 · 寸步不離',   'Centreline · Listening Force'],
  taekwondo: ['以禮始終 · 雲石旋蹴',   'Etiquette · Cloudstone Kick'],
  boxing:    ['步隨節拍 · 回聲繞谷',   'Rhythm · Echo Hollow'],
  sumo:      ['沉身定勢 · 大地微震',   'Grounded · Earth Ring'],
  kendo:     ['御風聽竹 · 殘心一決',   'Windborne · Decisive Cut'],
};

/**
 * Full-screen architectural cartographic index overlay.
 * Matches Figma Page 3 Artboard 2 (`02 · 全屏網格索引菜單`, node 35:166) and Chartogne-Taillet's `.main-menu`.
 */
export function EditorialIndexOverlay({
  open,
  language,
  activeId,
  visits,
  quality,
  calm,
  disabled,
  onSelect,
  onQuality,
  onCalm,
  onHelp,
  onClose,
}: Props) {
  const [hoveredId, setHoveredId] = useState<ArenaId | null>(null);
  if (!open) return null;

  const tx = (zh: string, en: string) => (language === 'zh' ? zh : en);
  const highlightedId = hoveredId ?? activeId ?? 'wingchun';
  const highlightedIndex = Math.max(0, mountainArenas.findIndex((a) => a.id === highlightedId));

  return (
    <div
      className="editorial-index-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={tx('全境索引菜單', 'Full-screen index menu')}
    >
      {/* 01_Background_Depth: Cartographic coordinate grid A-H + watermark */}
      <div className="index-grid-bg" aria-hidden="true">
        <div className="index-grid-cols">
          {COLS.map((letter) => (
            <span key={letter}><i>{letter}</i></span>
          ))}
        </div>
        <div className="index-grid-rows">
          {Array.from({ length: 5 }).map((_, i) => <span key={i} />)}
        </div>
        <span className="index-watermark">武</span>
      </div>

      {/* 02_Atmosphere_Lighting: Inset frame + continuous 32.29vw vertical spine */}
      <div className="index-inset-border" aria-hidden="true" />
      <div className="index-spine" aria-hidden="true" />

      {/* 03_UI_Chrome: Rotated -90deg vermilion CLOSE + crest */}
      <button
        type="button"
        className="index-close-vertical"
        onClick={onClose}
        aria-label={tx('關閉索引菜單', 'Close index menu')}
      >
        <i aria-hidden="true" />
        <span>{tx('關 閉 · CLOSE', 'CLOSE')}</span>
      </button>

      <div className="index-crest">
        <span className="index-crest-mark" aria-hidden="true">武</span>
        <span>{tx('武道山集 · 全境索引', 'WUDAO · COMPLETE INDEX')}</span>
      </div>

      {/* Left column quiet editorial note */}
      <aside className="index-left-note">
        <p className="overline">INDEX · SIX CLEARINGS</p>
        <p className="index-left-copy">
          {tx(
            '六門武學各踞一山。\n點選任一境地，\n直入無框三維分鏡。',
            'Six martial paths across one mountain.\nSelect any clearing to enter its frameless 3D study.'
          )}
        </p>
        <p className="index-visit-stat">
          {tx(`已尋訪 ${String(visits.length).padStart(2, '0')} / 06 境`, `DISCOVERED ${String(visits.length).padStart(2, '0')} / 06`)}
        </p>
      </aside>

      {/* 04_Typography_Content: 6 Monumental Asymmetric Magazine Rows */}
      <nav className="index-list" aria-label={tx('全境快速索引', 'Index clearings')}>
        {mountainArenas.map((item, idx) => {
          const isHighlighted = highlightedId === item.id;
          const isVisited = visits.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`editorial-index-row ${isHighlighted ? 'is-highlighted' : ''} ${activeId === item.id ? 'is-current' : ''}`}
              disabled={disabled}
              onMouseEnter={() => setHoveredId(item.id)}
              onFocus={() => setHoveredId(item.id)}
              onClick={() => {
                onClose();
                onSelect(item.id);
              }}
            >
              <span className="index-row-slide-rule" aria-hidden="true" />
              <span className="index-row-num">0{idx + 1}</span>
              <span className="index-row-title">
                {language === 'zh' ? `${item.cn} · ${item.place}` : item.en}
              </span>
              <span className="index-row-en">
                {language === 'zh' ? item.placeEn.toUpperCase() : item.placeEn.toUpperCase()}
              </span>
              <span className="index-row-note">
                <i aria-hidden="true" />
                {tx(POETIC_NOTES[item.id][0], POETIC_NOTES[item.id][1])}
              </span>
              {isVisited && <b className="index-row-visited" title={tx('已尋訪', 'Discovered')} />}
            </button>
          );
        })}
      </nav>

      {/* Right vertical scroll/position indicator track */}
      <div className="index-scroll-rail" aria-hidden="true">
        <i style={{ transform: `translateY(${highlightedIndex * 66}px)` }} />
      </div>

      {/* Bottom quiet preferences bar (replaces old overlapping view-settings card!) */}
      <div className="index-prefs-bar">
        <fieldset className="index-density-group">
          <legend>{tx('粒子疏密', 'DENSITY')}</legend>
          {(['airy', 'balanced', 'full'] as Quality[]).map((value, idx) => (
            <button
              key={value}
              type="button"
              aria-pressed={quality === value}
              className={quality === value ? 'is-chosen' : ''}
              onClick={() => onQuality(value)}
            >
              {tx(['疏', '適中', '密'][idx], ['Airy', 'Balanced', 'Full'][idx])}
            </button>
          ))}
        </fieldset>
        <i className="index-prefs-sep" aria-hidden="true" />
        <button
          type="button"
          className={`index-pref-toggle ${calm ? 'is-chosen' : ''}`}
          aria-pressed={calm}
          onClick={onCalm}
        >
          <span className="pref-dot" aria-hidden="true" />
          {tx('靜息模式', 'Stillness')}
        </button>
        <i className="index-prefs-sep" aria-hidden="true" />
        <button
          type="button"
          className="index-pref-toggle"
          onClick={() => {
            onClose();
            onHelp();
          }}
        >
          {tx('操作說明 · GUIDE', 'HOW TO EXPLORE')}
        </button>
      </div>
    </div>
  );
}
