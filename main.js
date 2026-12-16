/* ============================================================
   SANOJ SISTEMAS — main.js
   Three.js animated background + UI interactions
   ============================================================ */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================================================
// 1. THREE.JS BACKGROUND (discreto, não quebra o site se falhar)
// ============================================================
function initBackground() {
    if (typeof THREE === 'undefined') return;

    const canvas = document.querySelector('#bg-canvas');
    if (!canvas) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0A111A, 0.028);

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.setZ(30);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    // Icosaedro
    const techMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(12, 2),
        new THREE.MeshBasicMaterial({ color: 0x56C5FF, wireframe: true, transparent: true, opacity: 0.07 })
    );
    techMesh.position.set(15, 0, 0);
    scene.add(techMesh);

    // Grid digital
    const gridGeo = new THREE.PlaneGeometry(160, 160, 60, 60);
    const count = gridGeo.attributes.position.count;
    const zBase = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        zBase[i] = (Math.random() - 0.5) * 0.5;
        gridGeo.attributes.position.setZ(i, zBase[i]);
    }

    const digitalGrid = new THREE.Mesh(
        gridGeo,
        new THREE.MeshBasicMaterial({ color: 0x56C5FF, wireframe: true, transparent: true, opacity: 0.05 })
    );
    digitalGrid.rotation.x = -Math.PI / 2.2;
    digitalGrid.position.y = -15;
    scene.add(digitalGrid);

    // Mouse e scroll
    let halfW = window.innerWidth / 2;
    let halfH = window.innerHeight / 2;
    let mouseX = 0, mouseY = 0;
    let scrollY = window.scrollY;

    document.addEventListener('mousemove', e => {
        mouseX = e.clientX - halfW;
        mouseY = e.clientY - halfH;
    });
    window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

    // Resize
    window.addEventListener('resize', () => {
        halfW = window.innerWidth / 2;
        halfH = window.innerHeight / 2;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    const motion = prefersReducedMotion ? 0 : 1;

    function animate() {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        techMesh.rotation.y += 0.0015 * motion;
        techMesh.rotation.x += 0.0008 * motion;
        techMesh.rotation.z += 0.0004 * motion;

        const targetX = mouseX * 0.001 * motion;
        const targetY = mouseY * 0.001 * motion;

        techMesh.position.x += (15 + targetX * 10 - techMesh.position.x) * 0.05;
        techMesh.position.y += (targetY * 10 - techMesh.position.y) * 0.05;

        const positions = digitalGrid.geometry.attributes.position;
        const mappedMX = targetX * 80;
        const mappedMY = targetY * 80;

        for (let i = 0; i < count; i++) {
            const x = positions.getX(i);
            const y = positions.getY(i);
            const dist = Math.sqrt((x - mappedMX) ** 2 + (y + mappedMY) ** 2);
            let z = zBase[i];
            if (dist < 25) z += (25 - dist) * 0.25;
            z += Math.sin(t * 2 + x * 0.1 + y * 0.1) * 0.25 * motion;
            positions.setZ(i, z);
        }
        positions.needsUpdate = true;

        camera.position.y = -(scrollY * 0.008);
        renderer.render(scene, camera);
    }

    animate();
}

initBackground();

// ============================================================
// 2. SERVICES INTERACTIVE TABS
// ============================================================
const serviceItems = document.querySelectorAll('.service-item');
const visualPanels = document.querySelectorAll('.service-visual-panel');

function activateService(item) {
    serviceItems.forEach(s => s.classList.remove('active'));
    visualPanels.forEach(vp => vp.classList.remove('active'));

    item.classList.add('active');
    const target = document.getElementById('sv-' + item.dataset.service);
    if (target) target.classList.add('active');
}

serviceItems.forEach(item => {
    item.addEventListener('click', () => activateService(item));
    item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activateService(item);
        }
    });
});

// ============================================================
// 3. MOBILE MENU TOGGLE
// ============================================================
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

if (menuToggle && navLinks) {
    const setMenu = open => {
        navLinks.classList.toggle('open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    };

    menuToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
}

// ============================================================
// 4. SCROLL REVEAL (IntersectionObserver)
// ============================================================
if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealEls = document.querySelectorAll(
        '.service-item, .tech-logo-card, .system-feature, .system-card, .why-item, .process-step'
    );

    const revealObserver = new IntersectionObserver(entries => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                entry.target.style.animationDelay = (i % 4) * 80 + 'ms';
                entry.target.style.animationPlayState = 'running';
                entry.target.style.opacity = '1';
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    revealEls.forEach(el => {
        el.style.opacity = '0';
        el.style.animationPlayState = 'paused';
        revealObserver.observe(el);
    });
}

// ============================================================
// 5. NAVBAR SCROLL EFFECT
// ============================================================
const navbar = document.querySelector('.navbar');
if (navbar) {
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

// ============================================================
// 6. VITRINE DO SISTEMA (troca automática a cada 3s + ampliar)
// ============================================================
const showcase = document.querySelector('[data-showcase]');

if (showcase) {
    const tabs = Array.from(showcase.querySelectorAll('.sc-tab'));
    const screens = Array.from(showcase.querySelectorAll('.sc-screen'));
    const caption = showcase.querySelector('.sc-caption');
    let current = 0;

    const select = index => {
        const previous = current;
        current = index;

        tabs.forEach((tab, i) => {
            const on = i === index;
            tab.classList.toggle('active', on);
            tab.setAttribute('aria-selected', String(on));
            tab.tabIndex = on ? 0 : -1;
        });

        screens.forEach((screen, i) => {
            const on = i === index;
            screen.classList.toggle('active', on);
            screen.classList.toggle('is-leaving', i === previous && !on); // sai pela esquerda
            screen.setAttribute('aria-hidden', String(!on));
            screen.inert = !on;
        });

        caption.textContent = tabs[index].dataset.caption;
    };

    select(0);

    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => select(i));

        tab.addEventListener('keydown', e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            select(next);
            tabs[next].focus();
        });

        // Fim da barra de progresso (3s) → próxima tela, sempre em ordem
        tab.addEventListener('animationend', e => {
            if (e.animationName !== 'scProgress') return;
            select((current + 1) % tabs.length);
        });
    });

    // Ampliar a tela (pausa a troca enquanto estiver aberto)
    const lightbox = document.getElementById('lightbox');
    if (lightbox && typeof lightbox.showModal === 'function') {
        const lightboxImg = lightbox.querySelector('img');

        showcase.querySelectorAll('.sc-zoom').forEach(btn => {
            btn.addEventListener('click', () => {
                const img = btn.querySelector('img');
                lightboxImg.src = img.currentSrc || img.src;
                lightboxImg.alt = img.alt;
                showcase.classList.add('is-paused');
                lightbox.showModal();
            });
        });

        lightbox.addEventListener('click', () => lightbox.close());
        lightbox.addEventListener('close', () => showcase.classList.remove('is-paused'));
    }
}

// ============================================================
// 7. TERMINAL DO HERO (linhas aparecem em sequência)
// ============================================================
const terminal = document.querySelector('[data-terminal]');
if (terminal) {
    const lines = Array.from(terminal.querySelectorAll('.t-line'));
    if (prefersReducedMotion) {
        lines.forEach(l => l.classList.add('is-shown'));
    } else {
        terminal.classList.add('is-typing');
        lines.forEach((line, i) => {
            setTimeout(() => line.classList.add('is-shown'), 500 + i * 650);
        });
    }
}

// ============================================================
// 8. BARRA DE PROGRESSO DE ROLAGEM
// ============================================================
const progressBar = document.getElementById('scroll-progress');
if (progressBar) {
    const updateProgress = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
        progressBar.style.transform = 'scaleX(' + ratio + ')';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
}

// ============================================================
// 9. MENU: DESTACA A SEÇÃO ATUAL
// ============================================================
if ('IntersectionObserver' in window) {
    const menuLinks = Array.from(document.querySelectorAll('.nav-links a'));
    const heroSection = document.querySelector('.hero');
    if (heroSection) heroSection.dataset.spy = 'inicio';
    const sections = [heroSection, ...['servicos', 'portfolio', 'sobre', 'processo']
        .map(id => document.getElementById(id))].filter(Boolean);

    const spy = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const id = entry.target.dataset.spy || entry.target.id;
            menuLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(sec => spy.observe(sec));
}