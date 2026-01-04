import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

let triggerCubeWave = null;
let audioCtx = null;

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => document.body.classList.add('loaded'), 1000);
    
    initCursor();
    initScrollAnimations();
    initAudio();
    initBackgroundLines();
    if (window.innerWidth > 768) initAdvanced3D();
    
    initVideoGallery();
});

function initVideoGallery() {
    const cards = document.querySelectorAll('.video-card');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const video = entry.target.querySelector('video');
                try {
                    if(video.readyState >= 1) {
                        video.currentTime = 0.1;
                    } else {
                        video.addEventListener('loadedmetadata', () => { video.currentTime = 0.1; }, {once:true});
                    }
                } catch(e) {}
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    cards.forEach(card => observer.observe(card));

    const modal = document.getElementById('video-modal');
    const mainPlayer = document.getElementById('main-player');
    const closeBtn = document.querySelector('.close-modal');
    const bgMusic = document.getElementById('ambient-music');

    cards.forEach(card => {
        const previewVideo = card.querySelector('video');

        card.addEventListener('click', (e) => {
            e.stopPropagation();
            const videoSrc = card.getAttribute('data-video-full');
            if(!videoSrc) return;

            mainPlayer.src = videoSrc;
            modal.classList.add('active');
            
            if(bgMusic && !bgMusic.paused) {
                bgMusic.dataset.wasPlaying = 'true';
                bgMusic.pause();
            }

            mainPlayer.play().catch(() => {});
        });

        card.addEventListener('mouseenter', () => {
            try { 
                playHoverSound(); 
                if(triggerCubeWave) triggerCubeWave();
            } catch(e) {}

            const playPromise = previewVideo.play();
            if (playPromise !== undefined) {
                playPromise.catch(() => {});
            }
        });
        
        card.addEventListener('mouseleave', () => {
            try {
                previewVideo.pause();
                previewVideo.currentTime = 0.1;
            } catch(e) {}
        });
    });

    const closeModal = () => {
        modal.classList.remove('active');
        mainPlayer.pause();
        setTimeout(() => { 
            mainPlayer.src = ""; 
            mainPlayer.load(); 
        }, 100);

        if(bgMusic && bgMusic.dataset.wasPlaying === 'true') {
            bgMusic.play().catch(()=>{});
            bgMusic.dataset.wasPlaying = 'false';
        }
    };

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if(e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => { if(e.key === 'Escape' && modal.classList.contains('active')) closeModal(); });
}

function initCursor() {
    const cursor = document.getElementById('cursor');
    const follower = document.getElementById('cursor-follower');
    if(window.innerWidth <= 768) return;

    document.addEventListener('mousemove', (e) => {
        const x = e.clientX; const y = e.clientY;
        const transformStr = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        cursor.style.transform = transformStr;
        follower.style.transform = transformStr;
        document.body.style.setProperty('--cursor-x', `${x}px`);
        document.body.style.setProperty('--cursor-y', `${y}px`);
    });

    document.addEventListener('mousedown', () => document.body.classList.add('mousedown'));
    document.addEventListener('mouseup', () => document.body.classList.remove('mousedown'));

    document.querySelectorAll('.interactive, a, button, .client-card, .review-card').forEach(el => {
        el.addEventListener('mouseenter', () => {
            document.body.classList.add('hovered');
            playHoverSound();
            if(triggerCubeWave) triggerCubeWave();
        });
        el.addEventListener('mouseleave', () => document.body.classList.remove('hovered'));
        el.addEventListener('mousedown', () => { 
            playClickSound(); 
            if(triggerCubeWave) triggerCubeWave(); 
        });
    });
}

function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal-anim').forEach(el => observer.observe(el));
}

function initAudio() {
    const btn = document.getElementById('sound-toggle');
    const music = document.getElementById('ambient-music');
    const savedState = localStorage.getItem('soundState');
    let isPlaying = savedState === 'on';

    const updateState = () => {
        if (isPlaying) {
            initAudioCtx();
            music.volume = 0.2; music.play().catch(() => isPlaying = false);
            btn.textContent = 'ON'; btn.style.color = '#bd7aff'; btn.style.borderColor = '#bd7aff';
        } else {
            music.pause(); btn.textContent = 'OFF'; btn.style.color = '#fff'; btn.style.borderColor = 'rgba(255,255,255,0.15)';
        }
        localStorage.setItem('soundState', isPlaying ? 'on' : 'off');
    };
    btn.addEventListener('click', () => { isPlaying = !isPlaying; updateState(); });
    if(isPlaying) document.addEventListener('click', updateState, { once: true });
}

function initAudioCtx() { 
    if(!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)(); 
        } catch(e) {}
    }
}

function playHoverSound() {
    if(!audioCtx || audioCtx.state === 'suspended') return;
    const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.type = 'sine';
    const now = audioCtx.currentTime;
    o.frequency.setValueAtTime(450, now);
    o.frequency.exponentialRampToValueAtTime(250, now + 0.08);
    g.gain.setValueAtTime(0.025, now);
    g.gain.linearRampToValueAtTime(0, now + 0.08);
    o.start(now); o.stop(now + 0.08);
}

function playClickSound() {
    if(!audioCtx || audioCtx.state === 'suspended') return;
    const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination);
    o.type = 'triangle';
    const now = audioCtx.currentTime;
    o.frequency.setValueAtTime(150, now);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    o.start(now); o.stop(now + 0.1);
}

function initBackgroundLines() {
    const c = document.getElementById('lines-canvas');
    const ctx = c.getContext('2d');
    let w, h, offset = 0;
    const resize = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; };
    window.addEventListener('resize', resize);
    resize();
    function draw() {
        ctx.clearRect(0,0,w,h);
        ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        offset += 0.004;
        for (let y = -50; y < h + 50; y += 45) {
            ctx.beginPath();
            for (let x = 0; x < w; x += 25) {
                const wave = Math.sin(x * 0.002 + offset) * 25 + Math.sin(x * 0.01 + y * 0.005 + offset * 2) * 8;
                ctx.lineTo(x, y + wave);
            }
            ctx.stroke();
        }
        requestAnimationFrame(draw);
    }
    draw();
}

function createCircleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return new THREE.CanvasTexture(canvas);
}

function initAdvanced3D() {
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth/window.innerHeight, 0.1, 1000);
    camera.position.z = 420;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.3, 0.6, 0.2);
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);

    const pos = [], cols = [];
    const size = 95, segments = 50;
    const base = new THREE.Color(0xbd7aff), white = new THREE.Color(0xffffff);

    function addLine(x1,y1,z1,x2,y2,z2) {
        for(let i=0; i<=segments; i++) {
            const t = i/segments;
            pos.push(x1+(x2-x1)*t, y1+(y2-y1)*t, z1+(z2-z1)*t);
            cols.push(base.r, base.g, base.b);
        }
    }
    const s = size;
    const edges = [
        [-s,-s,-s, s,-s,-s], [-s,s,-s, s,s,-s], [-s,-s,s, s,-s,s], [-s,s,s, s,s,s],
        [-s,-s,-s, -s,s,-s], [s,-s,-s, s,s,-s], [-s,-s,s, -s,s,s], [s,-s,s, s,s,s],
        [-s,-s,-s, -s,-s,s], [s,-s,-s, s,-s,s], [-s,s,-s, -s,s,s], [s,s,-s, s,s,s]
    ];
    edges.forEach(e => addLine(e[0], e[1], e[2], e[3], e[4], e[5]));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({ size: 3.5, vertexColors: true, transparent: true, opacity: 0.85, sizeAttenuation: true });
    const mesh = new THREE.Points(geo, mat);
    const cubeGroup = new THREE.Group(); cubeGroup.add(mesh);
    
    const starCount = 1200;
    const starGeo = new THREE.BufferGeometry();
    const starPos = []; const starColors = [];
    for(let i=0; i<starCount; i++) {
        starPos.push((Math.random()-0.5)*900, (Math.random()-0.5)*900, (Math.random()-0.5)*600);
        starColors.push(1, 1, 1); 
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({ map: createCircleTexture(), color: 0xffffff, vertexColors: true, size: 3, transparent: true, alphaTest: 0.5, sizeAttenuation: true });
    const stars = new THREE.Points(starGeo, starMat);
    cubeGroup.add(stars);

    scene.add(cubeGroup);
    mesh.rotation.x = 0.5; mesh.rotation.y = 0.7;

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth/window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    });

    let waveActive = false, waveHead = -100;
    triggerCubeWave = () => { if(!waveActive) { waveActive = true; waveHead = -50; }};

    function animate() {
        requestAnimationFrame(animate);
        cubeGroup.rotation.y += 0.0015;
        stars.rotation.y -= 0.0005; 
        const time = Date.now() * 0.003;
        const sColors = starGeo.attributes.color;
        for(let i=0; i<starCount; i++) {
            const brightness = 0.4 + 0.6 * Math.sin(time + i * 0.1); 
            sColors.setXYZ(i, brightness, brightness, brightness); 
        }
        sColors.needsUpdate = true;
        if(waveActive) {
            waveHead += 6;
            const colors = geo.attributes.color;
            const count = pos.length/3;
            for(let i=0; i<count; i++) {
                const dist = Math.abs(i - waveHead);
                if(dist < 45) {
                    const int = 1 - dist/45;
                    colors.setXYZ(i, base.r+(white.r-base.r)*int, base.g+(white.g-base.g)*int, base.b+(white.b-base.b)*int);
                } else { colors.setXYZ(i, base.r, base.g, base.b); }
            }
            colors.needsUpdate = true;
            if(waveHead > count + 60) waveActive = false;
        }
        composer.render();
    }
    animate();
}