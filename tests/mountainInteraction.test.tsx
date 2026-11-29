import { arenaExperiences } from '../src/experiences/registry';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import App from '../src/MountainApp';
import type MountainWorld from '../src/mountain/MountainWorld';
import { mountainArenas } from '../src/mountain/model';

const renderer = vi.hoisted(() => ({ props: null as ComponentProps<typeof MountainWorld> | null }));
vi.mock('../src/mountain/EntranceParticles', () => ({ default: () => null }));
vi.mock('../src/mountain/MountainWorld', () => ({ default: (props: ComponentProps<typeof MountainWorld>) => {
  renderer.props = props;
  return <div data-testid="world" />;
} }));
beforeEach(() => { localStorage.clear(); Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false }) }); renderer.props = null; });
const originalEntries = Object.values(arenaExperiences).map(definition => definition.entry);
afterEach(() => { Object.values(arenaExperiences).forEach((definition, i) => { definition.entry = originalEntries[i]; }); cleanup(); vi.restoreAllMocks(); });

function scrollEntrance(progress: number) {
  const entrance = screen.getByRole('region', { name: '武道山集入口' });
  Object.defineProperties(entrance, { clientHeight: { value: 900, configurable: true }, scrollHeight: { value: 2700, configurable: true } });
  entrance.scrollTop = 1800 * progress;
  fireEvent.scroll(entrance);
}
async function open() {
  const result = render(<App />);
  await waitFor(() => expect(screen.getByTestId('world')).toBeTruthy());
  act(() => renderer.props!.onReady());
  scrollEntrance(1);
  fireEvent.click(await screen.findByRole('button', { name: '撥雲入山' }));
  act(() => renderer.props!.onOverview());
  return result;
}
const nav = () => within(screen.getByRole('navigation', { name: 'Martial arts clearings' }));

describe('mountain journey UI (renderer boundary mocked)', () => {
  it('starts behind the entrance and waits for the cloud flight before showing exploration', async () => {
    const { container } = render(<App />);
    await waitFor(() => expect(screen.getByTestId('world')).toBeTruthy());
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('welcome');
    expect(screen.queryByRole('navigation')).toBeNull();
    act(() => renderer.props!.onReady());
    fireEvent.keyDown(window, { key: '6' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(renderer.props!.command.sequence).toBe(0);
    expect(screen.getByRole('heading', { name: '山外有山' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '撥雲入山' })).toBeNull();
    scrollEntrance(.5);
    expect(await screen.findByRole('heading', { name: '循著風，去往竹影深處。' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '撥雲入山' })).toBeNull();
    scrollEntrance(1);
    expect(await screen.findByRole('heading', { name: '雲開處，見天地。' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: '撥雲入山' }));
    expect(renderer.props!.command.kind).toBe('begin');
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('arrival');
    expect(screen.queryByRole('navigation')).toBeNull();
    fireEvent.keyDown(window, { key: '1' });
    expect(renderer.props!.command.kind).toBe('begin');
    act(() => renderer.props!.onOverview());
    expect(screen.getByRole('navigation', { name: 'Martial arts clearings' })).toBeTruthy();
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('overview');
  });

  it('selects all six clearings via index and bottom rail, waits for arrival and remembers visits', async () => {
    const { container } = await open();
    for (const a of mountainArenas) {
      if (container.querySelector('nav[aria-label="Martial arts clearings"]')) {
        fireEvent.click(nav().getByRole('button', { name: new RegExp(a.cn) }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: '山集索引' }));
        const indexDialog = screen.getByRole('dialog', { name: '全境索引菜單' });
        fireEvent.click(within(indexDialog).getByRole('button', { name: new RegExp(a.cn) }));
      }
      expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('approach');
      expect(renderer.props!.command.id).toBe(a.id);
      expect(renderer.props!.arena?.id).toBe(a.id);
      act(() => renderer.props!.onArrive(a.id));
      expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('details');
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(a.cn);
    }
    fireEvent.click(screen.getByRole('button', { name: /返回山圖/ }));
    act(() => renderer.props!.onOverview());
    expect(screen.getByLabelText('已尋訪 6/6')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('wudao:mountain-visits:v1')!)).toHaveLength(6);
  });

  it('gates the sumo game on the settled ready shot and returns to it on exit', async () => {
    arenaExperiences.sumo.entry = { kind: 'react', load: async () => ({ default: ({ onExit }) => <button onClick={onExit}>Exit sumo project</button> }) };
    await open();
    fireEvent.keyDown(window, { key: '5' });
    act(() => renderer.props!.onArrive('sumo'));
    expect(screen.getByRole('heading', { name: '土俵' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /進入相撲/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '撒鹽' }));
    act(() => renderer.props!.onFilmShotReady(1));
    fireEvent.click(screen.getByRole('button', { name: '仕切' }));
    expect((screen.getByRole('button', { name: /進入相撲/ }) as HTMLButtonElement).disabled).toBe(true);
    act(() => renderer.props!.onFilmShotReady(2));
    fireEvent.click(screen.getByRole('button', { name: /進入相撲/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => renderer.props!.onChapter());
    fireEvent.click(await screen.findByRole('button', { name: 'Exit sumo project' }));
    act(() => renderer.props!.onChapter());
    expect(screen.getByRole('heading', { name: '仕切' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /進入相撲/ }));
  });

  it('walks through the boxing shots and lets an unavailable game return to strength', async () => {
    arenaExperiences.boxing.entry = null;
    await open();
    fireEvent.keyDown(window, { key: '4' });
    act(() => renderer.props!.onArrive('boxing'));
    expect(screen.getByRole('heading', { name: '空擊' })).toBeTruthy();
    act(() => renderer.props!.onFilmShotEnd(0));
    expect(screen.getByRole('heading', { name: '找拍' })).toBeTruthy();
    act(() => renderer.props!.onFilmShotReady(1));
    act(() => renderer.props!.onFilmShotEnd(1));
    const enter = screen.getByRole('button', { name: /進入拳擊/ }) as HTMLButtonElement;
    expect(enter.disabled).toBe(true);
    act(() => renderer.props!.onFilmShotReady(2));
    fireEvent.click(enter);
    act(() => renderer.props!.onChapter());
    expect(screen.getByRole('heading', { name: '拳擊體驗籌備中' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /退出拳擊/ }));
    act(() => renderer.props!.onChapter());
    expect(screen.getByRole('heading', { name: '蓄勢' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /進入拳擊/ }));
  });

  it('opens the separate Kendo game only after the particle transition and removes it on exit', async () => {
    const { container } = await open();
    fireEvent.keyDown(window, { key: '6' });
    expect(renderer.props!.command.id).toBe('kendo');
    act(() => renderer.props!.onArrive('kendo'));
    expect(screen.getByRole('heading', { name: '石間' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /02.*穿竹/ }));
    expect(renderer.props!.kendoShot).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: /03.*風決/ }));
    expect(screen.getByRole('heading', { name: '風決' })).toBeTruthy();
    expect(screen.queryByTitle('WingBrone · 御風')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /進入御風/ }));
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('opening');
    act(() => renderer.props!.onChapter());
    expect(screen.getByTitle('WingBrone · 御風').getAttribute('src')).toContain('experiences/wingbrone/index.html');
    fireEvent.click(screen.getByRole('button', { name: /退出御風/ }));
    expect(screen.queryByTitle('WingBrone · 御風')).toBeNull();
    act(() => renderer.props!.onChapter());
    expect(screen.getByRole('region', { name: '劍道' })).toBeTruthy();
  });

  it('launches a configured boxing game through the same entry and returns to strength', async () => {
    arenaExperiences.boxing.entry = { kind: 'react', load: async () => ({ default: ({ onExit }) => <button onClick={onExit}>Exit boxing project</button> }) };
    const { container } = await open();
    fireEvent.click(nav().getByRole('button', { name: /拳擊/ }));
    act(() => renderer.props!.onArrive('boxing'));
    fireEvent.click(screen.getByRole('button', { name: /跳至蓄勢/ }));
    act(() => renderer.props!.onFilmShotReady(2));
    fireEvent.click(screen.getByRole('button', { name: /進入拳擊/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => renderer.props!.onChapter());
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('game');
    fireEvent.click(await screen.findByRole('button', { name: 'Exit boxing project' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => renderer.props!.onChapter());
    expect(screen.getByRole('region', { name: '拳擊' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '蓄勢' })).toBeTruthy();
  });

  it('ignores a stale arrival when a newer clearing has been requested', async () => {
    const { container } = await open();
    fireEvent.click(nav().getByRole('button', { name: /詠春/ }));
    fireEvent.click(nav().getByRole('button', { name: /拳擊/ }));
    act(() => renderer.props!.onArrive('wingchun'));
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('approach');
    expect(screen.getByLabelText('已尋訪 0/6')).toBeTruthy();
    act(() => renderer.props!.onArrive('boxing'));
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('details');
    fireEvent.click(screen.getByRole('button', { name: /返回山圖/ }));
    act(() => renderer.props!.onOverview());
    expect(screen.getByLabelText('已尋訪 1/6')).toBeTruthy();
  });

  it.each(['shaolin', 'wingchun', 'taekwondo'] as const)('keeps the three-step asymmetric editorial guide after %s scenes and returns from the game', async (id) => {
    arenaExperiences[id].entry = { kind: 'react', load: async () => ({ default: ({ onExit }) => <button onClick={onExit}>Exit chapter project</button> }) };
    const { container } = await open();
    const arena = mountainArenas.find(a => a.id === id)!;
    fireEvent.click(nav().getByRole('button', { name: new RegExp(arena.cn) }));
    act(() => renderer.props!.onArrive(id));
    act(() => renderer.props!.onFilmShotEnd(0));
    act(() => renderer.props!.onFilmShotReady(1));
    act(() => renderer.props!.onFilmShotEnd(1));
    const guide = screen.getByRole('button', { name: /查看本章導覽/ }) as HTMLButtonElement;
    expect(guide.disabled).toBe(true);
    act(() => renderer.props!.onFilmShotReady(2));
    fireEvent.click(guide);
    expect(container.querySelector('.full-story')).toBeTruthy();
    expect(container.querySelectorAll('.chapter-guide-steps article')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: /進入體驗/ }));
    act(() => renderer.props!.onChapter());
    fireEvent.click(await screen.findByRole('button', { name: 'Exit chapter project' }));
    act(() => renderer.props!.onChapter());
    expect(document.activeElement?.id).toBe('chapter-guide-enter');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(container.querySelector('.full-story')).toBeNull();
    expect(screen.getByRole('button', { name: /查看本章導覽/ })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('returning');
    expect(renderer.props!.command.kind).toBe('return');
    act(() => renderer.props!.onOverview());
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('overview');
    expect(screen.getByLabelText('已尋訪 1/6')).toBeTruthy();
  });

  it('supports full-screen index menu, density, calm mode, pause, language and numeric shortcuts', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: '山集索引' }));
    const indexDialog = screen.getByRole('dialog', { name: '全境索引菜單' });
    fireEvent.click(within(indexDialog).getByRole('button', { name: '疏', exact: true }));
    expect(renderer.props!.quality).toBe('airy');
    fireEvent.click(within(indexDialog).getByRole('button', { name: /靜息模式/ }));
    expect(renderer.props!.calm).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '全境索引菜單' })).toBeNull();
    fireEvent.keyDown(window, { key: '3' });
    expect(renderer.props!.command.id).toBe('taekwondo');
    act(() => renderer.props!.onArrive('taekwondo'));
    fireEvent.click(screen.getByRole('button', { name: /繼續畫卷/ }));
    expect(renderer.props!.filmPaused).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /暫停畫卷/ }));
    expect(renderer.props!.filmPaused).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Taekwondo');
  });

  it('keeps reserved audio disabled and hides the unavailable audio control', async () => {
    await open();
    const events: CustomEvent[] = [];
    const listen = (event: Event) => events.push(event as CustomEvent);
    window.addEventListener('wudao:audio', listen);
    expect(screen.queryByRole('button', { name: '聲音關閉' })).toBeNull();
    expect(screen.queryByText('音軌預留')).toBeNull();
    act(() => renderer.props!.onHover('shaolin'));
    fireEvent.click(nav().getByRole('button', { name: /少林/ }));
    act(() => renderer.props!.onArrive('shaolin'));
    act(() => renderer.props!.onPullBack());
    expect(events.map((e) => e.detail.kind)).toEqual(['near', 'enter', 'leave']);
    expect(events.every((e) => !e.detail.enabled)).toBe(true);
    window.removeEventListener('wudao:audio', listen);
  });

  it('keeps arena introductions usable if the 3D renderer fails', async () => {
    await open();
    act(() => renderer.props!.onError('WebGL unavailable'));
    expect(screen.getByRole('alert').textContent).toContain('三維場景暫時無法顯示');
    fireEvent.click(nav().getByRole('button', { name: /相撲/ }));
    expect(screen.getByRole('region', { name: '相撲' })).toBeTruthy();
  });

  it('closes help with Escape before changing the camera state', async () => {
    const { container } = await open();
    fireEvent.click(screen.getByRole('button', { name: /操作說明/ }));
    expect(screen.getByRole('complementary', { name: '操作說明' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(container.querySelector('main')?.getAttribute('data-phase')).toBe('overview');
  });
});
