
document.addEventListener('DOMContentLoaded', () => {
    const screen1 = document.getElementById('screen-1');
    const screen2 = document.getElementById('screen-2');
    const screen3 = document.getElementById('screen-3');
    const screen4 = document.getElementById('screen-4');
    const screen5 = document.getElementById('screen-5');
    const envelope = document.getElementById('envelope');
    const waxSealBtn = document.getElementById('wax-seal-btn');
    const canopy = document.getElementById('flower-canopy');
    const floatingControls = document.getElementById('floating-controls');
    const letterBody = document.getElementById('letter-body');
    const letterSignature = document.getElementById('letter-signature');
    const skipTypewriterBtn = document.getElementById('skip-typewriter-btn');
    const polaroidGrid3 = document.getElementById('polaroid-grid-3');
    const polaroidGrid6 = document.getElementById('polaroid-grid-6');
    const fileInput = document.getElementById('polaroid-file-input');
    const toScreen3Btn = document.getElementById('to-screen-3-btn');
    const toScreen4Btn = document.getElementById('to-screen-4-btn');
    const toScreen5Btn = document.getElementById('to-screen-5-btn');
    const backToScreen2Btn = document.getElementById('back-to-screen-2-btn');
    const backToScreen3Btn = document.getElementById('back-to-screen-3-btn');
    const backToScreen4Btn = document.getElementById('back-to-screen-4-btn');
    const replayFrom5Btn = document.getElementById('replay-from-5-btn');
    const musicToggleBtn = document.getElementById('music-toggle-btn');
    const musicIcon = document.getElementById('music-icon');
    const musicLabel = document.getElementById('music-label');
    const interactiveBouquet = document.getElementById('interactive-bouquet-container');

    const heartsCanvas = document.getElementById('colliding-hearts-canvas');
    const hCtx = heartsCanvas.getContext('2d');
    let heartsAnimFrame = null;
    let heartsRunning = false;
    let heartParticles = [];
    let collisionSparks = [];

    let triggered = false;
    let typewriterTimer = null;
    let transitionTimers = [];
    let activeCollection = null; // '3' or '6'
    let activePhotoIndex = null;

    // COLLIDING HEARTS ENGINE
    const heartColors = [
        'rgba(244, 164, 184, 0.55)',
        'rgba(230, 50, 75, 0.52)',
        'rgba(232, 198, 120, 0.55)',
        'rgba(255, 133, 162, 0.52)',
        'rgba(255, 224, 178, 0.48)'
    ];

    function resizeHeartsCanvas() {
        heartsCanvas.width = window.innerWidth;
        heartsCanvas.height = window.innerHeight;
    }

    window.addEventListener('resize', () => {
        if (heartsRunning) resizeHeartsCanvas();
    });

    function initCollidingHearts() {
        resizeHeartsCanvas();
        heartParticles = [];
        collisionSparks = [];
        const count = window.innerWidth < 640 ? 18 : 28;

        for (let i = 0; i < count; i++) {
            const radius = 12 + Math.random() * 14;
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.4 + Math.random() * 2.1;
            heartParticles.push({
                x: radius + Math.random() * (heartsCanvas.width - radius * 2),
                y: radius + Math.random() * (heartsCanvas.height - radius * 2),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius,
                color: heartColors[Math.floor(Math.random() * heartColors.length)],
                rot: (Math.random() - 0.5) * 0.5,
                vRot: (Math.random() - 0.5) * 0.025,
                flash: 0
            });
        }
    }

    function drawHeartShape(ctx, x, y, size, color, rotation) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.beginPath();
        const topCurveHeight = size * 0.3;
        ctx.moveTo(0, topCurveHeight);
        ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, topCurveHeight);
        ctx.bezierCurveTo(-size / 2, (size + topCurveHeight) / 2, 0, (size + topCurveHeight) / 1.35, 0, size);
        ctx.bezierCurveTo(0, (size + topCurveHeight) / 1.35, size / 2, (size + topCurveHeight) / 2, size / 2, topCurveHeight);
        ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, topCurveHeight);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    function spawnCollisionSpark(x, y) {
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
            const spd = 1.2 + Math.random() * 2.2;
            collisionSparks.push({
                x, y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                life: 1,
                size: 3 + Math.random() * 3
            });
        }
    }

    function updateAndRenderHearts() {
        if (!heartsRunning) return;
        hCtx.clearRect(0, 0, heartsCanvas.width, heartsCanvas.height);

        for (let i = 0; i < heartParticles.length; i++) {
            const p = heartParticles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vRot;
            if (p.flash > 0) p.flash = Math.max(0, p.flash - 0.04);

            if (p.x - p.radius < 0) { p.x = p.radius; p.vx *= -1; }
            else if (p.x + p.radius > heartsCanvas.width) { p.x = heartsCanvas.width - p.radius; p.vx *= -1; }

            if (p.y - p.radius < 0) { p.y = p.radius; p.vy *= -1; }
            else if (p.y + p.radius > heartsCanvas.height) { p.y = heartsCanvas.height - p.radius; p.vy *= -1; }
        }

        for (let i = 0; i < heartParticles.length; i++) {
            for (let j = i + 1; j < heartParticles.length; j++) {
                const a = heartParticles[i];
                const b = heartParticles[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const minDist = a.radius + b.radius;

                if (dist < minDist && dist > 0) {
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const overlap = (minDist - dist) / 2;
                    a.x -= nx * overlap;
                    a.y -= ny * overlap;
                    b.x += nx * overlap;
                    b.y += ny * overlap;

                    const dvx = b.vx - a.vx;
                    const dvy = b.vy - a.vy;
                    const velAlongNormal = dvx * nx + dvy * ny;

                    if (velAlongNormal < 0) {
                        const impulse = -velAlongNormal;
                        a.vx -= impulse * nx;
                        a.vy -= impulse * ny;
                        b.vx += impulse * nx;
                        b.vy += impulse * ny;

                        a.flash = 1;
                        b.flash = 1;
                        spawnCollisionSpark((a.x + b.x) / 2, (a.y + b.y) / 2);
                    }
                }
            }
        }

        for (let i = 0; i < heartParticles.length; i++) {
            const p = heartParticles[i];
            const drawSize = p.radius * 1.9 + (p.flash * 5);
            const renderColor = p.flash > 0.2 ? `rgba(255, 232, 168, ${0.55 + p.flash * 0.4})` : p.color;
            drawHeartShape(hCtx, p.x, p.y - drawSize * 0.45, drawSize, renderColor, p.rot);
        }

        for (let s = collisionSparks.length - 1; s >= 0; s--) {
            const sp = collisionSparks[s];
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life -= 0.03;
            if (sp.life <= 0) {
                collisionSparks.splice(s, 1);
            } else {
                drawHeartShape(hCtx, sp.x, sp.y, sp.size * 1.6, `rgba(255, 224, 150, ${sp.life * 0.75})`, 0);
            }
        }

        heartsAnimFrame = requestAnimationFrame(updateAndRenderHearts);
    }

    function startCollidingHearts() {
        resizeHeartsCanvas();
        initCollidingHearts();
        heartsCanvas.classList.add('active');
        if (!heartsRunning) {
            heartsRunning = true;
            updateAndRenderHearts();
        }
    }

    function stopCollidingHearts() {
        heartsRunning = false;
        heartsCanvas.classList.remove('active');
        if (heartsAnimFrame) {
            cancelAnimationFrame(heartsAnimFrame);
            heartsAnimFrame = null;
        }
        hCtx.clearRect(0, 0, heartsCanvas.width, heartsCanvas.height);
    }

    // NAVIGATION
    function showScreen(targetScreen) {
        [screen1, screen2, screen3, screen4, screen5].forEach((scr) => {
            scr.classList.remove('screen-active', 'flex');
            scr.classList.add('screen-hidden');
        });

        targetScreen.classList.remove('screen-hidden');
        targetScreen.classList.add('flex');
        requestAnimationFrame(() => {
            targetScreen.classList.add('screen-active');
        });

        if (targetScreen === screen1) {
            document.body.classList.add('lock-scroll');
            floatingControls.classList.add('hidden');
            floatingControls.classList.remove('flex');
            stopCollidingHearts();
        } else {
            document.body.classList.remove('lock-scroll');
            floatingControls.classList.remove('hidden');
            floatingControls.classList.add('flex');
            window.scrollTo({ top: 0, behavior: 'smooth' });

            if (targetScreen === screen2) {
                startCollidingHearts();
            } else {
                stopCollidingHearts();
            }
        }
    }

    // LOVE MESSAGE
    const loveMessage =
        "Every single day with you feels like my favorite chapter. Looking back at all our laughs, late-night talks, and quiet moments together, I realize how lucky I am to call you mine.\n\n" +
        "Thank you for being my safe place, my best friend, and the reason behind my happiest smiles. No matter how much time passes, I will always choose you—in every lifetime, every season, and every heartbeat.\n\n" +
        "Happy Anniversary, my love. Here's to forever with you.";

    // 3 POLAROIDS DATA (Screen 3)
    const memories3 = [
        { title: "First Spark", date: "Moment I", tilt: "-rotate-2", note: "The day everything started. Your smile instantly became my favorite view.", img: null, gradient: "from-[#6e0914] via-[#9e1627] to-[#4a040c]" },
        { title: "Endless Laughter", date: "Moment II", tilt: "rotate-1", note: "Every moment with you is filled with genuine happiness and warmth.", img: null, gradient: "from-[#821122] via-[#b8283e] to-[#570712]" },
        { title: "Safe Haven", date: "Moment III", tilt: "-rotate-1", note: "In your arms is where I always belong. Thank you for everything.", img: null, gradient: "from-[#5e0711] via-[#8f1324] to-[#3d0309]" }
    ];

    // 6 POLAROIDS DATA (Screen 5)
    const memories6 = [
        { title: "First Encounters", date: "Chapter I", tilt: "-rotate-2", note: "The day everything changed for the better. I still remember how effortlessly you made me smile.", img: null, gradient: "from-[#6e0914] via-[#9e1627] to-[#4a040c]" },
        { title: "Late Night Talks", date: "Chapter II", tilt: "rotate-1", note: "Out of all the places I've ever been, right next to you will always be my favorite place to be.", img: null, gradient: "from-[#821122] via-[#b8283e] to-[#570712]" },
        { title: "Our First Date", date: "Chapter III", tilt: "-rotate-1", note: "Your laugh is my absolute favorite sound in the world. You light up every room.", img: null, gradient: "from-[#5e0711] via-[#8f1324] to-[#3d0309]" },
        { title: "Laughing Together", date: "Chapter IV", tilt: "rotate-2", note: "Exploring life side by side with you makes every ordinary moment feel extraordinary.", img: null, gradient: "from-[#740a17] via-[#a31a2d] to-[#42040c]" },
        { title: "My Safe Haven", date: "Chapter V", tilt: "-rotate-1", note: "Even in total silence, just holding your hand brings me complete peace and comfort.", img: null, gradient: "from-[#620c15] via-[#911422] to-[#360307]" },
        { title: "Always & Forever", date: "Chapter VI", tilt: "rotate-1", note: "So many more sunsets, adventures, and dreams waiting for us. I love you endlessly.", img: null, gradient: "from-[#52050e] via-[#82101e] to-[#2d0206]" }
    ];

    const flowerPalettes = [
        { outer: '#8B0A1A', mid: '#B81428', inner: '#E02840', core: '#F7C868' },
        { outer: '#C91832', mid: '#E6324B', inner: '#FF6B81', core: '#FFE08A' },
        { outer: '#E05A7A', mid: '#F2859E', inner: '#FFB8C9', core: '#F5C45E' },
        { outer: '#F4A4B8', mid: '#FAD0DA', inner: '#FFF0F4', core: '#E8B654' },
        { outer: '#EFE2D3', mid: '#FAF3EB', inner: '#FFFFFF', core: '#DFAD4B' },
        { outer: '#D49A3A', mid: '#ECC06A', inner: '#FCE29C', core: '#9E1422' }
    ];

    const leafColors = ['#1B4326', '#255934', '#2E6B3E', '#14331C', '#387A49'];

    function createBotanicalSVG(type, palette) {
        if (type === 'leaf') {
            const c1 = leafColors[Math.floor(Math.random() * leafColors.length)];
            const c2 = leafColors[Math.floor(Math.random() * leafColors.length)];
            return `
                <svg viewBox="0 0 120 120" width="100%" height="100%" overflow="visible">
                    <path d="M60,108 C35,88 18,58 34,24 C46,38 56,56 60,76 C64,56 74,38 86,24 C102,58 85,88 60,108 Z" fill="${c1}" />
                    <path d="M60,105 C50,76 52,44 60,12 C68,44 70,76 60,105 Z" fill="${c2}" />
                    <path d="M60,104 L60,20" stroke="#76A87E" stroke-width="1.5" opacity="0.45" fill="none"/>
                </svg>
            `;
        }
        if (type === 'rose') {
            return `
                <svg viewBox="0 0 140 140" width="100%" height="100%" overflow="visible">
                    <g fill="${palette.outer}">
                        <circle cx="70" cy="36" r="28" /><circle cx="101" cy="54" r="28" /><circle cx="96" cy="90" r="28" /><circle cx="62" cy="103" r="28" /><circle cx="37" cy="78" r="28" /><circle cx="43" cy="44" r="28" />
                    </g>
                    <g fill="${palette.mid}">
                        <circle cx="70" cy="46" r="22" /><circle cx="90" cy="66" r="22" /><circle cx="74" cy="88" r="22" /><circle cx="49" cy="74" r="22" /><circle cx="52" cy="50" r="22" />
                    </g>
                    <g fill="${palette.inner}">
                        <circle cx="70" cy="56" r="16" /><circle cx="81" cy="71" r="16" /><circle cx="63" cy="78" r="16" /><circle cx="57" cy="63" r="15" />
                    </g>
                    <circle cx="70" cy="68" r="5" fill="${palette.core}" opacity="0.85" />
                </svg>
            `;
        }
        if (type === 'peony') {
            let outer = ''; let inner = '';
            for (let i = 0; i < 10; i++) outer += `<ellipse cx="70" cy="34" rx="20" ry="30" transform="rotate(${36*i} 70 70)" />`;
            for (let i = 0; i < 8; i++) inner += `<ellipse cx="70" cy="44" rx="15" ry="22" transform="rotate(${45*i+22} 70 70)" />`;
            return `
                <svg viewBox="0 0 140 140" width="100%" height="100%" overflow="visible">
                    <g fill="${palette.outer}">${outer}</g>
                    <g fill="${palette.mid}">${inner}</g>
                    <circle cx="70" cy="70" r="22" fill="${palette.inner}" />
                    <circle cx="70" cy="70" r="10" fill="${palette.core}" />
                </svg>
            `;
        }
        return `<svg viewBox="0 0 60 60" width="100%" height="100%" overflow="visible"><path d="M30,6 C46,16 52,38 30,54 C8,38 14,16 30,6 Z" fill="${palette.mid}" /></svg>`;
    }

    // TYPEWRITER
    function startTypewriter() {
        clearInterval(typewriterTimer);
        letterBody.textContent = '';
        letterBody.classList.add('typing-cursor');
        letterSignature.classList.remove('opacity-100');
        letterSignature.classList.add('opacity-0');
        skipTypewriterBtn.classList.remove('hidden');

        let index = 0;
        typewriterTimer = setInterval(() => {
            if (index < loveMessage.length) {
                letterBody.textContent += loveMessage.charAt(index);
                index++;
            } else {
                finishTypewriter();
            }
        }, 28);
    }

    function finishTypewriter() {
        clearInterval(typewriterTimer);
        letterBody.textContent = loveMessage;
        letterBody.classList.remove('typing-cursor');
        letterSignature.classList.remove('opacity-0');
        letterSignature.classList.add('opacity-100');
        skipTypewriterBtn.classList.add('hidden');
    }
    skipTypewriterBtn.addEventListener('click', finishTypewriter);

    // RENDER 3 POLAROIDS (Screen 3)
    function renderPolaroids3() {
        polaroidGrid3.innerHTML = '';
        memories3.forEach((mem, idx) => {
            const wrapper = document.createElement('div');
            wrapper.className = `polaroid-perspective ${mem.tilt} hover:rotate-0 transition-transform duration-300`;

            const mediaContent = mem.img
                ? `<img src="${mem.img}" alt="${mem.title}" class="w-full h-full object-cover" />`
                : `<div class="w-full h-full bg-gradient-to-br ${mem.gradient} flex flex-col items-center justify-center p-4 text-center text-[#fae7c3]">
                       <svg class="w-10 h-10 mb-2 opacity-80 text-[#f2859e]" fill="currentColor" viewBox="0 0 24 24">
                           <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                       </svg>
                       <span class="italic text-sm opacity-90">${mem.date}</span>
                       <span class="text-xs opacity-65 mt-1">Tap to read memory</span>
                   </div>`;

            wrapper.innerHTML = `
                <div class="polaroid-inner" role="button" tabindex="0" aria-label="Flip polaroid ${mem.title}">
                    <div class="polaroid-face">
                        <div class="relative w-full flex-1 rounded-sm overflow-hidden bg-[#2b0307] shadow-inner">
                            ${mediaContent}
                            <button type="button" data-collection="3" data-upload-idx="${idx}"
                                class="upload-photo-btn absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/65 hover:bg-black/85 text-[#fff6e5] text-xs italic backdrop-blur-sm border border-white/20 transition">
                                + Add Photo
                            </button>
                        </div>
                        <div class="pt-3 text-center">
                            <p class="script-title text-2xl !text-[#59070e] !drop-shadow-none leading-none">${mem.title}</p>
                        </div>
                    </div>
                    <div class="polaroid-face polaroid-back">
                        <span class="text-xs uppercase tracking-[0.22em] text-[#b58129] mb-2">${mem.date}</span>
                        <h4 class="script-title text-3xl !text-[#780707] !drop-shadow-none mb-3">${mem.title}</h4>
                        <p class="italic text-base sm:text-lg leading-relaxed text-[#3b080c]">"${mem.note}"</p>
                        <span class="mt-4 text-xs italic text-[#9e6b34]">Tap to flip back ↺</span>
                    </div>
                </div>
            `;

            wrapper.addEventListener('click', (e) => {
                if (e.target.closest('.upload-photo-btn')) return;
                wrapper.classList.toggle('flipped');
            });

            const uploadBtn = wrapper.querySelector('.upload-photo-btn');
            uploadBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                activeCollection = '3';
                activePhotoIndex = idx;
                fileInput.click();
            });

            polaroidGrid3.appendChild(wrapper);
        });
    }

    // RENDER 6 POLAROIDS (Screen 5)
    function renderPolaroids6() {
        polaroidGrid6.innerHTML = '';
        memories6.forEach((mem, idx) => {
            const wrapper = document.createElement('div');
            wrapper.className = `polaroid-perspective ${mem.tilt} hover:rotate-0 transition-transform duration-300`;

            const mediaContent = mem.img
                ? `<img src="${mem.img}" alt="${mem.title}" class="w-full h-full object-cover" />`
                : `<div class="w-full h-full bg-gradient-to-br ${mem.gradient} flex flex-col items-center justify-center p-4 text-center text-[#fae7c3]">
                       <svg class="w-10 h-10 mb-2 opacity-80 text-[#f2859e]" fill="currentColor" viewBox="0 0 24 24">
                           <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                       </svg>
                       <span class="italic text-sm opacity-90">${mem.date}</span>
                       <span class="text-xs opacity-65 mt-1">Tap to read memory</span>
                   </div>`;

            wrapper.innerHTML = `
                <div class="polaroid-inner" role="button" tabindex="0" aria-label="Flip polaroid ${mem.title}">
                    <div class="polaroid-face">
                        <div class="relative w-full flex-1 rounded-sm overflow-hidden bg-[#2b0307] shadow-inner">
                            ${mediaContent}
                            <button type="button" data-collection="6" data-upload-idx="${idx}"
                                class="upload-photo-btn absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-black/65 hover:bg-black/85 text-[#fff6e5] text-xs italic backdrop-blur-sm border border-white/20 transition">
                                + Add Photo
                            </button>
                        </div>
                        <div class="pt-3 text-center">
                            <p class="script-title text-2xl !text-[#59070e] !drop-shadow-none leading-none">${mem.title}</p>
                        </div>
                    </div>
                    <div class="polaroid-face polaroid-back">
                        <span class="text-xs uppercase tracking-[0.22em] text-[#b58129] mb-2">${mem.date}</span>
                        <h4 class="script-title text-3xl !text-[#780707] !drop-shadow-none mb-3">${mem.title}</h4>
                        <p class="italic text-base sm:text-lg leading-relaxed text-[#3b080c]">"${mem.note}"</p>
                        <span class="mt-4 text-xs italic text-[#9e6b34]">Tap to flip back ↺</span>
                    </div>
                </div>
            `;

            wrapper.addEventListener('click', (e) => {
                if (e.target.closest('.upload-photo-btn')) return;
                wrapper.classList.toggle('flipped');
            });

            const uploadBtn = wrapper.querySelector('.upload-photo-btn');
            uploadBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                activeCollection = '6';
                activePhotoIndex = idx;
                fileInput.click();
            });

            polaroidGrid6.appendChild(wrapper);
        });
    }

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file && activePhotoIndex !== null) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                if (activeCollection === '3') {
                    memories3[activePhotoIndex].img = ev.target.result;
                    renderPolaroids3();
                } else if (activeCollection === '6') {
                    memories6[activePhotoIndex].img = ev.target.result;
                    renderPolaroids6();
                }
            };
            reader.readAsDataURL(file);
        }
        fileInput.value = '';
    });

    // AUDIO / MUSIC
    let isMusicPlaying = false;
    let melodyLoop = null;
    let synth = null;

    async function toggleMusic() {
        try {
            if (!isMusicPlaying) {
                await Tone.start();
                if (!synth) {
                    const reverb = new Tone.Reverb({ decay: 4, wet: 0.45 }).toDestination();
                    synth = new Tone.PolySynth(Tone.Synth, {
                        oscillator: { type: 'sine' },
                        envelope: { attack: 0.08, decay: 0.6, sustain: 0.25, release: 1.8 }
                    }).connect(reverb);
                    synth.volume.value = -10;

                    const notes = ['F4', 'A4', 'C5', 'E5', 'E4', 'G4', 'B4', 'D5', 'D4', 'F4', 'A4', 'C5', 'C4', 'E4', 'G4', 'B4'];
                    let step = 0;
                    melodyLoop = new Tone.Loop((time) => {
                        synth.triggerAttackRelease(notes[step % notes.length], '4n', time);
                        step++;
                    }, '4n');
                }
                Tone.Transport.bpm.value = 76;
                melodyLoop.start(0);
                Tone.Transport.start();
                isMusicPlaying = true;
                musicIcon.textContent = '❚❚';
                musicLabel.textContent = 'Pause Melody';
            } else {
                Tone.Transport.pause();
                isMusicPlaying = false;
                musicIcon.textContent = '♪';
                musicLabel.textContent = 'Play Melody';
            }
        } catch (err) {
            console.warn('Audio error:', err);
        }
    }
    musicToggleBtn.addEventListener('click', toggleMusic);

    // SCREEN 1 FLOWER EXPLOSION
    function triggerFlowerExplosion() {
        if (triggered) return;
        triggered = true;

        envelope.classList.add('opened');
        canopy.innerHTML = '';
        canopy.classList.remove('fading-out');
        canopy.style.display = 'block';

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const centerX = vw / 2;
        const centerY = vh / 2;
        const maxDist = Math.hypot(centerX, centerY);

        const baseSize = Math.max(122, Math.min(vw, vh) * 0.25);
        const stepX = baseSize * 0.56;
        const stepY = baseSize * 0.56;
        const cols = Math.ceil(vw / stepX) + 2;
        const rows = Math.ceil(vh / stepY) + 2;

        const items = [];
        for (let r = -1; r <= rows; r++) {
            for (let c = -1; c <= cols; c++) {
                const jitterX = (Math.random() - 0.5) * stepX * 0.72;
                const jitterY = (Math.random() - 0.5) * stepY * 0.72;
                const x = c * stepX + jitterX;
                const y = r * stepY + jitterY;
                const dist = Math.hypot(x - centerX, y - centerY);

                if (Math.random() > 0.35) {
                    items.push({ x, y, dist, type: 'leaf', palette: flowerPalettes[0], size: baseSize * (0.9 + Math.random() * 0.4), zIndex: 1 });
                }
                const palette = flowerPalettes[Math.floor(Math.random() * flowerPalettes.length)];
                const type = Math.random() > 0.44 ? 'rose' : 'peony';
                items.push({ x, y, dist, type, palette, size: baseSize * (0.92 + Math.random() * 0.48), zIndex: 10 + Math.floor(Math.random() * 20) });
            }
        }

        items.sort((a, b) => a.dist - b.dist);
        const fragment = document.createDocumentFragment();

        items.forEach((item) => {
            const el = document.createElement('div');
            el.className = 'bloom-item';
            const normalizedDist = item.dist / maxDist;
            const delay = (normalizedDist * 1.1) + (Math.random() * 0.16);
            const duration = 0.72 + Math.random() * 0.4;
            const rotStart = (Math.random() - 0.5) * 90;
            const rotEnd = rotStart + (Math.random() - 0.5) * 45;
            const targetScale = 0.96 + Math.random() * 0.24;

            el.style.left = `${item.x}px`;
            el.style.top = `${item.y}px`;
            el.style.width = `${item.size}px`;
            el.style.height = `${item.size}px`;
            el.style.zIndex = item.zIndex;
            el.style.setProperty('--delay', `${delay.toFixed(2)}s`);
            el.style.setProperty('--dur', `${duration.toFixed(2)}s`);
            el.style.setProperty('--rot-start', `${rotStart.toFixed(1)}deg`);
            el.style.setProperty('--rot-end', `${rotEnd.toFixed(1)}deg`);
            el.style.setProperty('--target-scale', targetScale.toFixed(2));

            el.innerHTML = createBotanicalSVG(item.type, item.palette);
            fragment.appendChild(el);
        });

        canopy.appendChild(fragment);

        const fadeTimer = setTimeout(() => {
            canopy.classList.add('fading-out');
            showScreen(screen2);
            startTypewriter();

            const cleanupTimer = setTimeout(() => {
                canopy.style.display = 'none';
                canopy.innerHTML = '';
                canopy.classList.remove('fading-out');
            }, 1150);
            transitionTimers.push(cleanupTimer);
        }, 3500);

        transitionTimers.push(fadeTimer);
    }

    // SCREEN 4 INTERACTIVE MINI FLOWERS BURST ON CLICK
    interactiveBouquet.addEventListener('click', (e) => {
        const rect = interactiveBouquet.getBoundingClientRect();
        const originX = rect.left + rect.width / 2;
        const originY = rect.top + rect.height / 2;

        const count = 18;
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.className = 'mini-bloom-particle';

            const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.4;
            const distance = 90 + Math.random() * 140;
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;
            const trot = (Math.random() - 0.5) * 360;
            const pSize = 28 + Math.random() * 24;

            particle.style.left = `${originX}px`;
            particle.style.top = `${originY}px`;
            particle.style.width = `${pSize}px`;
            particle.style.height = `${pSize}px`;
            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);
            particle.style.setProperty('--trot', `${trot}deg`);

            const pal = flowerPalettes[Math.floor(Math.random() * flowerPalettes.length)];
            const fType = Math.random() > 0.5 ? 'rose' : 'peony';
            particle.innerHTML = createBotanicalSVG(fType, pal);

            document.body.appendChild(particle);
            setTimeout(() => particle.remove(), 1100);
        }
    });

    // NAVIGATION EVENTS
    toScreen3Btn.addEventListener('click', () => showScreen(screen3));
    toScreen4Btn.addEventListener('click', () => showScreen(screen4));
    toScreen5Btn.addEventListener('click', () => showScreen(screen5));
    backToScreen2Btn.addEventListener('click', () => showScreen(screen2));
    backToScreen3Btn.addEventListener('click', () => showScreen(screen3));
    backToScreen4Btn.addEventListener('click', () => showScreen(screen4));

    function replaySurprise() {
        transitionTimers.forEach(clearTimeout);
        transitionTimers = [];
        clearInterval(typewriterTimer);
        canopy.style.display = 'none';
        canopy.innerHTML = '';
        canopy.classList.remove('fading-out');
        envelope.classList.remove('opened');
        showScreen(screen1);
        triggered = false;
    }

    replayFrom5Btn.addEventListener('click', replaySurprise);

    envelope.addEventListener('click', triggerFlowerExplosion);
    waxSealBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerFlowerExplosion();
    });

    envelope.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerFlowerExplosion();
        }
    });

    renderPolaroids3();
    renderPolaroids6();
});
