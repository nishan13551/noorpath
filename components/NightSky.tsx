"use client";
import { useEffect, useRef } from "react";
import type * as Three from "three";

/**
 * A small 3D scene behind the home player: twinkling stars at different
 * depths, a gold crescent and flat desert dunes on the horizon. Built in code
 * (no model files), tinted from the active theme, paused when off-screen or
 * in a background tab, and still when the reader prefers reduced motion.
 */
export default function NightSky({ palette, dark }: { palette: string; dark: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // On data saver or a very slow connection, keep the plain deck art.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return;
    let stop = () => {};
    let cancelled = false;
    // Load the 3D library only once the page itself has finished loading and
    // the browser is idle, so it never delays the player or the text.
    const begin = () =>
      import("three").then((THREE) => {
        if (cancelled) return;
        try {
          stop = start(THREE, el);
          el.classList.add("on");
        } catch {
          // No WebGL: the themed background stays as it is.
        }
      });
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const whenIdle = () => {
      if (typeof requestIdleCallback === "function") idle = requestIdleCallback(begin, { timeout: 2500 });
      // Safari (iPhone) has no idle callback: wait a little longer instead.
      else timer = setTimeout(begin, 3000);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      if (idle) cancelIdleCallback(idle);
      clearTimeout(timer);
      stop();
      el.classList.remove("on");
    };
  }, [palette, dark]);

  return <div ref={host} className="night-sky" aria-hidden="true" />;
}

function start(THREE: typeof Three, el: HTMLDivElement) {
  const css = getComputedStyle(document.documentElement);
  const color = (name: string, fallback: string) => new THREE.Color(css.getPropertyValue(name).trim() || fallback);
  const moonColor = color("--deck-moon", "#f1d28c");
  const duneColor = color("--deck-dune", "#3d241e");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: devicePixelRatio < 2, powerPreference: "low-power" });
  // Phones: a slow, soft sky does not need full sharpness, and drawing fewer
  // pixels keeps scrolling smooth.
  const phone = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.25 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0.6, 6);
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => (disposables.push(item), item);

  // Stars: random positions in a deep box, each with its own twinkle phase.
  const count = 700;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = Math.random() * 12 - 1.2;
    positions[i * 3 + 2] = -3 - Math.random() * 30;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 0.6 + Math.random() * Math.random() * 2.4;
  }
  const starGeometry = keep(new THREE.BufferGeometry());
  starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  starGeometry.setAttribute("phase", new THREE.BufferAttribute(phases, 1));
  starGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  const starMaterial = keep(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, scale: { value: 1 } },
    vertexShader: `
      attribute float phase; attribute float size; uniform float time; uniform float scale; varying float glow;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        glow = 0.55 + 0.45 * sin(time * (0.8 + fract(phase) * 1.6) + phase);
        gl_PointSize = size * scale * (10.0 / -view.z) * (0.8 + glow * 0.4);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying float glow;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vec3(1.0, 0.96, 0.86), a * glow);
      }`,
  }));
  scene.add(new THREE.Points(starGeometry, starMaterial));

  // Crescent: an outer circle with an offset circle cut away, extruded.
  const R = 1, r = 0.84, d = 0.46;
  const ix = (d * d + R * R - r * r) / (2 * d);
  const iy = Math.sqrt(R * R - ix * ix);
  const outer = Math.atan2(iy, ix);
  const inner = Math.atan2(iy, ix - d);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, R, outer, Math.PI * 2 - outer, false);
  shape.absarc(d, 0, r, -inner, inner, true);
  const moonGeometry = keep(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 32 }));
  moonGeometry.center();
  const moonMaterial = keep(new THREE.MeshPhongMaterial({ color: moonColor, emissive: moonColor, emissiveIntensity: 0.55, shininess: 40, specular: 0x554433 }));
  const moon = new THREE.Mesh(moonGeometry, moonMaterial);
  moon.scale.setScalar(0.5);
  moon.rotation.z = 0.5;
  const moonGroup = new THREE.Group();
  moonGroup.add(moon);

  // Soft halo behind the crescent.
  const halo = document.createElement("canvas");
  halo.width = halo.height = 128;
  const ctx = halo.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, `rgba(255,225,160,.55)`);
  gradient.addColorStop(1, "rgba(255,225,160,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const haloTexture = keep(new THREE.CanvasTexture(halo));
  const haloMaterial = keep(new THREE.SpriteMaterial({ map: haloTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const glow = new THREE.Sprite(haloMaterial);
  glow.scale.setScalar(2.2);
  glow.position.z = -0.3;
  moonGroup.add(glow);
  scene.add(moonGroup);

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.4);
  sun.position.set(-2, 3, 4);
  scene.add(sun);

  // Flat desert dunes: layered silhouettes on a level horizon, darker in front.
  const dunes: Three.Mesh[] = [];
  [[-9, 0.35, 1.1, 0.55], [-5, 0.55, 0.7, 0.75], [-2.2, 0.75, 0.45, 1]].forEach(([z, height, wave, shade], layer) => {
    const width = 40;
    const dune = new THREE.Shape();
    dune.moveTo(-width / 2, -4);
    for (let x = -width / 2; x <= width / 2; x += 0.5) {
      dune.lineTo(x, height + Math.sin(x * wave + layer * 2.1) * 0.22 + Math.sin(x * wave * 0.37 + layer) * 0.3);
    }
    dune.lineTo(width / 2, -4);
    const geometry = keep(new THREE.ShapeGeometry(dune));
    const material = keep(new THREE.MeshBasicMaterial({ color: duneColor.clone().multiplyScalar(shade), transparent: true, opacity: 0.55 + layer * 0.2 }));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, -1.9, z);
    scene.add(mesh);
    dunes.push(mesh);
  });

  // An occasional shooting star.
  const trailGeometry = keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.9, 0.35, 0)]));
  const trailMaterial = keep(new THREE.LineBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0 }));
  const trail = new THREE.Line(trailGeometry, trailMaterial);
  scene.add(trail);

  let width = 0, height = 0;
  const resize = () => {
    width = el.clientWidth;
    height = el.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    starMaterial.uniforms.scale.value = Math.min(devicePixelRatio, 2) * (height / 250);
    // Keep the crescent in the upper left of the artwork, whatever its shape.
    const span = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    moonGroup.position.set(-span * camera.aspect * 0.5, span * 0.62, 0);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();

  let pointerX = 0, pointerY = 0;
  const onPointer = (event: PointerEvent) => {
    const box = el.getBoundingClientRect();
    pointerX = ((event.clientX - box.left) / box.width - 0.5) * 2;
    pointerY = ((event.clientY - box.top) / box.height - 0.5) * 2;
  };
  const parent = el.parentElement;
  parent?.addEventListener("pointermove", onPointer);

  let frame = 0, visible = true, shoot = 4, last = 0, scrolled = 0;
  // Skip drawing while the page scrolls, so scrolling gets the whole frame.
  const onScroll = () => (scrolled = performance.now());
  addEventListener("scroll", onScroll, { passive: true });
  const begin = performance.now();
  const draw = (now: number) => {
    const t = (now - begin) / 1000;
    starMaterial.uniforms.time.value = t;
    camera.position.x += (Math.sin(t * 0.07) * 0.5 + pointerX * 0.35 - camera.position.x) * 0.03;
    camera.position.y += (0.6 + Math.sin(t * 0.05) * 0.15 - pointerY * 0.2 - camera.position.y) * 0.03;
    camera.lookAt(0, 0.9, -6);
    moon.rotation.y = Math.sin(t * 0.4) * 0.35;
    moonGroup.position.y += Math.sin(t * 0.6) * 0.0008;
    dunes.forEach((dune, i) => (dune.position.x = Math.sin(t * 0.03 + i) * (0.3 + i * 0.15)));
    // Shooting star: every ~9 seconds, a short streak across the upper sky.
    const phase = t % 9;
    if (phase < 1.1 && t > shoot) {
      trail.position.set(2.4 - phase * 4.2, 3.4 - phase * 1.6, -4);
      trailMaterial.opacity = Math.sin((phase / 1.1) * Math.PI) * 0.8;
    } else {
      trailMaterial.opacity = 0;
    }
    renderer.render(scene, camera);
  };
  // About 30 frames a second is plenty for drifting stars, and halves the work.
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (now - last < 32 || now - scrolled < 180) return;
    last = now;
    draw(now);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still) draw(begin + 20000);
    else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(el);
  document.addEventListener("visibilitychange", run);
  shoot = 4;
  // Compile the shaders off the main thread where the browser allows it, so
  // the first frame does not freeze the page.
  let stopped = false;
  if (renderer.extensions.has("KHR_parallel_shader_compile")) {
    renderer.compileAsync(scene, camera).catch(() => undefined).then(() => {
      if (!stopped) run();
    });
  } else run();

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    seen.disconnect();
    document.removeEventListener("visibilitychange", run);
    removeEventListener("scroll", onScroll);
    parent?.removeEventListener("pointermove", onPointer);
    disposables.forEach((item) => item.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}
