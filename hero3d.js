// Scène de nuit plein écran : lune, eau réfléchissante, danseur (Michelle, exemples Three.js / Mixamo)
(() => {
  const T = window.THREE, box = document.getElementById('scene3d');
  if (!box || !T || !T.GLTFLoader || !T.Reflector) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  box.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const moodColors = {
    blue: new T.Color(0x14247a),
    red: new T.Color(0x5c1428),
    green: new T.Color(0x0d4a3a),
    purple: new T.Color(0x3a1468),
  };
  const currentMood = moodColors.blue.clone();
  let targetMood = moodColors.blue;
  scene.background = currentMood.clone();
  scene.fog = new T.Fog(currentMood.getHex(), 18, 62);
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(0, 3, 13);
  camera.lookAt(0, 3, 0);
  const hemi = new T.HemisphereLight(0xcfe0ff, 0x201050, 1);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, 0.8);
  sun.position.set(2, 6, 8);
  scene.add(sun);

  const sprite = (size, draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    draw(c.getContext('2d'));
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, fog: false }));
    s.scale.set(size, size, 1);
    scene.add(s);
    return s;
  };
  const moon = sprite(12, g => {
    const halo = g.createRadialGradient(128, 128, 50, 128, 128, 128);
    halo.addColorStop(0, 'rgba(190,210,255,.6)');
    halo.addColorStop(1, 'rgba(190,210,255,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#eef3ff';
    g.beginPath(); g.arc(128, 128, 56, 0, 7); g.fill();
    g.fillStyle = 'rgba(130,145,190,.35)';
    [[108, 110, 14], [146, 140, 18], [138, 98, 8]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  });
  moon.position.set(3, 11, -25);

  const water = new T.Reflector(new T.PlaneGeometry(200, 200), { color: 0x6688cc, textureWidth: 512, textureHeight: 512 });
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  const rc = document.createElement('canvas');
  rc.width = rc.height = 256;
  const rg = rc.getContext('2d');
  for (let i = 0; i < 90; i++) {
    rg.fillStyle = `rgba(150,185,255,${Math.random() * 0.25})`;
    rg.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 40, 1);
  }
  const ripples = new T.CanvasTexture(rc);
  ripples.wrapS = ripples.wrapT = T.RepeatWrapping;
  ripples.repeat.set(14, 14);
  const surface = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshBasicMaterial({ map: ripples, transparent: true, depthWrite: false }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.01;
  scene.add(surface);

  const stage = new T.Group();
  scene.add(stage);
  const disc = new T.Mesh(new T.CylinderGeometry(2.1, 2.4, 0.25, 64), new T.MeshStandardMaterial({ color: 0x111a55, emissive: 0x10306a }));
  disc.position.y = 0.12;
  stage.add(disc);
  [[2.15, 0x00f0ff], [2.7, 0x8b5cff]].forEach(([r, color]) => {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.035, 8, 96), new T.MeshBasicMaterial({ color }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    stage.add(ring);
  });

  const colors = ['#00F0FF', '#FF2E97', '#B4FF3A', '#FFC24B'];
  const signs = ['</>', '{ }', '[ ]', '&&', '=>', '( )', ';', '!='];
  const floating = Array.from({ length: 28 }, (_, i) => {
    const s = sprite(0.9, g => {
      g.font = 'bold 110px monospace';
      g.textAlign = 'center';
      g.fillStyle = colors[i % 4];
      g.fillText(signs[i % 8], 128, 164);
    });
    s.position.set((Math.random() - 0.5) * 26, 0.8 + Math.random() * 9, -10 + Math.random() * 11);
    return s;
  });
  const n = 350, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos.set([(Math.random() - 0.5) * 40, Math.random() * 14, -20 + Math.random() * 26], i * 3);
    new T.Color(colors[i % 4]).toArray(col, i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  scene.add(new T.Points(geo, new T.PointsMaterial({ size: 0.08, vertexColors: true })));

  // Oiseaux en vol doux près de l'horizon
  const birds = Array.from({ length: 7 }, (_, i) => {
    const g = new T.Group();
    const wingGeo = new T.PlaneGeometry(0.45, 0.12);
    const wingMat = new T.MeshBasicMaterial({ color: 0xdbe8ff, side: T.DoubleSide, transparent: true, opacity: 0.75 });
    const leftW = new T.Mesh(wingGeo, wingMat);
    const rightW = new T.Mesh(wingGeo, wingMat);
    leftW.position.x = -0.22;
    rightW.position.x = 0.22;
    g.add(leftW, rightW);
    g.position.set(-14 + i * 3.8, 7.5 + (i % 3) * 1.4, -22 - (i % 2) * 6);
    g.userData = { leftW, rightW, baseX: g.position.x, baseY: g.position.y, phase: i * 0.9, speed: 0.8 + (i % 3) * 0.25 };
    scene.add(g);
    return g;
  });

  // Confettis colorés en suspension
  const confettiGeo = new T.PlaneGeometry(0.14, 0.08);
  const confetti = Array.from({ length: 90 }, (_, i) => {
    const m = new T.Mesh(confettiGeo, new T.MeshBasicMaterial({ color: colors[i % 4], side: T.DoubleSide, transparent: true, opacity: 0.85 }));
    m.position.set((Math.random() - 0.5) * 30, 0.8 + Math.random() * 12, -12 + Math.random() * 16);
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    m.userData = { vy: 0.25 + Math.random() * 0.35, rx: (Math.random() - 0.5) * 3, ry: (Math.random() - 0.5) * 3 };
    scene.add(m);
    return m;
  });

  // Prénom géant en points lumineux (section Profil)
  const nc = document.createElement('canvas');
  nc.width = 500; nc.height = 120;
  const ng = nc.getContext('2d');
  ng.font = 'bold 100px sans-serif';
  ng.textAlign = 'center';
  ng.fillText('ROLAND', 250, 96);
  const data = ng.getImageData(0, 0, 500, 120).data, pts = [];
  for (let y = 0; y < 120; y += 4) for (let x = 0; x < 500; x += 4)
    if (data[(y * 500 + x) * 4 + 3] > 128) pts.push(new T.Vector3((x - 250) / 48, (60 - y) / 48, 0));
  const letters = new T.Points(new T.BufferGeometry().setFromPoints(pts), new T.PointsMaterial({ color: 0x8fdcff, size: 0.09 }));
  letters.position.set(0, 6.4, -2);
  scene.add(letters);

  // Grand écran flottant (section Missions)
  const screen = new T.Mesh(new T.PlaneGeometry(8, 4.5), new T.MeshBasicMaterial({ fog: false }));
  screen.position.set(2.4, 3.65, -0.5);
  screen.rotation.y = -0.12;
  const threads = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.55 }));
  scene.add(screen, threads);
  const cards = [...document.querySelectorAll('#projects .project-card')], cache = {}, loader = new T.TextureLoader();
  const show = src => {
    cache[src] = cache[src] || loader.load(src);
    if (screen.material.map !== cache[src]) { screen.material.map = cache[src]; screen.material.needsUpdate = true; }
  };
  // Un écran 3D par projet posé dans la scène, les autres visibles au loin
  const projectScreens = new T.Group();
  scene.add(projectScreens);
  const loader = new T.TextureLoader();
  const cards = [...document.querySelectorAll('#projects .project-card')];
  const screenGapX = 11, screenGapZ = 14;
  const screens = cards.map((card, i) => {
    const src = card.querySelector('img')?.getAttribute('src');
    const mat = new T.MeshBasicMaterial({ map: src ? loader.load(src) : null, transparent: true, opacity: 0.95 });
    const mesh = new T.Mesh(new T.PlaneGeometry(7.2, 4.05), mat);
    mesh.position.set(2.4 + i * screenGapX, 3.55, -i * screenGapZ - 0.5);
    mesh.rotation.y = -0.14;
    projectScreens.add(mesh);
    return mesh;
  });
  const threads = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.6 }));
  scene.add(threads);
  const camTarget = new T.Vector3(0, 3, 13);
  const lookTarget = new T.Vector3(0, 3, 0);

  // Petite boucle musicale originale, coupée par défaut
  let audio, beat;
  const soundBtn = document.getElementById('soundBtn');
  soundBtn.addEventListener('click', () => {
    if (beat) { clearInterval(beat); beat = null; }
    else {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      let i = 0;
      const notes = [220, 330, 392, 494, 440, 330, 294, 370];
      const tone = (f, len, vol) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
        o.frequency.value = f;
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
        o.connect(g).connect(audio.destination);
        o.start(t); o.stop(t + len);
      };
      beat = setInterval(() => { tone(notes[i % 8], 0.5, 0.06); if (i % 4 === 0) tone(notes[i % 8] / 4, 1.2, 0.12); i++; }, 300);
    }
    soundBtn.setAttribute('aria-pressed', !!beat);
    soundBtn.textContent = beat ? 'Couper le son' : 'Activer le son';
  });

  let mixer, dancerModel;
  new T.GLTFLoader().load('models/michelle.glb', gltf => {
    const model = gltf.scene;
    dancerModel = model;
    // La taille se mesure sur le squelette : la boîte du maillage animé est fausse
    model.updateMatrixWorld(true);
    const box3 = new T.Box3();
    model.traverse(o => { if (o.isBone) box3.expandByPoint(o.getWorldPosition(new T.Vector3())); });
    const height = box3.max.y - box3.min.y;
    model.scale.multiplyScalar(4.5 / height);
    model.position.y = 0.25;
    model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material.map) o.material.map.encoding = T.LinearEncoding; } });
    stage.add(model);
    mixer = new T.AnimationMixer(model);
    mixer.clipAction(gltf.animations.find(a => /samba/i.test(a.name)) || gltf.animations[0]).play();
    mixer.update(0.01);
    document.body.classList.add('dancer-ready');
  });

  const toast = document.querySelector('.hero3d-toast');
  let timer;
  const triggerDance = () => {
    if (!mixer) return;
    mixer.timeScale = 1.7;
    toast.textContent = '✓ Compilation réussie : dance() en cours';
    clearTimeout(timer);
    timer = setTimeout(() => { mixer.timeScale = 1; toast.textContent = ''; }, 5000);
  };
  document.getElementById('danceBtn').addEventListener('click', triggerDance);

  const nextBtn = document.getElementById('nextSectionBtn');
  if (nextBtn) {
    const sections = [...document.querySelectorAll('main > section[id]')];
    const getNext = () => {
      const y = scrollY + innerHeight * 0.35;
      const idx = sections.findIndex(s => s.offsetTop > y);
      return idx === -1 ? sections[0] : sections[idx];
    };
    nextBtn.addEventListener('click', () => {
      const target = getNext();
      if (target) target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    });
    const syncIcon = () => {
      const last = sections[sections.length - 1];
      const atEnd = last && scrollY + innerHeight * 0.5 >= last.offsetTop;
      nextBtn.querySelector('i').className = atEnd ? 'fa-solid fa-arrow-up' : 'fa-solid fa-arrow-down';
      nextBtn.setAttribute('aria-label', atEnd ? 'Revenir en haut' : 'Aller à la section suivante');
    };
    addEventListener('scroll', syncIcon, { passive: true });
    syncIcon();
  }

  const raycaster = new T.Raycaster(), pointer = new T.Vector2();
  window.addEventListener('pointerdown', e => {
    if (!dancerModel || e.target.closest('a, button, input, textarea')) return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.intersectObject(dancerModel, true).length) triggerDance();
  });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  stage.position.x = innerWidth > 991 ? Math.min(4.2, 2.5 * camera.aspect) : 0;
  const clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!calm) {
      if (mixer) mixer.update(dt);
      ripples.offset.y -= dt * 0.03;
      floating.forEach((s, i) => s.position.y += Math.sin(clock.elapsedTime + i) * dt * 0.2);
      birds.forEach(b => {
        const d = b.userData, flap = Math.sin(clock.elapsedTime * 5.5 + d.phase) * 0.55;
        d.leftW.rotation.z = flap;
        d.rightW.rotation.z = -flap;
        b.position.x = ((b.position.x + dt * d.speed + 22) % 44) - 22;
        b.position.y = d.baseY + Math.sin(clock.elapsedTime + d.phase) * 0.35;
      });
      confetti.forEach(c => {
        c.position.y -= c.userData.vy * dt;
        c.rotation.x += c.userData.rx * dt;
        c.rotation.y += c.userData.ry * dt;
        if (c.position.y < 0.2) c.position.y = 12.5;
      });
    }
    // Position du danseur et décor selon la section visible
    // Position du danseur, caméra et écrans projets selon la section visible
    const wide = innerWidth > 991, mid = innerHeight / 2;
    const seen = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top < mid && r.bottom > mid; };
    const inAbout = seen(document.getElementById('about')), inWork = wide && seen(document.getElementById('projects'));
    const inAnyWork = seen(document.getElementById('projects'));
    const projectMoods = [moodColors.blue, moodColors.red, moodColors.green, moodColors.purple];
    let projectProgress = 0, activeIdx = 0;
    if (inAnyWork && cards.length) {
      const dist = c => Math.abs(c.getBoundingClientRect().top + c.offsetHeight / 2 - mid);
      const activeIdx = cards.reduce((best, c, idx) => dist(c) < dist(cards[best]) ? idx : best, 0);
      const centers = cards.map(c => c.getBoundingClientRect().top + c.offsetHeight / 2);
      activeIdx = centers.reduce((best, y, idx) => Math.abs(y - mid) < Math.abs(centers[best] - mid) ? idx : best, 0);
      for (let i = 0; i < centers.length - 1; i++) {
        if (mid >= centers[i] && mid <= centers[i + 1]) {
          projectProgress = i + (mid - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
          break;
        }
        if (mid > centers[centers.length - 1]) projectProgress = centers.length - 1;
      }
      targetMood = projectMoods[activeIdx % projectMoods.length];
    } else if (seen(document.getElementById('education')) || seen(document.getElementById('experience')) || seen(document.getElementById('certifications'))) {
      targetMood = moodColors.purple;
    } else if (seen(document.getElementById('skills'))) {
      targetMood = moodColors.green;
    } else {
      targetMood = moodColors.blue;
    }
    currentMood.lerp(targetMood, Math.min(1, dt * 2.5));
    scene.background.copy(currentMood);
    scene.fog.color.copy(currentMood);
    const x = !wide ? 0 : Math.min(4.2, 2.5 * camera.aspect) * (inWork ? -1.35 : 1);
    stage.position.x += (x - stage.position.x) * Math.min(1, dt * 3);
    threads.material.color.copy(currentMood).lerp(new T.Color(0xffffff), 0.55);

    const focusX = inWork ? projectProgress * screenGapX : 0;
    const focusZ = inWork ? -projectProgress * screenGapZ : 0;
    camTarget.set(focusX, 3, 13 + focusZ);
    lookTarget.set(focusX, 3, focusZ);
    const kCam = Math.min(1, dt * 4);
    camera.position.lerp(camTarget, kCam);
    camera.lookAt(lookTarget);

    const xOffset = !wide ? 0 : Math.min(4.2, 2.5 * camera.aspect) * (inWork ? -1.15 : 1);
    stage.position.x += (focusX + xOffset - stage.position.x) * Math.min(1, dt * 3.5);
    stage.position.z += (focusZ - stage.position.z) * Math.min(1, dt * 3.5);

    letters.visible = wide && inAbout;
    letters.position.x = stage.position.x;
    screen.visible = threads.visible = inWork;
    projectScreens.visible = threads.visible = inWork;
    moon.visible = !inWork && !inAbout;
    if (inWork) {
      const dist = c => Math.abs(c.getBoundingClientRect().top + c.offsetHeight / 2 - mid);
      const card = cards.reduce((a, b) => dist(b) < dist(a) ? b : a);
      show(card.querySelector('img').getAttribute('src'));
      threads.geometry.setFromPoints([-1, 1].flatMap(k => [new T.Vector3(stage.position.x, 0.3, 0), new T.Vector3(2.4 + k * 4, 1.4, -0.5), new T.Vector3(stage.position.x, 0.3, 0), new T.Vector3(2.4 + k * 4, 5.9, -0.5)]));
      if (inWork && screens[activeIdx]) {
        const s = screens[activeIdx], sx = s.position.x, sy = s.position.y, sz = s.position.z;
        threads.geometry.setFromPoints([-1, 1].flatMap(k => [
          new T.Vector3(stage.position.x, 0.3, stage.position.z), new T.Vector3(sx + k * 3.6, sy - 2.025, sz),
          new T.Vector3(stage.position.x, 0.3, stage.position.z), new T.Vector3(sx + k * 3.6, sy + 2.025, sz),
        ]));
      }
      const home = scrollY < innerHeight * 0.6;
      box.style.opacity = !wide ? (home ? 0.6 : 0.4) : home || inAbout || inWork ? 1 : 0.5;
      document.querySelector('.dance-ui').style.visibility = home || inAbout ? 'visible' : 'hidden';
      renderer.render(scene, camera);
    }) ();
  })();
