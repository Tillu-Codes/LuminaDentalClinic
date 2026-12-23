import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Tooth turntable video.
 *
 * `tooth-alpha.webm` is the cleaned source clip: transparent background (VP9 + alpha),
 * seamless 9.5 s loop. `tooth-key.mp4` is the same loop flattened onto black (straight
 * tooth colors, hard silhouette) for browsers without VP9 alpha (Safari / iOS); the
 * shader luma-keys it back out.
 */
const VIDEO_ALPHA_URL = "/videos/tooth-alpha.webm";
const VIDEO_KEY_URL = "/videos/tooth-key.mp4";
const VIDEO_ASPECT = 960 / 540;

/**
 * World-space size of the video plane. The tooth fills ~76% of the video height,
 * which matches how large it sat inside the old sprite-sheet plane.
 */
const PLANE_HEIGHT = 3.9;
const PLANE_WIDTH = PLANE_HEIGHT * VIDEO_ASPECT;
const BASE_Y = 0.12;

/** Seconds of video per dragged pixel (one loop per ~530px drag). */
const SCRUB_SPEED = 0.018;

/** Auto-rotation speed of the floating shapes in radians per second. */
const AUTO_SPIN = 0.3;
/** Radians of parallax rotation per dragged pixel. */
const DRAG_SPEED = 0.012;

/**
 * Turntable sprite sheet used only when video/WebGL cannot run:
 * 6 columns x 4 rows = 24 frames covering one full turn, 192x256 per cell.
 */
const SHEET_URL = "/images/tooth-sheet.png";
const FRAMES = 24;
const COLS = 6;
const ROWS = 4;

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/** Safari and iOS cannot decode VP9 alpha, so they get the luma-keyed MP4. */
function needsKeyedVideo() {
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari\//.test(ua) && !/Chrome\/|Chromium\/|Edg\/|OPR\/|Android/.test(ua);
  if (isIOS || isSafari) return true;
  try {
    return document.createElement("video").canPlayType('video/webm; codecs="vp9"') === "";
  } catch {
    return false;
  }
}

export default function ToothScene({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (!webglOk()) {
      setFallback(true);
      return;
    }
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFallback(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = false;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0.2, 7.2);

    // lights: warm key + coral rim (for the floating shapes)
    const key = new THREE.DirectionalLight(0xfff1e6, 2.2);
    key.position.set(3, 4, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0xf2705a, 60, 20);
    rim.position.set(-4, -1, -2);
    scene.add(rim);
    const rim2 = new THREE.PointLight(0xffc9a8, 35, 20);
    rim2.position.set(4, 2, -3);
    scene.add(rim2);

    const rig = new THREE.Group();
    scene.add(rig);

    // tooth turntable: the cleaned video sampled as a texture on a camera-facing plane.
    // The <video> element stays invisible in the DOM so every browser keeps decoding frames.
    const keyed = needsKeyedVideo();
    const video = document.createElement("video");
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.tabIndex = -1;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("aria-hidden", "true");
    video.setAttribute("disablepictureinpicture", "");
    video.src = keyed ? VIDEO_KEY_URL : VIDEO_ALPHA_URL;
    video.style.cssText = "position:absolute;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;";
    el.appendChild(video);

    const videoTex = new THREE.VideoTexture(video);
    videoTex.colorSpace = THREE.NoColorSpace; // pass video colors straight through
    videoTex.minFilter = THREE.LinearFilter;
    videoTex.magFilter = THREE.LinearFilter;
    videoTex.generateMipmaps = false;
    videoTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const toothMat = new THREE.ShaderMaterial({
      uniforms: {
        uVideo: { value: videoTex },
        uKeyed: { value: keyed ? 1 : 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uVideo;
        uniform float uKeyed;
        varying vec2 vUv;

        void main() {
          vec4 c = texture2D(uVideo, vUv);
          vec3 rgb;
          float alpha;
          if (uKeyed > 0.5) {
            // MP4 fallback: straight teeth on black. The key edge sits below the darkest
            // tooth pixel (lum ~0.45) and above any codec noise in the black background.
            float lum = max(c.r, max(c.g, c.b));
            alpha = smoothstep(0.08, 0.30, lum);
            rgb = c.rgb * alpha;
          } else {
            // WebM alpha: straight RGB + coverage; premultiply for clean edge blending.
            alpha = c.a;
            rgb = c.rgb * c.a;
          }
          gl_FragColor = vec4(rgb, alpha);
        }
      `,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const toothGroup = new THREE.Group();
    toothGroup.position.y = BASE_Y;
    scene.add(toothGroup);
    const tooth = new THREE.Mesh(new THREE.PlaneGeometry(PLANE_WIDTH, PLANE_HEIGHT), toothMat);
    tooth.visible = false; // shown once the first video frame is decoded
    toothGroup.add(tooth);

    // floating glossy shapes around the tooth
    const coral = new THREE.MeshPhysicalMaterial({ color: 0xf2705a, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
    const cream = new THREE.MeshPhysicalMaterial({ color: 0xffe8d8, roughness: 0.2, clearcoat: 1 });
    const peach = new THREE.MeshPhysicalMaterial({ color: 0xffb59e, roughness: 0.3, clearcoat: 0.8 });
    const floaters: { m: THREE.Mesh; base: THREE.Vector3; speed: number; phase: number; spin: number }[] = [];
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], s: number, speed: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.scale.setScalar(s);
      rig.add(m);
      floaters.push({ m, base: m.position.clone(), speed, phase: Math.random() * 6, spin: (Math.random() - 0.5) * 0.8 });
    };
    const sph = new THREE.SphereGeometry(1, 40, 40);
    const tor = new THREE.TorusGeometry(1, 0.38, 32, 64);
    const cap = new THREE.CapsuleGeometry(0.35, 0.9, 12, 24);
    add(sph, coral, [-2.3, 1.5, -0.5], 0.34, 0.9);
    add(sph, cream, [2.5, 1.2, 0.3], 0.22, 1.2);
    add(tor, peach, [2.4, -1.2, -0.6], 0.42, 0.7);
    add(cap, coral, [-2.5, -1.3, 0.2], 0.4, 1.0);
    add(sph, peach, [0.9, 2.3, -1.2], 0.18, 1.4);
    if (!isMobile) {
      add(sph, cream, [-1.4, -2.2, 0.6], 0.16, 1.1);
      add(tor, coral, [-3.1, 0.2, -1.4], 0.26, 0.8);
    }

    // sparkles
    const sparkGeo = new THREE.BufferGeometry();
    const n = isMobile ? 40 : 90;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 2.2 + Math.random() * 2.2;
      const a = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 5;
      arr[i * 3 + 2] = Math.sin(a) * r * 0.5 - 1;
    }
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.045, transparent: true, opacity: 0.85 }));
    scene.add(sparks);

    // interaction state
    let targetAngle = 0;
    let angle = 0;
    let vel = 0;
    let dragging = false;
    let lastX = 0;
    let px = 0;
    let py = 0;
    let scrollTilt = 0;
    let hover = 0;
    const canvas = renderer.domElement;

    // playback state: the clip autoplays while in view; dragging pauses and scrubs it
    let alive = true;
    let disposed = false;
    let ready = false;
    let inView = true;
    let teardown = () => {};

    const startVideo = () => {
      if (!ready || reduce || dragging || !inView || document.hidden) return;
      const p = video.play();
      if (p) p.catch(() => {});
    };
    const stopVideo = () => {
      if (!video.paused) video.pause();
    };
    const scrubBy = (seconds: number) => {
      if (!ready) return;
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      if (!dur) return;
      let t = (video.currentTime + seconds) % dur;
      if (t < 0) t += dur;
      video.currentTime = Math.min(t, dur - 0.001);
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      vel = 0;
      canvas.setPointerCapture?.(e.pointerId);
      canvas.style.cursor = "grabbing";
      stopVideo(); // pause while scrubbing
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        vel = dx * DRAG_SPEED;
        targetAngle += vel;
        scrubBy(dx * SCRUB_SPEED);
      }
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = "grab";
      startVideo(); // resume from wherever the drag left the clip
    };
    const onEnter = () => (hover = 1);
    const onLeave = () => {
      hover = 0;
      px = 0;
      py = 0;
    };
    const onKick = () => startVideo(); // retry playback after a blocked autoplay
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("pointerdown", onKick, { passive: true });
    window.addEventListener("keydown", onKick);
    canvas.addEventListener("pointerenter", onEnter);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.style.cursor = "grab";

    const onScroll = () => {
      scrollTilt = Math.min(1.2, window.scrollY / 700);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h);
      const aspect = w / h;
      camera.aspect = aspect;
      // Single-column (mobile) canvases are wide and short, so pull the camera in
      // to keep the tooth large; two-column desktop keeps its original framing.
      const isMd = window.matchMedia("(min-width: 768px)").matches;
      camera.position.z = aspect < 0.9 ? 11.5 : isMd ? 9.6 : 7.8;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) startVideo();
      else stopVideo();
    });
    io.observe(el);

    const onLoaded = () => {
      if (!alive) return;
      ready = true;
      tooth.visible = true;
      videoTex.needsUpdate = true;
      startVideo();
    };
    const onSeeked = () => {
      if (alive) videoTex.needsUpdate = true; // keep the scrub frame in sync while paused
    };
    const onError = () => {
      if (!alive) return;
      teardown();
      setFallback(true);
    };
    const onVisibility = () => {
      if (document.hidden) stopVideo();
      else startVideo();
    };
    video.addEventListener("loadeddata", onLoaded);
    video.addEventListener("canplay", onLoaded);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    document.addEventListener("visibilitychange", onVisibility);
    video.load();

    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const frames = dt * 60;
      if (!dragging) {
        targetAngle += (reduce ? 0 : AUTO_SPIN * dt) + vel * 0.92 * frames;
        vel *= Math.pow(0.94, frames);
      }
      angle += (targetAngle - angle) * (1 - Math.pow(0.9, frames));

      rig.rotation.y = angle;
      rig.rotation.x += ((py * 0.25 + scrollTilt * 0.5) - rig.rotation.x) * 0.06;
      rig.rotation.z += ((-px * 0.08) - rig.rotation.z) * 0.06;

      const s = 1.0 + hover * 0.05;
      toothGroup.scale.setScalar(toothGroup.scale.x + (s - toothGroup.scale.x) * 0.08);
      toothGroup.position.y = BASE_Y + (reduce ? 0 : Math.sin(t * 1.1) * 0.08);
      toothGroup.rotation.x += ((py * 0.16 + scrollTilt * 0.28) - toothGroup.rotation.x) * 0.06;
      toothGroup.rotation.z += ((-px * 0.08) - toothGroup.rotation.z) * 0.06;

      floaters.forEach((f) => {
        if (!reduce) {
          f.m.position.y = f.base.y + Math.sin(t * f.speed + f.phase) * 0.18;
          f.m.position.x = f.base.x + px * 0.25 * f.speed;
          f.m.rotation.x += 0.004 * f.spin * 4;
          f.m.rotation.y += 0.006 * f.spin * 4;
        }
      });
      sparks.rotation.y = t * 0.03;
      rim.position.x = -4 + px * 2;
      rim.position.y = -1 - py * 2;
      renderer.render(scene, camera);
    };
    loop();

    teardown = () => {
      if (disposed) return;
      disposed = true;
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("pointerdown", onKick);
      window.removeEventListener("keydown", onKick);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerenter", onEnter);
      canvas.removeEventListener("pointerleave", onLeave);
      video.removeEventListener("loadeddata", onLoaded);
      video.removeEventListener("canplay", onLoaded);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
      if (video.paused === false) video.pause();
      video.removeAttribute("src");
      video.load(); // release the decoder
      if (video.parentNode === el) el.removeChild(video);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      [coral, cream, peach].forEach((m) => m.dispose());
      toothMat.dispose();
      videoTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvas.parentNode === el) el.removeChild(canvas);
    };

    return () => {
      alive = false;
      teardown();
    };
  }, []);

  return (
    <div ref={host} className={className} aria-label="Interactive 3D tooth. Drag to spin it." role="img">
      {fallback && <ToothFallback />}
    </div>
  );
}

/** Last-resort fallback (no WebGL2 / video failed): the sprite sheet cycled with CSS background-position. */
function ToothFallback() {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0;
    let angle = 0;
    let vel = 0;
    let dragging = false;
    let lastX = 0;
    let last = performance.now();
    let raf = 0;

    const paint = () => {
      const turn = angle / (Math.PI * 2);
      const i = Math.floor((((turn % 1) + 1) % 1) * FRAMES) % FRAMES;
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      el.style.backgroundPosition = `${(col / (COLS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`;
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const frames = dt * 60;
      if (!dragging) {
        target += (reduce ? 0 : AUTO_SPIN * dt) + vel * 0.92 * frames;
        vel *= Math.pow(0.94, frames);
      }
      angle += (target - angle) * (1 - Math.pow(0.9, frames));
      paint();
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      vel = 0;
      el.setPointerCapture?.(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      vel = dx * DRAG_SPEED;
      target += vel;
    };
    const onUp = () => {
      dragging = false;
      el.style.cursor = "grab";
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    el.style.cursor = "grab";
    paint();
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div
        ref={frame}
        style={{
          height: "60%",
          aspectRatio: "192 / 256",
          backgroundImage: `url(${SHEET_URL})`,
          backgroundSize: "600% 400%",
          backgroundRepeat: "no-repeat",
          touchAction: "pan-y",
        }}
      />
    </div>
  );
}
