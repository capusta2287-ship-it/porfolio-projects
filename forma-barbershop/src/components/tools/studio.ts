import {
  ACESFilmicToneMapping,
  DataTexture,
  DirectionalLight,
  EquirectangularReflectionMapping,
  FloatType,
  Group,
  Mesh,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  WebGLRenderer,
} from "three";
import { brush, razor, shears } from "./models";

// Panoramic studio: two vertical softboxes, a roof strip and an amber edge light.
// Built once at low resolution, so the metal needs no HDR download.
function studioLights() {
  const w = 256,
    h = 128;
  const pixels = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      const strip = (center: number, width: number) =>
        Math.max(0, 1 - Math.abs(u - center) / width);
      const light =
        0.015 +
        0.08 * v +
        Math.pow(strip(0.12, 0.062), 2) * 6 +
        strip(0.715, 0.031) * 2 +
        strip(0.856, 0.039) * 5 +
        (v > 0.7 && v < 0.82 ? 2.45 : 0) +
        (v > 0.24 && v < 0.28 ? 1.9 : 0);
      const warm = strip(0.42, 0.023) * 4;
      pixels.set(
        [
          light + warm,
          light * 1.03 + warm * 0.24,
          light * 1.1 + warm * 0.055,
          1,
        ],
        (y * w + x) * 4,
      );
    }
  const map = new DataTexture(pixels, w, h, RGBAFormat, FloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

export function mount(
  canvas: HTMLCanvasElement,
  index: number,
  large: boolean,
  status: (ready: boolean) => void,
) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    failIfMajorPerformanceCaveat: !large,
  });
  if (!context) return;
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new Scene(),
    carrier = new Group();
  const camera = new PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.z = 14;
  scene.environment = studioLights();
  const key = new DirectionalLight(0xfffaff, 1.56);
  key.position.set(-2, 6, 4);
  const rim = new DirectionalLight(0xff6623, 3);
  rim.position.set(6, 1, -2);
  const instruments = [shears, razor, brush];
  let { model, pose } = instruments[index]();
  scene.add(carrier, key, rim);
  carrier.add(model);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let inView = false,
    frame = 0,
    last = 0;
  let yaw = 0,
    pitch = 0,
    tiltX = 0,
    tiltY = 0,
    hover = 0;
  let animatedYaw = 0,
    animatedPitch = 0,
    squeeze = 0,
    scroll = 0,
    distance = 0;
  let start: { x: number; y: number; yaw: number; pitch: number } | undefined;
  // The first frame matches the prerendered poster. Only animate subsequent changes.
  let intro = 1;
  let lost = false;
  if (!large && canvas.matches(":hover") && !reduced.matches) hover = 1;
  const hero = canvas.closest<HTMLElement>(".hero");
  function draw(ms: number) {
    frame = 0;
    if (!inView || document.hidden || lost) return;
    const dt = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    const ease = reduced.matches ? 1 : 1 - Math.exp(-dt * 9.5);
    const targetX = tiltX + pitch,
      targetY = tiltY + yaw;
    intro = reduced.matches ? 1 : Math.min(1, intro + dt / 0.78);
    const entry = (1 - intro) ** 3;
    animatedYaw += (targetY - animatedYaw) * ease;
    animatedPitch += (targetX - animatedPitch) * ease;
    squeeze += (hover - squeeze) * ease;
    distance += (scroll - distance) * ease;
    carrier.rotation.set(
      0.245 + animatedPitch,
      -0.27 + animatedYaw + entry * 0.73,
      -0.08 - entry * 0.18 + distance * 0.7,
    );
    carrier.scale.setScalar(1 - entry * 0.1);
    pose(squeeze * 0.93 + entry * 0.3);
    renderer.render(scene, camera);
    if (!canvas.dataset.ready) {
      canvas.dataset.ready = "true";
      status(true);
    }
    const error =
      Math.abs(targetX - animatedPitch) +
      Math.abs(targetY - animatedYaw) +
      Math.abs(hover - squeeze) +
      Math.abs(scroll - distance);
    if (intro < 1 || error > 0.002) wake();
  }
  function wake() {
    if (inView && !frame && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    // Keep the full rotating envelope inside the viewport, including the razor tip.
    const span = large ? 7.4 : 6.55;
    carrier.position.y = large ? 0 : index === 1 ? 0.7 : 0;
    camera.aspect = w / h;
    camera.fov =
      (2 * Math.atan(span / (camera.position.z * camera.aspect)) * 180) /
      Math.PI;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setSize(w, h, false);
    wake();
  }
  function onScroll() {
    if (!hero || large || reduced.matches || !inView) return;
    scroll = Math.min(
      1,
      Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight),
    );
    wake();
  }
  function down(e: PointerEvent) {
    if (!large) return;
    start = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (start) {
      yaw = start.yaw + ((e.clientX - start.x) * 6) / canvas.clientWidth;
      pitch = start.pitch + ((e.clientY - start.y) * 6) / canvas.clientHeight;
    } else if (e.pointerType === "mouse" && !reduced.matches) {
      const box = canvas.getBoundingClientRect();
      tiltX = ((e.clientY - box.top) / box.height - 0.5) * 0.8;
      tiltY = ((e.clientX - box.left) / box.width - 0.5) * 1.3;
      hover = 1;
    }
    wake();
  }
  function leave() {
    start = undefined;
    hover = tiltX = tiltY = 0;
    wake();
  }
  function turn(e: KeyboardEvent) {
    if (!large) return;
    switch (e.key) {
      case "ArrowLeft":
        yaw -= 0.4;
        break;
      case "ArrowRight":
        yaw += 0.4;
        break;
      case "ArrowDown":
        pitch += 0.4;
        break;
      case "ArrowUp":
        pitch -= 0.4;
        break;
      case "Home":
        leave();
        yaw = pitch = 0;
        break;
      default:
        return;
    }
    e.preventDefault();
    wake();
  }
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) {
      onScroll();
      wake();
    }
  });
  const size = new ResizeObserver(resize);
  const events = new AbortController();
  const { signal } = events;
  visibility.observe(canvas);
  size.observe(canvas);
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener("pointerdown", down, { signal });
  canvas.addEventListener("pointerup", leave, { signal });
  canvas.addEventListener("pointercancel", leave, { signal });
  canvas.addEventListener("pointerleave", leave, { signal });
  canvas.addEventListener("keydown", turn, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      delete canvas.dataset.ready;
      lost = true;
      status(false);
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      lost = false;
      wake();
    },
    { signal },
  );
  document.addEventListener("visibilitychange", wake, { signal });
  if (!large)
    window.addEventListener("scroll", onScroll, { passive: true, signal });
  function release() {
    carrier.remove(model);
    const materials = new Set<unknown>();
    model.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        if (!materials.has(object.material)) {
          object.material.dispose();
          materials.add(object.material);
        }
      }
    });
  }
  return {
    change(next: number) {
      if (next === index) return;
      release();
      index = next;
      ({ model, pose } = instruments[index]());
      carrier.add(model);
      leave();
      intro = yaw = pitch = animatedYaw = animatedPitch = squeeze = 0;
      resize();
    },
    dispose() {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      size.disconnect();
      events.abort();
      delete canvas.dataset.ready;
      release();
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
