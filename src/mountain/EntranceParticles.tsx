import { useEffect, useRef } from 'react';
import { CatmullRomCurve3, Color, FogExp2, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { makeEntranceAtmosphere } from './entranceAtmosphere';
import { makeEntranceScenery } from './entranceScenery';
import { smoothstep } from './model';

// The scenery is fixed in world space along the creek and the climb.
const route = new CatmullRomCurve3([
  new Vector3(0, 1.65, 9), new Vector3(-.45, 1.8, -2), new Vector3(.52, 2.1, -13),
  new Vector3(.15, 2.55, -24), new Vector3(-.95, 3.35, -36), new Vector3(-.4, 5.75, -50),
  new Vector3(.85, 10.2, -63), new Vector3(.7, 14.3, -79), new Vector3(0, 16.1, -93),
]);

const creekAir = new Color('#626B56');
const forestAir = new Color('#515B4A');
const summitAir = new Color('#EDE3BD');

export default function EntranceParticles({ progress, calm }: { progress: number; calm: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<(() => void) | null>(null);
  const current = useRef(progress);
  current.current = progress;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas: element, alpha: true, antialias: false });
    } catch {
      return;
    }
    const scene = new Scene();
    const fog = new FogExp2(creekAir, .033);
    scene.fog = fog;
    const camera = new PerspectiveCamera(54, 1, .10, 330);
    const atmosphere = makeEntranceAtmosphere();
    const scenery = makeEntranceScenery(fog);
    scene.add(...atmosphere.objects, ...scenery.objects);
    const position = new Vector3(), direction = new Vector3();
    let frame = 0, previous = 0, lastProgress = current.current, wind = 0, speed = 0;

    const render = (now: number) => {
      const delta = previous ? Math.min((now - previous) / 1000, .05) : 0;
      previous = now;
      const value = current.current;
      const speedTarget = delta ? Math.min(2.4, Math.abs(value - lastProgress) / delta) : 0;
      speed += (speedTarget - speed) * (1 - Math.exp(-delta * 8));
      wind += delta * (1 + speed * 1.6);
      const forest = smoothstep(.25, .48, value) * (1 - smoothstep(.67, .83, value));
      const clearingLight = smoothstep(.62, .93, value);
      fog.color.copy(creekAir).lerp(forestAir, forest).lerp(summitAir, clearingLight);
      fog.density = .040 + forest * .009 - clearingLight * .018;

      if (value !== lastProgress || delta === 0) {
        route.getPoint(value, position);
        route.getTangent(value, direction);
        const streamView = 1 - smoothstep(0, .23, value);
        const pitch = -.12 + direction.y * .71 - streamView * .035;
        camera.position.copy(position);
        camera.position.y += .62 + Math.sin(value * Math.PI) * .40 - streamView * .65;
        camera.lookAt(position.x + direction.x * 3.8, camera.position.y + pitch * 6, position.z - 6);
      }
      lastProgress = value;
      atmosphere.animate(forest, clearingLight);
      scenery.animate(wind, value, forest, clearingLight, camera.position);
      renderer.render(scene, camera);
    };
    redraw.current = () => render(0);
    const update = (now: number) => {
      render(now);
      frame = requestAnimationFrame(update);
    };
    const resize = () => {
      const width = Math.max(1, element.clientWidth), height = Math.max(1, element.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      atmosphere.resize(camera.aspect);
      scenery.resize(height * dpr * .5 / Math.tan(camera.fov * Math.PI / 360));
      if (calm) redraw.current?.();
    };
    resize();
    if (!calm) frame = requestAnimationFrame(update);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      redraw.current = null;
      scenery.dispose();
      atmosphere.dispose();
      renderer.dispose();
    };
  }, [calm]);

  useEffect(() => { if (calm) redraw.current?.(); }, [calm, progress]);
  return <canvas ref={canvas} className="entrance-particles" aria-hidden="true" />;
}
