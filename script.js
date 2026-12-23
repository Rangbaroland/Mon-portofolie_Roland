document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ==========================================================================
    // 0. BOOT SCREEN — Initialisation du système (rapide en revisite / skip au clic)
    // ==========================================================================
    const boot = document.getElementById('boot');
    const bootFill = document.querySelector('.boot-fill');
    const bootPct = document.querySelector('.boot-pct');
    const bootStatuses = [
        'CHARGEMENT DU NOYAU',
        'CALIBRAGE DES CAPTEURS',
        'GÉNÉRATION DE LA GALAXIE',
        'CONNEXION AU RÉSEAU',
        'SYSTÈME OPÉRATIONNEL'
    ];
    const bootStatusEl = document.querySelector('.boot-status .label');
    const alreadyVisited = sessionStorage.getItem('galaxy-os-booted') === '1';

    function finishBoot() {
        if (!boot || boot.classList.contains('done')) return;
        if (bootFill) bootFill.style.width = '100%';
        if (bootPct) bootPct.textContent = '100%';
        if (bootStatusEl) bootStatusEl.textContent = bootStatuses[bootStatuses.length - 1];
        boot.classList.add('done');
        sessionStorage.setItem('galaxy-os-booted', '1');
    }

    if (prefersReducedMotion || alreadyVisited) {
        finishBoot();
    } else if (boot) {
        boot.addEventListener('click', finishBoot, { once: true });
        let bootProgress = 0;
        const bootTimer = setInterval(() => {
            bootProgress += Math.random() * 28 + 18;
            if (bootProgress >= 100) {
                bootProgress = 100;
                clearInterval(bootTimer);
                setTimeout(finishBoot, 220);
            }
            if (bootFill) bootFill.style.width = bootProgress + '%';
            if (bootPct) bootPct.textContent = Math.floor(bootProgress) + '%';
            if (bootStatusEl) {
                const idx = Math.min(bootStatuses.length - 1, Math.floor(bootProgress / 20));
                bootStatusEl.textContent = bootStatuses[idx];
            }
        }, 160);
    }

    // ==========================================================================
    // 1. CURSEUR HUD (viseur)
    // ==========================================================================
    const cursorDot = document.querySelector('.cursor-dot');
    const cursorRing = document.querySelector('.cursor-ring');
    if (!prefersReducedMotion && cursorDot && cursorRing && window.matchMedia('(hover: hover) and (min-width: 993px)').matches) {
        let ringX = 0, ringY = 0, mx = 0, my = 0;
        window.addEventListener('mousemove', e => {
            mx = e.clientX; my = e.clientY;
            cursorDot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
        }, { passive: true });
        const ringLoop = () => {
            if (!document.hidden) {
                ringX += (mx - ringX) * 0.18;
                ringY += (my - ringY) * 0.18;
                cursorRing.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
            }
            requestAnimationFrame(ringLoop);
        };
        ringLoop();
        document.querySelectorAll('a, button, .card-saas, .project-card, .skill-tag, .certification-card')
            .forEach(el => {
                el.addEventListener('mouseenter', () => cursorRing.classList.add('hovering'));
                el.addEventListener('mouseleave', () => cursorRing.classList.remove('hovering'));
            });
    }

    // ==========================================================================
    // 2. LENIS — Smooth scroll (avec repli natif si prefers-reduced-motion)
    // ==========================================================================
    let lenis = null;
    if (!prefersReducedMotion && typeof Lenis !== 'undefined') {
        lenis = new Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
        });
        function raf(time) {
            if (!document.hidden) lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
    }

    // ==========================================================================
    // 3. THREE.JS — RÉSEAU DE NEURONES GALACTIQUE + PLUIE D'ÉTOILES
    // ==========================================================================
    const canvas = document.querySelector('#galaxy-canvas');
    let scrollTarget = 0;
    let updateGalaxyAccent = null;

    if (canvas && window.THREE) {
        const isMobile = window.matchMedia('(max-width: 768px)').matches;
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x030209, 0.028);
        const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 200);
        camera.position.set(0, 2.6, 17);
        camera.lookAt(0, 0, 0);

        const randInt = (n) => Math.floor(Math.random() * n);

        const makeGlow = () => {
            const c = document.createElement('canvas');
            c.width = c.height = 64;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, 'rgba(255,255,255,1)');
            g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 64, 64);
            return new THREE.CanvasTexture(c);
        };
        const glowTex = makeGlow();

        const net = new THREE.Group();
        scene.add(net);

        const NODE_COUNT = isMobile ? 95 : 170;
        const R = 12;
        const nodes = [];
        const cInside = new THREE.Color(0xdff9ff);
        const cMid = new THREE.Color(0x8b5cff);
        const cOutside = new THREE.Color(0xff2e97);

        const nodePos = new Float32Array(NODE_COUNT * 3);
        const nodeCol = new Float32Array(NODE_COUNT * 3);

        for (let i = 0; i < NODE_COUNT; i++) {
            const radius = Math.pow(Math.random(), 0.68) * R;
            const spiral = radius * 0.42;
            const angle = Math.random() * Math.PI * 2 + spiral;
            const x = Math.cos(angle) * radius + (Math.random() - 0.5) * 1.6;
            const z = Math.sin(angle) * radius + (Math.random() - 0.5) * 1.6;
            const y = (Math.random() - 0.5) * 2.6 * (0.35 + 0.65 * (1 - radius / R));
            const v = new THREE.Vector3(x, y, z);
            nodes.push(v);

            nodePos[i * 3] = x; nodePos[i * 3 + 1] = y; nodePos[i * 3 + 2] = z;
            const t = radius / R;
            const col = cInside.clone();
            if (t < 0.5) col.lerp(cMid, t * 2);
            else { col.copy(cMid); col.lerp(cOutside, (t - 0.5) * 2); }
            nodeCol[i * 3] = col.r; nodeCol[i * 3 + 1] = col.g; nodeCol[i * 3 + 2] = col.b;
        }

        const nodeGeom = new THREE.BufferGeometry();
        nodeGeom.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
        nodeGeom.setAttribute('color', new THREE.BufferAttribute(nodeCol, 3));
        const nodeMat = new THREE.PointsMaterial({
            size: 0.85, map: glowTex, vertexColors: true,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95,
        });
        net.add(new THREE.Points(nodeGeom, nodeMat));

        const CONN_DIST = isMobile ? 3.6 : 3.1;
        const MAX_CONN = 4;
        const edges = [];
        const adj = Array.from({ length: NODE_COUNT }, () => []);
        for (let i = 0; i < NODE_COUNT; i++) {
            const near = [];
            for (let j = 0; j < NODE_COUNT; j++) {
                if (j === i) continue;
                const d = nodes[i].distanceTo(nodes[j]);
                if (d < CONN_DIST) near.push([d, j]);
            }
            near.sort((a, b) => a[0] - b[0]);
            for (let k = 0; k < Math.min(MAX_CONN, near.length); k++) {
                const j = near[k][1];
                if (adj[i].includes(j)) continue;
                edges.push([i, j]);
                adj[i].push(j); adj[j].push(i);
            }
        }

        const edgePos = new Float32Array(edges.length * 6);
        const edgeCol = new Float32Array(edges.length * 6);
        for (let e = 0; e < edges.length; e++) {
            const [a, b] = edges[e];
            const va = nodes[a], vb = nodes[b];
            edgePos.set([va.x, va.y, va.z, vb.x, vb.y, vb.z], e * 6);
            for (let s = 0; s < 2; s++) {
                const ci = a * 3;
                edgeCol[e * 6 + s * 3] = nodeCol[ci] * 0.4;
                edgeCol[e * 6 + s * 3 + 1] = nodeCol[ci + 1] * 0.5;
                edgeCol[e * 6 + s * 3 + 2] = nodeCol[ci + 2] * 0.6;
            }
        }
        const edgeGeom = new THREE.BufferGeometry();
        edgeGeom.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
        edgeGeom.setAttribute('color', new THREE.BufferAttribute(edgeCol, 3));
        const edgeMat = new THREE.LineBasicMaterial({
            vertexColors: true, transparent: true, opacity: 0.45,
            blending: THREE.AdditiveBlending, depthWrite: false,
        });
        net.add(new THREE.LineSegments(edgeGeom, edgeMat));

        const PULSE_COUNT = isMobile ? 24 : 46;
        const pulses = [];
        for (let p = 0; p < PULSE_COUNT; p++) {
            const a = randInt(NODE_COUNT);
            const b = adj[a].length ? adj[a][randInt(adj[a].length)] : a;
            pulses.push({ a, b, t: Math.random(), speed: 0.5 + Math.random() * 1.1 });
        }
        const pulsePos = new Float32Array(PULSE_COUNT * 3);
        const pulseGeom = new THREE.BufferGeometry();
        pulseGeom.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
        const pulseMat = new THREE.PointsMaterial({
            size: 0.55, map: glowTex, color: 0x9dfcff,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1,
        });
        net.add(new THREE.Points(pulseGeom, pulseMat));

        updateGalaxyAccent = (hexColor) => {
            pulseMat.color.set(hexColor);
        };

        const starCount = isMobile ? 550 : 1100;
        const starPos = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount * 3; i++) starPos[i] = (Math.random() - 0.5) * 70;
        const starGeom = new THREE.BufferGeometry();
        starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
        const stars = new THREE.Points(starGeom, new THREE.PointsMaterial({
            size: 2.4, map: glowTex, color: 0xe6f0ff, sizeAttenuation: false, fog: false,
            transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        scene.add(stars);

        const TRAIL = 14;
        const meteorCount = isMobile ? 4 : 8;
        const meteors = [];
        const meteorMat = () => new THREE.PointsMaterial({
            size: 1.1, map: glowTex, vertexColors: true, fog: false,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
        });
        for (let m = 0; m < meteorCount; m++) {
            const pos = new Float32Array(TRAIL * 3);
            const col = new Float32Array(TRAIL * 3);
            for (let k = 0; k < TRAIL; k++) {
                const f = Math.pow(1 - k / (TRAIL - 1), 1.4);
                col[k * 3] = 0.75 * f; col[k * 3 + 1] = 0.95 * f; col[k * 3 + 2] = f;
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            g.setAttribute('color', new THREE.BufferAttribute(col, 3));
            const obj = new THREE.Points(g, meteorMat());
            obj.visible = false;
            obj.frustumCulled = false;
            scene.add(obj);
            meteors.push({ obj, head: new THREE.Vector3(), vel: new THREE.Vector3(), delay: Math.random() * 3 });
        }
        const resetMeteor = (mo) => {
            mo.head.set((Math.random() - 0.5) * 44, 16 + Math.random() * 8, (Math.random() - 0.5) * 12 + 2);
            mo.vel.set(-(0.14 + Math.random() * 0.12), -(0.38 + Math.random() * 0.2), 0);
            mo.delay = Math.random() * 2.5;
            mo.obj.visible = false;
        };
        meteors.forEach(resetMeteor);

        let mouseX = 0, mouseY = 0;
        window.addEventListener('mousemove', e => {
            mouseX = (e.clientX / window.innerWidth) - 0.5;
            mouseY = (e.clientY / window.innerHeight) - 0.5;
        }, { passive: true });

        const clock = new THREE.Clock();
        const dir = new THREE.Vector3();

        if (prefersReducedMotion) {
            renderer.render(scene, camera);
        } else {
            const animate = () => {
                requestAnimationFrame(animate);
                if (document.hidden) return;

                const dt = Math.min(clock.getDelta(), 0.05);
                const t = clock.elapsedTime;

                net.rotation.y = t * 0.045;
                stars.rotation.y = t * 0.008;

                for (let p = 0; p < PULSE_COUNT; p++) {
                    const pu = pulses[p];
                    pu.t += pu.speed * dt;
                    if (pu.t >= 1) {
                        pu.t -= 1;
                        pu.a = pu.b;
                        const nb = adj[pu.a];
                        pu.b = nb.length ? nb[randInt(nb.length)] : pu.a;
                    }
                    const va = nodes[pu.a], vb = nodes[pu.b];
                    pulsePos[p * 3]     = va.x + (vb.x - va.x) * pu.t;
                    pulsePos[p * 3 + 1] = va.y + (vb.y - va.y) * pu.t;
                    pulsePos[p * 3 + 2] = va.z + (vb.z - va.z) * pu.t;
                }
                pulseGeom.attributes.position.needsUpdate = true;

                for (const mo of meteors) {
                    if (mo.delay > 0) { mo.delay -= dt; continue; }
                    mo.obj.visible = true;
                    mo.head.addScaledVector(mo.vel, dt * 60);
                    dir.copy(mo.vel).normalize();
                    const arr = mo.obj.geometry.attributes.position.array;
                    for (let k = 0; k < TRAIL; k++) {
                        arr[k * 3]     = mo.head.x - dir.x * k * 0.5;
                        arr[k * 3 + 1] = mo.head.y - dir.y * k * 0.5;
                        arr[k * 3 + 2] = mo.head.z - dir.z * k * 0.5;
                    }
                    mo.obj.geometry.attributes.position.needsUpdate = true;
                    if (mo.head.y < -18 || mo.head.x < -34) resetMeteor(mo);
                }

                const targetZ = 17 - scrollTarget * 8;
                const targetY = 2.6 - scrollTarget * 2.2;
                camera.position.z += (targetZ - camera.position.z) * 0.05;
                camera.position.y += (targetY - camera.position.y) * 0.05;
                camera.position.x += ((mouseX * 3) - camera.position.x) * 0.04;
                camera.lookAt(0, 0, 0);
                net.rotation.x += ((mouseY * 0.4) - net.rotation.x) * 0.04;

                renderer.render(scene, camera);
            };
            animate();
        }

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            if (prefersReducedMotion) renderer.render(scene, camera);
        });
    }

    // ==========================================================================
    // 3bis. CARTE PHOTO 3D DU HERO (tilt holographique)
    // ==========================================================================
    const photoWrap = document.getElementById('heroPhotoWrap');
    const photoCard = document.getElementById('heroPhotoCard');
    if (!prefersReducedMotion && photoWrap && photoCard) {
        const hasHover = window.matchMedia('(hover: hover) and (min-width: 993px)').matches;

        if (hasHover) {
            const MAX_TILT = 14;
            photoWrap.addEventListener('mousemove', (e) => {
                const rect = photoWrap.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width;
                const py = (e.clientY - rect.top) / rect.height;
                const rotateY = (px - 0.5) * MAX_TILT * 2;
                const rotateX = (0.5 - py) * MAX_TILT * 2;

                photoCard.classList.add('tilting');
                photoCard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
                photoCard.style.setProperty('--px', `${px * 100}%`);
                photoCard.style.setProperty('--py', `${py * 100}%`);
            });

            photoWrap.addEventListener('mouseleave', () => {
                photoCard.classList.remove('tilting');
                photoCard.style.transform = '';
            });
        }
    }

    // ==========================================================================
    // 4. GSAP — Révélations au scroll
    // ==========================================================================
    if (!prefersReducedMotion && window.gsap && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);

        const heroDelay = alreadyVisited ? 0.15 : 0.7;
        gsap.timeline({ delay: heroDelay }).from('.animate-hero', {
            opacity: 0, y: 34, duration: 0.9, stagger: 0.1, ease: 'power4.out'
        });

        gsap.utils.toArray('.card-saas, .timeline-item, .project-card, .certification-card, h2.display')
            .forEach(el => {
                gsap.from(el, {
                    scrollTrigger: { trigger: el, start: 'top 88%' },
                    opacity: 0, y: 40, duration: 0.8, ease: 'power3.out'
                });
            });

        gsap.utils.toArray('.progress-bar').forEach(bar => {
            const target = bar.style.width;
            bar.style.width = '0%';
            ScrollTrigger.create({
                trigger: bar,
                start: 'top 92%',
                once: true,
                onEnter: () => gsap.to(bar, { width: target, duration: 1.4, ease: 'power2.out' })
            });
        });
    }

    // ==========================================================================
    // 5. TYPEWRITER
    // ==========================================================================
    const typewriterElement = document.getElementById('typewriter');
    if (!prefersReducedMotion && typewriterElement) {
        const words = ['DÉVELOPPEUR FULL STACK', "ARCHITECTE D'INTERFACES", 'GÉNIE LOGICIEL', 'EXPLORATEUR DE CODE'];
        let wi = 0, ci = words[0].length, deleting = true;
        function type() {
            const word = words[wi];
            typewriterElement.textContent = deleting ? word.substring(0, ci - 1) : word.substring(0, ci + 1);
            ci = deleting ? ci - 1 : ci + 1;
            let speed = deleting ? 40 : 85;
            if (!deleting && ci === word.length) { deleting = true; speed = 2200; }
            else if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; speed = 400; }
            setTimeout(type, speed);
        }
        setTimeout(type, 2000);
    }

    // ==========================================================================
    // 6. SPOTLIGHT PANNEAUX + SCROLL / NAVBAR
    // ==========================================================================
    document.querySelectorAll('.card-saas, .project-card, .certification-card').forEach(card => {
        card.addEventListener('mousemove', e => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
            card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
        }, { passive: true });
    });

    const nav = document.getElementById('mainNavbar');
    const navbarCollapse = document.getElementById('navbarNav');
    const scrollBar = document.getElementById('scrollBar');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    function handleScroll(scrollY) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? scrollY / max : 0;
        scrollTarget = progress;
        if (scrollBar) scrollBar.style.width = (progress * 100) + '%';
        if (nav) nav.classList.toggle('navbar-scrolled', scrollY > 50);

        let current = '';
        sections.forEach(sec => {
            if (scrollY >= sec.offsetTop - 220) current = sec.id;
        });
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === '#' + current);
        });
    }

    if (lenis) {
        lenis.on('scroll', ({ scroll }) => handleScroll(scroll));
    } else {
        window.addEventListener('scroll', () => handleScroll(window.scrollY), { passive: true });
    }

    // Navigation fluide sur tous les liens d'ancrage [data-scroll] + fermeture du menu mobile
    document.querySelectorAll('a[data-scroll], .nav-link').forEach(link => {
        link.addEventListener('click', e => {
            const href = link.getAttribute('href');
            if (!href || !href.startsWith('#')) return;
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                if (lenis) {
                    lenis.scrollTo(target, { offset: -70 });
                } else {
                    target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                }
                if (navbarCollapse && navbarCollapse.classList.contains('show') && window.bootstrap) {
                    const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse) || new bootstrap.Collapse(navbarCollapse, { toggle: false });
                    bsCollapse.hide();
                }
            }
        });
    });

    // ==========================================================================
    // 7. TERMINAL DE TRANSMISSION (Formulaire de contact sécurisé + envoi réel)
    // ==========================================================================
    const contactForm = document.getElementById('contactForm');
    const contactTerminal = document.getElementById('contact-terminal');
    const terminalOutput = document.querySelector('.terminal-output');
    const terminalActions = document.getElementById('terminal-actions');
    const terminalMailto = document.getElementById('terminalMailto');
    const terminalWhatsapp = document.getElementById('terminalWhatsapp');
    const terminalReset = document.getElementById('terminalReset');

    if (contactForm && contactTerminal && terminalOutput) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = (document.getElementById('contactName')?.value || '').trim();
            const email = (document.getElementById('contactEmail')?.value || '').trim();
            const message = (document.getElementById('contactMessage')?.value || '').trim();

            // Préparer les liens d'envoi réel (Email & WhatsApp)
            const subject = encodeURIComponent(`[Portfolio Galaxy OS] Message de ${name}`);
            const body = encodeURIComponent(`Nom : ${name}\nEmail : ${email}\n\nMessage :\n${message}`);
            const mailtoUrl = `mailto:rolandrangba@gmail.com?subject=${subject}&body=${body}`;
            const waText = encodeURIComponent(`Bonjour Roland, je suis ${name} (${email}).\n\n${message}`);
            const waUrl = `https://wa.me/2250173931199?text=${waText}`;

            if (terminalMailto) terminalMailto.href = mailtoUrl;
            if (terminalWhatsapp) terminalWhatsapp.href = waUrl;

            contactForm.classList.add('d-none');
            contactTerminal.classList.remove('d-none');
            if (terminalActions) terminalActions.classList.add('d-none');

            const shortMsg = message.length > 50 ? message.substring(0, 50) + '...' : message;
            const logs = [
                `> GALAXY_OS v1.0 - INITIALISATION DE LA TRANSMISSION...`,
                `> Canal de communication préparé... [OK]`,
                `> Émetteur identifié : ${name} (${email})`,
                `> Payload : "${shortMsg}"`,
                `> Paquet prêt à être expédié. Ouverture de votre client mail ou choisissez un canal ci-dessous :`
            ];

            let logIndex = 0;
            terminalOutput.textContent = '';

            function printNextLine() {
                if (logIndex < logs.length) {
                    const line = document.createElement('div');
                    line.className = 'terminal-line';
                    line.textContent = logs[logIndex]; // textContent évite toute injection XSS
                    terminalOutput.appendChild(line);
                    logIndex++;
                    const bodyEl = contactTerminal.querySelector('.terminal-body');
                    if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight;
                    setTimeout(printNextLine, prefersReducedMotion ? 50 : 320);
                } else {
                    const cursor = document.createElement('span');
                    cursor.className = 'terminal-cursor';
                    terminalOutput.appendChild(cursor);
                    if (terminalActions) terminalActions.classList.remove('d-none');
                    window.location.href = mailtoUrl;
                }
            }

            printNextLine();
        });

        if (terminalReset) {
            terminalReset.addEventListener('click', () => {
                contactTerminal.classList.add('d-none');
                contactForm.classList.remove('d-none');
            });
        }
    }

    // ==========================================================================
    // 8. SÉLECTEUR DE COULEURS NÉON (Color Theme Picker)
    // ==========================================================================
    const themePicker = document.getElementById('theme-picker');
    const themeToggleBtn = document.querySelector('.theme-toggle-btn');
    const themeOpts = document.querySelectorAll('.theme-opt');

    if (themePicker && themeToggleBtn && themeOpts.length > 0) {
        themeToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = themePicker.classList.toggle('open');
            themeToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });

        document.addEventListener('click', () => {
            themePicker.classList.remove('open');
            themeToggleBtn.setAttribute('aria-expanded', 'false');
        });

        themePicker.addEventListener('click', (e) => {
            e.stopPropagation();
        });

        const themes = {
            cyan:    { color: '#00F0FF', rgb: '0, 240, 255' },
            magenta: { color: '#FF2E97', rgb: '255, 46, 151' },
            violet:  { color: '#8B5CFF', rgb: '139, 92, 255' },
            lime:    { color: '#B4FF3A', rgb: '180, 255, 58' },
            orange:  { color: '#FF9F0A', rgb: '255, 159, 10' }
        };

        function applyTheme(themeName) {
            const theme = themes[themeName];
            if (!theme) return;

            const root = document.documentElement;
            root.style.setProperty('--cyan', theme.color);
            root.style.setProperty('--cyan-rgb', theme.rgb);
            root.style.setProperty('--glow-cyan', `0 0 12px rgba(${theme.rgb}, 0.55)`);
            root.style.setProperty('--line', `1px solid rgba(${theme.rgb}, 0.14)`);

            if (typeof updateGalaxyAccent === 'function') {
                updateGalaxyAccent(theme.color);
            }

            themeOpts.forEach(opt => {
                opt.classList.toggle('active', opt.getAttribute('data-color') === themeName);
            });

            localStorage.setItem('galaxy-os-theme', themeName);
        }

        themeOpts.forEach(opt => {
            opt.addEventListener('click', () => {
                applyTheme(opt.getAttribute('data-color'));
            });
        });

        const savedTheme = localStorage.getItem('galaxy-os-theme');
        if (savedTheme) applyTheme(savedTheme);
    }

    // ==========================================================================
    // 9. VISIONNEUSE PLEIN ÉCRAN DES PROJETS (Lightbox HUD)
    // ==========================================================================
    const lightbox = document.getElementById('project-lightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxClose = document.getElementById('lightboxClose');
    const lightboxBackdrop = document.querySelector('.lightbox-backdrop');

    if (lightbox && lightboxImg) {
        const openLightbox = (src, title) => {
            lightboxImg.src = src;
            lightboxImg.alt = title || 'Aperçu du projet';
            if (lightboxTitle) lightboxTitle.textContent = title || 'APERÇU DE LA MISSION';
            lightbox.classList.add('open');
            lightbox.setAttribute('aria-hidden', 'false');
            if (lenis) lenis.stop();
        };

        const closeLightbox = () => {
            lightbox.classList.remove('open');
            lightbox.setAttribute('aria-hidden', 'true');
            if (lenis) lenis.start();
        };

        document.querySelectorAll('.btn-lightbox').forEach(btn => {
            btn.addEventListener('click', () => {
                const src = btn.getAttribute('data-img');
                const title = btn.getAttribute('data-title');
                if (src) openLightbox(src, title);
            });
        });

        if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
        if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && lightbox.classList.contains('open')) {
                closeLightbox();
            }
        });
    }
});
