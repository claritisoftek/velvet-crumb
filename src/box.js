// SPDX-License-Identifier: GPL-3.0-or-later
import * as THREE from "three";
const asset = (url) => window.velvetFiles?.[url] || url;
const flavours = ["classic", "cocoa", "berry", "pistachio"];
function source(p) {
  const n = p.tile - 4;
  if (p.image || n < 0)
    return [
      asset(p.image || "./art/" + flavours[p.tile] + "-whole.webp"),
      0,
      0,
      1,
    ];
  return [
    asset("./art/menu" + Math.floor(n / 16) + ".webp"),
    n % 4,
    Math.floor((n % 16) / 4),
    4,
  ];
}
function drag(host, rotate) {
  let x = null;
  const ac = new AbortController();
  const on = (event, f) =>
    host.addEventListener(event, f, { signal: ac.signal });
  on("pointerdown", (e) => {
    if (!e.isPrimary || e.button) return;
    x = e.clientX;
    host.setPointerCapture(e.pointerId);
  });
  on("pointermove", (e) => {
    if (x === null || !e.isPrimary) return;
    rotate((e.clientX - x) * 0.011);
    x = e.clientX;
  });
  on("lostpointercapture", () => {
    x = null;
  });
  return () => ac.abort();
}
function paper(host, P, ids, name) {
  host.innerHTML =
    '<div class="paper"><div class="cells"></div><div class="cover"></div></div>';
  const root = host.firstChild;
  root.lastChild.textContent = name;
  let angle = -0.16;
  const rotate = (d) => root.style.setProperty("--angle", (angle += d) + "rad");
  const stop = drag(host, rotate);
  function change(ids) {
    root.firstChild.replaceChildren(
      ...Array.from({ length: 6 }, (_, i) => {
        let cell = document.createElement("div");
        if (ids[i] !== undefined) {
          let [url, x, y, n] = source(P[ids[i]]);
          const el = document.createElement("div");
          el.className = "pic";
          el.style.background =
            'url("' +
            url +
            '") ' +
            (n === 1
              ? "center/contain"
              : (x * 100) / 3 + "% " + (y * 100) / 3 + "% /400% 400%") +
            " no-repeat";
          cell.append(el);
        }
        return cell;
      }),
    );
  }
  change(ids);
  return {
    change,
    turn: () => rotate(Math.PI / 2),
    lid: () => root.classList.toggle("shut"),
    dispose: stop,
  };
}
export function mount(host, P, ids, T, name, home, quiet) {
  const canvas = document.createElement("canvas");
  host.setAttribute("role", "img");
  host.setAttribute(
    "aria-label",
    "Gift box preview. Drag sideways to turn it.",
  );
  let renderer;
  try {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) throw Error("No WebGL");
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
  } catch {
    return paper(host, P, ids, name);
  }
  host.replaceChildren(canvas);
  const scene = new THREE.Scene(),
    world = new THREE.Group();
  scene.add(world);
  const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, 0.01, 80);
  camera.position.set(0, 13, 10);
  camera.lookAt(0, 2.16, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sun = new THREE.DirectionalLight(0xfff6ec, 2.2);
  sun.position.set(-4, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6 });
  sun.shadow.normalBias = 0.018;
  scene.add(sun, new THREE.HemisphereLight(0xfffaf3, 0xffdbb8, 1.95));
  const objects = new Set();
  const track = (o) => {
    objects.add(o);
    return o;
  };
  const mat = (color, extra = {}) =>
    track(new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
  const pink = mat(T.ribbon),
    paperboard = mat("#fcdea1"),
    cream = mat("#fff0d8"),
    trim = mat("#e9ae53", { metalness: 0.22 });
  function mesh(parent, geom, material, x, y, z) {
    let object = new THREE.Mesh(track(geom), material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function panel(parent, m, x, y, z, w, h, d) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  }
  panel(world, pink, 0, 0, 0, 6.28, 0.12, 4.25);
  panel(world, cream, 0, 0.085, 0, 6.14, 0.08, 4.16);
  for (const sign of [-1, 1]) {
    panel(world, pink, 0, 0.46, 2.075 * sign, 6.28, 0.91, 0.11);
    panel(world, pink, 3.085 * sign, 0.46, 0, 0.11, 0.91, 4.11);
    panel(world, trim, 0, 0.78, 2.135 * sign, 6.28, 0.04, 0.01);
    panel(world, trim, 3.145 * sign, 0.78, 0, 0.01, 0.04, 4.24);
    panel(world, paperboard, 1.01 * sign, 0.45, 0, 0.05, 0.77, 4.05);
  }
  panel(world, paperboard, 0, 0.45, 0, 6.08, 0.77, 0.055);
  const hinge = new THREE.Group();
  world.add(hinge);
  hinge.position.set(0, 0.92, -2.12);
  panel(hinge, pink, 0, 0.06, 2.12, 6.32, 0.12, 4.3);
  function decorate(inner) {
    const label = document.createElement("canvas");
    label.width = 900;
    label.height = 600;
    const ctx = label.getContext("2d");
    ctx.fillStyle = T.ribbon;
    ctx.fillRect(0, 0, 900, 600);
    ctx.strokeStyle = "#ffd698";
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, 856, 556);
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, 832, 532);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff2db";
    ctx.font = "700 103px Fraunces, Georgia, serif";
    ctx.fillText(name, 450, 314, 780);
    ctx.font = "700 25px DM, sans-serif";
    ctx.fillText("B O X   O F   S I X", 450, 388);
    ctx.fillStyle = "#ffd391";
    ctx.font = "52px Georgia";
    ctx.fillText("✧   ✦   ✧", 450, 185);
    const texture = track(new THREE.CanvasTexture(label));
    texture.colorSpace = THREE.SRGBColorSpace;
    const face = mesh(
      hinge,
      new THREE.PlaneGeometry(6.29, 4.24),
      mat("#ffffff", { map: texture }),
      0,
      inner ? -0.006 : 0.126,
      2.12,
    );
    face.rotation.x = inner ? Math.PI / 2 : -Math.PI / 2;
  }
  decorate(true);
  decorate(false);
  const cache = new Map();
  const cookies = new THREE.Group();
  world.add(cookies);
  let live = true,
    dirty = true;
  function cookie(id) {
    if (cache.has(id)) return cache.get(id);
    const p = P[id],
      base = mat(["#b86e2f", "#592918", "#d57d6f", "#9d7834"][p.tile % 4]);
    const g = new THREE.Group();
    mesh(g, new THREE.CylinderGeometry(0.91, 0.81, 0.29, 64), base, 0, 0.16, 0);
    const surface = mat("#ffffff");
    const sphere = new THREE.SphereGeometry(
      0.92,
      56,
      20,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    );
    const pos = sphere.attributes.position,
      uv = sphere.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      uv.setXY(i, 0.5 + x * 0.54, 0.5 - z * 0.54);
      pos.setY(
        i,
        pos.getY(i) * (0.29 + 0.017 * Math.cos(26 * x) * Math.sin(z * 18)),
      );
    }
    sphere.computeVertexNormals();
    const top = mesh(g, sphere, surface, 0, 0.3, 0);
    surface.color.copy(base.color);
    let [url, x, y, n] = source(p);
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      const tex = document.createElement("canvas");
      tex.width = tex.height = 384;
      const c = tex.getContext("2d");
      c.fillStyle = base.color.getStyle();
      c.fillRect(0, 0, 384, 384);
      const w = img.width / n,
        h = img.height / n,
        m = n === 1 ? 0.043 : 0.117;
      c.drawImage(
        img,
        w * (x + m),
        h * (y + m),
        w * (1 - 2 * m),
        h * (1 - 2 * m),
        0,
        0,
        384,
        384,
      );
      const map = track(new THREE.CanvasTexture(tex));
      map.colorSpace = THREE.SRGBColorSpace;
      top.material.color.set(0xffffff);
      surface.map = surface.bumpMap = map;
      surface.bumpScale = 0.055;
      surface.needsUpdate = true;
      dirty = true;
    };
    img.src = url;
    cache.set(id, g);
    return g;
  }
  let mix = [];
  function change(items) {
    cookies.clear();
    items.forEach((id, i) => {
      const o = cookie(id).clone();
      o.position.set(
        ((i % 3) - 1) * 2.02,
        0.15 + (quiet || mix[i] === id ? 0 : 1.35),
        i < 3 ? -1.01 : 1.01,
      );
      o.rotation.y = i * 0.91;
      cookies.add(o);
    });
    mix = [...items];
    dirty = true;
  }
  let yaw = -0.22,
    target = yaw,
    closed = false,
    visible = false,
    prev = 0,
    start = performance.now(),
    frame;
  hinge.rotation.x = -1.73;
  const rotate = (d) => {
    target += d;
    dirty = true;
  };
  const stop = drag(host, rotate);
  function tick(t) {
    if (!live || !visible) return;
    frame = requestAnimationFrame(tick);
    if (t - prev < 28) return;
    let dt = Math.min((t - prev) / 1000, 0.12);
    prev = t;
    const f = quiet ? 1 : 1 - Math.exp(-dt * 7);
    const goal = closed ? 0 : -1.73;
    if (home && !quiet && T.spinSpeed > 0) {
      world.rotation.y =
        yaw + 0.23 * Math.sin((t - start) * 0.000014 * T.spinSpeed);
      dirty = true;
    }
    if (!dirty) return;
    yaw += (target - yaw) * f;
    if (quiet || !home || !T.spinSpeed) world.rotation.y = yaw;
    hinge.rotation.x += (goal - hinge.rotation.x) * f;
    for (const o of cookies.children) o.position.y += (0.15 - o.position.y) * f;
    renderer.render(scene, camera);
    dirty =
      Math.abs(goal - hinge.rotation.x) > 0.001 ||
      Math.abs(target - yaw) > 0.001 ||
      cookies.children.some((o) => o.position.y > 0.152);
  }
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const half = Math.max(4.65, (4.85 * h) / w),
      span = (half * w) / h;
    Object.assign(camera, {
      left: -span,
      right: span,
      top: half,
      bottom: -half,
    });
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    dirty = true;
  });
  resize.observe(host);
  const watch = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) {
      dirty = true;
      frame = requestAnimationFrame(tick);
    }
  });
  watch.observe(host);
  change(ids);
  return {
    change,
    turn: () => rotate(Math.PI / 2),
    lid() {
      closed = !closed;
      dirty = true;
    },
    dispose() {
      live = false;
      cancelAnimationFrame(frame);
      stop();
      watch.disconnect();
      resize.disconnect();
      sun.shadow.dispose();
      objects.forEach((o) => o.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
