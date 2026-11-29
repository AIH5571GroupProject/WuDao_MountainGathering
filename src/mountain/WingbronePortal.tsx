import { useEffect, useRef, useState } from 'react';
import { wingbroneUrl } from './transition';

export function WingbronePortal({ language, onClose }: { language: 'zh' | 'en'; onClose: () => void }) {
  const tx = (zh: string, en: string) => language === 'zh' ? zh : en;
  const [attempt, setAttempt] = useState(0), [status, setStatus] = useState<'loading' | 'ready' | 'slow'>('loading');
  const frame = useRef<HTMLIFrameElement>(null), close = useRef<HTMLButtonElement>(null);
  const url = wingbroneUrl(import.meta.env.BASE_URL, location.protocol);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus();
    return () => previous?.focus();
  }, []);
  useEffect(() => {
    setStatus('loading');
    const timer = window.setTimeout(() => setStatus(s => s === 'ready' ? s : 'slow'), 20000);
    const message = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== new URL(url, location.href).origin) return;
      if (event.data?.type === 'wingbrone:ready') { setStatus('ready'); window.clearTimeout(timer); }
      if (event.data?.type === 'wingbrone:error') { setStatus('slow'); window.clearTimeout(timer); }
    };
    window.addEventListener('message', message);
    return () => { window.clearTimeout(timer); window.removeEventListener('message', message); };
  }, [attempt, url]);
  return <section className="game-portal" role="dialog" aria-modal="true" aria-label={tx('劍道 · 御風', 'Kendo · Windborne')}>
    <div className="game-toolbar">
      <button className="editorial-hairline-btn" ref={close} onClick={onClose}>← {tx('退出御風 · 返回劍道', 'Leave Windborne · Back to Kendo')}</button>
      <span>{tx('劍道 / 御風台', 'KENDO / WINDBORNE')} <i>WINGBRONE</i></span>
      <a className="editorial-hairline-link" href={url} target="_blank" rel="noopener noreferrer">{tx('獨立視窗', 'Open separately')} ↗</a>
    </div>
    <iframe key={attempt} ref={frame} src={url} title="WingBrone · 御風" allow="camera; fullscreen" referrerPolicy="strict-origin-when-cross-origin"
      onError={() => setStatus('slow')} onLoad={() => { if (location.protocol === 'file:') setStatus('ready'); }} />
    {status !== 'ready' && <div className="game-loading" role="status">
      <p>{status === 'loading' ? tx('竹影正在聚攏，御風即將開啟…', 'The grove is gathering. Windborne is loading…') : tx('體驗仍未就緒，可重試或在獨立視窗打開。', 'The game is not ready yet. Retry or open it separately.')}</p>
      {status === 'slow' && <button className="editorial-hairline-btn" onClick={() => setAttempt(a => a + 1)}>{tx('重新載入', 'Try again')}</button>}
    </div>}
    <div className="game-footnote">{tx('體驗內 Esc 暫停 · 左上角退出並返回 · 離開時關閉互動與鏡頭', 'Esc pauses the game · Use the top-left button to return · Leaving closes the game and camera')}</div>
  </section>;
}
