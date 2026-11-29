import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type WheelEvent } from 'react';
import { smoothstep } from './model';
import './entrance.css';

const EntranceParticles = lazy(() => import('./EntranceParticles'));
const asset = (name: string) => `${import.meta.env.BASE_URL}entrance/${name}`;
const groveStart = .4;
const frames = [
  { zh: '山外有山', en: 'Beyond the mountains' },
  { zh: '循著風，去往竹影深處。', en: 'Follow the wind into the bamboo.' },
  { zh: '雲開處，見天地。', en: 'Where clouds part, the world opens.' },
] as const;

function damping(now: number, previous: number, milliseconds: number) {
  const elapsed = previous ? Math.max(0, Math.min(64, now - previous)) : 16;
  return 1 - Math.exp(-elapsed / milliseconds);
}

type Props = {
  language: 'zh' | 'en';
  sound: boolean;
  calm: boolean;
  ready: boolean;
  departure: number | null;
  onLanguage: () => void;
  onSound: () => void;
  onEnter: () => void;
  showSound?: boolean;
};

export function MountainEntrance({ language, sound, calm, ready, departure, onLanguage, onSound, onEnter, showSound = true }: Props) {
  const scroll = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const travel = useRef({ position: 0, target: 0, frame: 0, previous: 0 });
  const pointer = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, frame: 0, previous: 0, visible: false });
  const wheelHintTimer = useRef(0);
  const [wheelHint, setWheelHint] = useState<'opening' | 'dismissing' | 'hidden'>('opening');
  const [progress, setProgress] = useState(0);
  const leaving = departure !== null;
  const final = progress > .90;
  const active = progress < groveStart ? 0 : progress < .75 ? 1 : 2;
  const zh = language === 'zh';
  const captions = [
    1 - smoothstep(.23, .30, progress),
    smoothstep(.42, .49, progress) * (1 - smoothstep(.63, .70, progress)),
    smoothstep(.82, .89, progress),
  ];

  useEffect(() => {
    const travelMotion = travel.current, pointerMotion = pointer.current;
    return () => {
      cancelAnimationFrame(travelMotion.frame);
      cancelAnimationFrame(pointerMotion.frame);
      window.clearTimeout(wheelHintTimer.current);
      travelMotion.frame = pointerMotion.frame = 0;
    };
  }, []);

  useEffect(() => {
    if (leaving) return;
    const scrollByKey = (event: KeyboardEvent) => {
      const element = scroll.current;
      if (!element || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const space = event.key === ' ';
      if (space && event.target instanceof Element && event.target.closest('button,a,input,textarea,select,[contenteditable]')) return;
      const distances: Record<string, number> = {
        ArrowDown: 70, ArrowUp: -70, PageDown: element.clientHeight, PageUp: -element.clientHeight,
        Home: -element.scrollHeight, End: element.scrollHeight, ' ': (event.shiftKey ? -1 : 1) * element.clientHeight,
      };
      if (!Object.hasOwn(distances, event.key)) return;
      event.preventDefault();
      element.scrollBy({ top: distances[event.key], behavior: calm ? 'instant' : 'smooth' });
    };
    window.addEventListener('keydown', scrollByKey);
    return () => window.removeEventListener('keydown', scrollByKey);
  }, [calm, leaving]);

  const dismissWheelHint = (event: WheelEvent<HTMLElement>) => {
    if (wheelHint !== 'opening' || wheelHintTimer.current || !event.deltaY || event.ctrlKey || event.metaKey) return;
    if (captions[0] > 0) setWheelHint('dismissing');
    wheelHintTimer.current = window.setTimeout(() => setWheelHint('hidden'), 1000);
  };

  const updateScroll = (element: HTMLElement) => {
    const extent = element.scrollHeight - element.clientHeight;
    if (extent <= 0) return;
    const state = travel.current;
    state.target = element.scrollTop >= extent - 1 ? 1 : Math.max(0, element.scrollTop / extent);
    if (calm) {
      state.position = state.target;
      setProgress(state.position);
      return;
    }
    if (state.frame) return;
    state.previous = 0;
    const advance = (now: number) => {
      const factor = damping(now, state.previous, 115);
      state.previous = now;
      state.position += (state.target - state.position) * factor;
      const settled = Math.abs(state.target - state.position) < .001;
      if (settled) state.position = state.target;
      setProgress(state.position);
      state.frame = settled ? 0 : requestAnimationFrame(advance);
    };
    state.frame = requestAnimationFrame(advance);
  };

  const moveCursor = (event: PointerEvent<HTMLElement>) => {
    const element = cursor.current;
    if (!element || event.pointerType !== 'mouse') return;
    const state = pointer.current;
    state.targetX = event.clientX;
    state.targetY = event.clientY;
    if (!state.visible || calm) {
      state.x = state.targetX;
      state.y = state.targetY;
      state.visible = true;
      element.style.visibility = 'visible';
      element.style.transform = `translate3d(${state.x - 48}px,${state.y - 48}px,0)`;
    }
    if (calm || state.frame) return;
    state.previous = 0;
    const follow = (now: number) => {
      const factor = damping(now, state.previous, 43);
      state.previous = now;
      state.x += (state.targetX - state.x) * factor;
      state.y += (state.targetY - state.y) * factor;
      const settled = Math.abs(state.targetX - state.x) + Math.abs(state.targetY - state.y) < .4;
      element.style.transform = `translate3d(${(settled ? state.targetX : state.x) - 48}px,${(settled ? state.targetY : state.y) - 48}px,0)`;
      state.frame = settled ? 0 : requestAnimationFrame(follow);
    };
    state.frame = requestAnimationFrame(follow);
  };
  const hideCursor = () => {
    const state = pointer.current;
    cancelAnimationFrame(state.frame);
    state.frame = 0;
    state.visible = false;
    if (cursor.current) cursor.current.style.visibility = 'hidden';
  };

  return <section ref={scroll} className="entrance-scroll" lang={zh ? 'zh-Hant' : 'en'}
    data-keyframe={active + 1} aria-label={zh ? '武道山集入口' : 'WuDao entrance'} aria-hidden={leaving || undefined} inert={leaving}
    onScroll={event => updateScroll(event.currentTarget)} onWheel={dismissWheelHint} onPointerMove={moveCursor} onPointerLeave={hideCursor}
    style={{ '--entry-light': `${smoothstep(.69, .835, progress) * 100}%`,
      opacity: leaving ? 1 - smoothstep(.03, calm ? .8 : .56, departure) : 1 } as CSSProperties}>
    <div className="entrance-track">
      <div className="entrance-frame">
        <Suspense fallback={null}><EntranceParticles progress={progress} calm={calm} /></Suspense>
        <header className="entrance-header">
          <div className="entrance-brand">
            <span className="entrance-mark"><img src={asset('creek-logo.svg')} alt="" /></span>
            <div><span>武道山集</span><small lang="en">WUDAO · MOUNTAIN GATHERING</small></div>
          </div>
          <div className="entrance-controls">
            {showSound && <button className="entrance-sound" type="button" aria-pressed={sound} onClick={onSound}>
              <img src={asset('creek-sound.svg')} alt="" width="14" height="14" />
              <span>{sound ? (zh ? '音軌預留' : 'Audio reserved') : (zh ? '聲音關閉' : 'Sound off')}</span>
            </button>}
            <button className="entrance-language" type="button" aria-label={zh ? '切換為英文' : 'Switch to Traditional Chinese'} onClick={onLanguage}>
              <span data-current={zh}>繁</span><span>/</span><span data-current={!zh}>EN</span>
            </button>
          </div>
        </header>
        <div className="entrance-opening">
          <h1 className="entrance-title entrance-title-1" aria-hidden={captions[0] === 0}
            style={{ opacity: captions[0] }}>{zh ? frames[0].zh : frames[0].en}</h1>
          {wheelHint !== 'hidden' && <div className="entrance-wheel-hint"
            aria-hidden={wheelHint === 'opening' && captions[0] === 0}
            style={{ '--hint-alpha': wheelHint === 'dismissing' ? 1 : captions[0] } as CSSProperties}>
            <span>{zh ? '使用滾輪' : 'Use the scroll wheel'}</span>
            <svg width="16" height="24" viewBox="0 0 16 24" fill="none" aria-hidden="true">
              <rect x="1" y="1" width="14" height="22" rx="7" stroke="currentColor" />
              <path d="M8 5v5" stroke="#f28a78" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>{zh ? '向山進發' : 'Head into the mountains'}</span>
          </div>}
        </div>
        <h1 className="entrance-title entrance-title-2" aria-hidden={captions[1] === 0}
          style={{ opacity: captions[1] }}>{zh ? frames[1].zh : frames[1].en}</h1>
        <div className="entrance-final" aria-hidden={captions[2] === 0} style={{ '--caption-alpha': captions[2] } as CSSProperties}>
          <h1 className="entrance-title entrance-title-3">{zh ? frames[2].zh : frames[2].en}</h1>
          {final && <button className="mountain-enter entrance-cta" type="button" onClick={onEnter} disabled={!ready || leaving}
            style={{ '--cta-alpha': smoothstep(.88, .978, progress) } as CSSProperties}>
            {zh ? '撥雲入山' : 'Enter the mountain'}
            <img src={asset('sunset-arrow.svg')} alt="" width="16" height="16" />
          </button>}
        </div>
        <span className="entrance-cursor" ref={cursor} aria-hidden="true" />
      </div>
    </div>
  </section>;
}
