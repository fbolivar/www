/* ══════════════════════════════════════════════════════════════
   Hero 3D — constelación de infraestructura viva.
   Nodos con glow + PULSOS DE DATOS viajando por las conexiones +
   anillos hexagonales (ADN de marca) girando al centro.
   Three.js auto-hospedado (first-party) → CSP script-src 'self'.

   Contrato de rendimiento y accesibilidad:
   · Cap real a 60 fps (throttle por delta de tiempo).
   · IntersectionObserver: pausa el bucle cuando el hero no es visible.
   · < 768 px: menos nodos/pulsos + pixelRatio limitado.
   · prefers-reduced-motion: render estático de un frame, sin bucle.
   · Sin WebGL: fallback CSS (gradiente + orbes), no se carga Three.js.
   · Glow mediante sprites additivos (sin postproceso) → barato.
   La escena es DECORATIVA (aria-hidden en el contenedor).
   ══════════════════════════════════════════════════════════════ */

const mount = document.getElementById('hero-canvas');
const heroSection = document.getElementById('hero');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext &&
      (c.getContext('webgl') || c.getContext('experimental-webgl')));
  } catch (e) { return false; }
}

if (!mount || !webglAvailable()) {
  if (mount) mount.dataset.fallback = 'true';
} else {
  initScene();
}

async function initScene() {
  let THREE;
  try {
    THREE = await import('/vendor/three.module.min.js');
  } catch (e) { mount.dataset.fallback = 'true'; return; }

  const isMobile = window.matchMedia('(max-width: 767px)').matches;
  const NODE_COUNT  = isMobile ? 46 : 88;
  const PULSE_COUNT = isMobile ? 34 : 72;
  const MAX_DPR = 2;
  const FOV = 58;

  const TEAL = 0x00d4aa, BLUE = 0x1789fc;

  /* ---------- Textura de glow (radial, generada en canvas) ---------- */
  function makeGlow() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,.6)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }
  const glow = makeGlow();

  /* ---------- Escena / cámara / render ---------- */
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x081b33, 0.007);

  const camera = new THREE.PerspectiveCamera(FOV, mount.clientWidth / mount.clientHeight, 0.1, 240);
  camera.position.set(0, 0, 62);

  /* ---------- Área visible: distribuir nodos de borde a borde ----------
     Se calcula el tamaño del frustum al plano z=0 para llenar TODO el hero
     (con un margen extra para que no queden esquinas vacías). */
  const halfH = Math.tan((FOV * Math.PI / 180) / 2) * camera.position.z;
  const halfW = halfH * (mount.clientWidth / mount.clientHeight);
  const MARGIN_X = 1.12, MARGIN_Y = 1.15, Z_SPREAD = 20;
  // Radio de conexión adaptado a la densidad real (llena parejo).
  const LINK_RADIUS = 1.85 * Math.sqrt((2 * halfW * MARGIN_X * 2 * halfH * MARGIN_Y) / NODE_COUNT);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile, alpha: true, powerPreference: 'high-performance'
  });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
  mount.appendChild(renderer.domElement);

  const group = new THREE.Group();
  scene.add(group);

  /* ---------- Nodos: sprites con glow additivo (constelación) ----------
     Cada nodo brilla y "titila" suave. Los hubs (1 de cada 6) son más
     grandes y brillantes → jerarquía visual. */
  const nodes = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    const isHub = i % 6 === 0;
    const color = i % 3 === 0 ? BLUE : TEAL;
    const mat = new THREE.SpriteMaterial({
      map: glow, color, transparent: true,
      opacity: isHub ? 0.95 : 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const spr = new THREE.Sprite(mat);
    const base = new THREE.Vector3(
      (Math.random() * 2 - 1) * halfW * MARGIN_X,
      (Math.random() * 2 - 1) * halfH * MARGIN_Y,
      (Math.random() * 2 - 1) * Z_SPREAD
    );
    spr.position.copy(base);
    const size = (isHub ? 3.4 : 1.5) + Math.random() * 1.6;
    spr.scale.setScalar(size);
    group.add(spr);
    nodes.push({
      spr, base, size,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.6,
      twk: 0.5 + Math.random()   // ritmo de titileo
    });
  }

  /* ---------- Conexiones (una draw call) ---------- */
  const pairs = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (nodes[i].base.distanceTo(nodes[j].base) < LINK_RADIUS) pairs.push([i, j]);
    }
  }
  const linePos = new Float32Array(pairs.length * 6);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: BLUE, transparent: true, opacity: 0.2,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  group.add(lines);

  function updateLines() {
    for (let k = 0; k < pairs.length; k++) {
      const a = nodes[pairs[k][0]].spr.position;
      const b = nodes[pairs[k][1]].spr.position;
      const o = k * 6;
      linePos[o] = a.x; linePos[o + 1] = a.y; linePos[o + 2] = a.z;
      linePos[o + 3] = b.x; linePos[o + 4] = b.y; linePos[o + 5] = b.z;
    }
    lineGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- Pulsos de datos: puntos glow que viajan por las aristas ----
     El efecto "SOC vivo": paquetes de luz recorriendo la red. */
  const pulses = [];
  function assignPulse(p) {
    p.edge = pairs.length ? pairs[(Math.random() * pairs.length) | 0] : [0, 0];
    p.t = 0;
    p.speed = 0.16 + Math.random() * 0.4;
  }
  const pulsePos = new Float32Array(Math.max(PULSE_COUNT, 1) * 3);
  for (let k = 0; k < PULSE_COUNT && pairs.length; k++) {
    const p = { edge: null, t: Math.random(), speed: 0 };
    assignPulse(p); p.t = Math.random();
    pulses.push(p);
  }
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
  const pulseMat = new THREE.PointsMaterial({
    map: glow, color: TEAL, size: 2.6, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  });
  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  group.add(pulsePoints);

  function updatePulses(dt) {
    for (let k = 0; k < pulses.length; k++) {
      const p = pulses[k];
      p.t += p.speed * dt;
      if (p.t >= 1) assignPulse(p);
      const a = nodes[p.edge[0]].spr.position;
      const b = nodes[p.edge[1]].spr.position;
      const o = k * 3;
      pulsePos[o]     = a.x + (b.x - a.x) * p.t;
      pulsePos[o + 1] = a.y + (b.y - a.y) * p.t;
      pulsePos[o + 2] = a.z + (b.z - a.z) * p.t;
    }
    pulseGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- Anillos hexagonales al centro (ADN de marca) ---------- */
  function hexRing(radius, opacity, color) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    return new THREE.LineLoop(g, m);
  }
  const ringA = hexRing(24, 0.35, TEAL);
  const ringB = hexRing(33, 0.18, BLUE);
  ringA.position.z = -6; ringB.position.z = -10;
  scene.add(ringA); scene.add(ringB);

  /* ---------- Luces (para posibles sprites/coloración) ---------- */
  scene.add(new THREE.AmbientLight(0x88aaff, 0.7));

  /* ---------- Parallax de mouse (fuerte pero suave, con lerp) ---------- */
  const pointer = { x: 0, y: 0 };
  const camOff = { x: 0, y: 0 };
  if (!reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /* ---------- Resize ---------- */
  let resizeQueued = false;
  function resize() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      const w = mount.clientWidth, h = mount.clientHeight;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
  }
  window.addEventListener('resize', resize, { passive: true });

  /* ---------- Render de un frame ---------- */
  function renderFrame(t, dt) {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.spr.position.set(
        n.base.x + Math.sin(t * 0.00045 * n.speed + n.phase) * 2.0,
        n.base.y + Math.cos(t * 0.00055 * n.speed + n.phase) * 2.0,
        n.base.z + Math.sin(t * 0.00035 * n.speed + n.phase) * 2.0
      );
      // Titileo sutil de brillo
      n.spr.material.opacity = (n.size > 3 ? 0.7 : 0.5) +
        Math.abs(Math.sin(t * 0.001 * n.twk + n.phase)) * 0.35;
    }
    updateLines();
    updatePulses(dt);

    // Rotación viva del conjunto + anillos en sentidos opuestos
    group.rotation.y = t * 0.00006;
    group.rotation.x = Math.sin(t * 0.00004) * 0.1;
    ringA.rotation.z = t * 0.00018;
    ringB.rotation.z = -t * 0.00012;
    const pulse = 1 + Math.sin(t * 0.0014) * 0.05;
    ringA.scale.setScalar(pulse);

    // Parallax (más presencia que antes)
    camOff.x += (pointer.x * 9 - camOff.x) * 0.045;
    camOff.y += (-pointer.y * 6 - camOff.y) * 0.045;
    camera.position.x = camOff.x;
    camera.position.y = camOff.y;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  /* ---------- Bucle: cap 60 fps + pausa por viewport ---------- */
  const FRAME = 1000 / 60;
  let last = 0, prev = 0, running = false, rafId = 0;

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (now - last < FRAME) return;
    const dt = prev ? Math.min((now - prev) / 1000, 0.05) : 0.016;
    last = now; prev = now;
    renderFrame(now, dt);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true; last = 0; prev = 0;
    rafId = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(rafId); }

  if ('IntersectionObserver' in window && heroSection) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { entry.isIntersecting ? start() : stop(); });
    }, { threshold: 0.05 });
    io.observe(heroSection);
  } else { start(); }

  if (reduceMotion) { updateLines(); updatePulses(0.016); renderFrame(0, 0.016); }

  window.addEventListener('pagehide', () => { stop(); renderer.dispose(); }, { once: true });
}
