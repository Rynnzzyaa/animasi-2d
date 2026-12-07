/**
 * Stickman 2D Skeletal Engine — Pivot Brutal Combat Edition
 * Strict FK rig, safe hitstop, camera rig, heavy impact FX.
 * Backward compatible with legacy scenes through window.StickmanEngine.
 */
(() => {
    const canvas = document.getElementById('stage');
    const ctx = canvas.getContext('2d');
    const sceneSelect = document.getElementById('sceneSelect');
    const playBtn = document.getElementById('playBtn');
    const restartBtn = document.getElementById('restartBtn');
    const speedSelect = document.getElementById('speedSelect');
    const scrubber = document.getElementById('scrubber');
    const timecode = document.getElementById('timecode');
    const recordBtn = document.getElementById('recordBtn');

    const VIEW_W = canvas.width;
    const VIEW_H = canvas.height;

    const scenes = [];
    let currentScene = null;
    let isPlaying = true;
    let speed = 1;
    let elapsed = 0;
    let lastTs = 0;

    let recorder = null;
    let recordedChunks = [];

    // ==================== BONE LENGTHS (Chunky Pivot Proportions) ====================
    const BONE = {
        torso: 50, neck: 7, head: 16,
        upperArm: 29, foreArm: 27, hand: 5,
        thigh: 37, calf: 37, foot: 11,
    };

    // ==================== MATH & EASING ====================
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const deg2rad = d => d * Math.PI / 180;
    const safeNum = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

    const Easing = {
        linear: t => t,
        inOut: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
        smooth: t => t * t * (3 - 2 * t),
        out: t => 1 - Math.pow(1 - t, 3),
        in: t => t * t * t,
        outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
        inExpo: t => t === 0 ? 0 : Math.pow(2, 10 * (t - 1)),
        outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
        inBack: t => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
        punch: t => t < 0.14 ? -0.15 * Math.sin((t / 0.14) * Math.PI) : Easing.outExpo((t - 0.14) / 0.86),
        kick: t => t < 0.18 ? -0.2 * Math.sin((t / 0.18) * Math.PI) : Easing.outExpo((t - 0.18) / 0.82),
    };

    /** Shortest-arc angle interpolation in degrees (prevents 359 -> 0 flips). */
    function lerpAngleDeg(a, b, t) {
        const d = ((b - a + 540) % 360) - 180;
        return a + d * t;
    }

    // ==================== POSE FORMAT CONVERTER (Legacy -> FK) ====================
    // Legacy scenes use torso 180 = upright; FK uses torso 0 = upright.
    function convertLegacyPose(legacyPose) {
        if (!legacyPose) { return {}; }
        if (legacyPose.lUpperArm !== undefined || legacyPose.rUpperArm !== undefined) {
            return {
                torso: (legacyPose.torso ?? 170) === undefined ? 8 : 180 - (legacyPose.torso ?? 170),
                head: legacyPose.head ?? -6,
                lShoulder: legacyPose.lUpperArm ?? -12,
                lElbow: legacyPose.lForeArm ?? 118,
                rShoulder: legacyPose.rUpperArm ?? 32,
                rElbow: legacyPose.rForeArm ?? 122,
                lHip: legacyPose.lThigh ?? -24,
                lKnee: legacyPose.lCalf ?? -12,
                rHip: legacyPose.rThigh ?? 26,
                rKnee: legacyPose.rCalf ?? -10,
            };
        }
        return legacyPose;
    }

    // ==================== STRICT FORWARD KINEMATICS ====================
    /**
     * All angles are degrees. torso 0 = straight up, positive = lean toward facing.
     * Arms are relative to the torso; legs are relative to the hip.
     * facing: 1 (right) or -1 (left). Bone lengths never change.
     */
    function solveFK(angles, hipX, hipY, facing = 1, scale = 1) {
        const a = angles || {};
        const s = safeNum(scale, 1);
        const f = facing >= 0 ? 1 : -1;
        const hip = { x: safeNum(hipX), y: safeNum(hipY) };

        const torso = safeNum(a.torso, 8);
        const tRad = deg2rad(f * torso);
        const shoulder = {
            x: hip.x + Math.sin(tRad) * BONE.torso * s,
            y: hip.y - Math.cos(tRad) * BONE.torso * s
        };

        const hRad = deg2rad(f * (torso + safeNum(a.head, -4)));
        const neck = {
            x: shoulder.x + Math.sin(hRad) * BONE.neck * s,
            y: shoulder.y - Math.cos(hRad) * BONE.neck * s
        };
        const head = {
            x: neck.x + Math.sin(hRad) * BONE.head * s,
            y: neck.y - Math.cos(hRad) * BONE.head * s,
            radius: BONE.head * s,
            angle: hRad
        };

        const calcArm = (shAng, elAng) => {
            const base = torso + safeNum(shAng, 0);
            const a1 = deg2rad(f * base);
            const elbow = {
                x: shoulder.x + Math.sin(a1) * BONE.upperArm * s,
                y: shoulder.y + Math.cos(a1) * BONE.upperArm * s
            };
            const a2 = deg2rad(f * (base + safeNum(elAng, 0)));
            const wrist = {
                x: elbow.x + Math.sin(a2) * BONE.foreArm * s,
                y: elbow.y + Math.cos(a2) * BONE.foreArm * s
            };
            const fist = {
                x: wrist.x + Math.sin(a2) * BONE.hand * s,
                y: wrist.y + Math.cos(a2) * BONE.hand * s,
                radius: 6.5 * s
            };
            return { elbow, wrist, fist, angle: a2 };
        };

        const lArm = calcArm(a.lShoulder ?? -15, a.lElbow ?? 110);
        const rArm = calcArm(a.rShoulder ?? 28, a.rElbow ?? 115);

        const calcLeg = (hipAng, kneeAng) => {
            const a1 = deg2rad(f * safeNum(hipAng, 0));
            const knee = {
                x: hip.x + Math.sin(a1) * BONE.thigh * s,
                y: hip.y + Math.cos(a1) * BONE.thigh * s
            };
            const a2 = deg2rad(f * (safeNum(hipAng, 0) - safeNum(kneeAng, 0)));
            const ankle = {
                x: knee.x + Math.sin(a2) * BONE.calf * s,
                y: knee.y + Math.cos(a2) * BONE.calf * s
            };
            const footAng = a2 + f * deg2rad(72);
            const toe = {
                x: ankle.x + Math.sin(footAng) * BONE.foot * s,
                y: ankle.y + Math.cos(footAng) * BONE.foot * s
            };
            return { knee, ankle, toe, angle: a2, footAngle: footAng };
        };

        const lLeg = calcLeg(a.lHip ?? -24, a.lKnee ?? 28);
        const rLeg = calcLeg(a.rHip ?? 26, a.rKnee ?? 24);

        return {
            hip, shoulder, neck, head,
            lShoulder: shoulder, lElbow: lArm.elbow, lWrist: lArm.wrist, lFist: lArm.fist,
            rShoulder: shoulder, rElbow: rArm.elbow, rWrist: rArm.wrist, rFist: rArm.fist,
            lHip: hip, lKnee: lLeg.knee, lAnkle: lLeg.ankle, lToe: lLeg.toe,
            rHip: hip, rKnee: rLeg.knee, rAnkle: rLeg.ankle, rToe: rLeg.toe,
            lFootAngle: lLeg.footAngle, rFootAngle: rLeg.footAngle,
            contacts: {
                lFist: lArm.fist, rFist: rArm.fist,
                lFoot: lLeg.ankle, rFoot: rLeg.ankle,
                lKnee: lLeg.knee, rKnee: rLeg.knee,
                hip: hip, head: head, shoulder: shoulder
            }
        };
    }

    function lerpPose(a, b, t, ease = 'inOut') {
        const easeFn = Easing[ease] || Easing.inOut;
        const k = easeFn(clamp(t, 0, 1));
        const out = {};
        const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
        for (const key of keys) {
            out[key] = lerpAngleDeg(safeNum(a[key]), safeNum(b[key]), k);
        }
        return out;
    }

    function sampleKeyframes(keyframes, t) {
        if (!keyframes || !keyframes.length) return {};
        if (t <= keyframes[0].t) return keyframes[0].pose;
        for (let i = 0; i < keyframes.length - 1; i++) {
            const a = keyframes[i], b = keyframes[i + 1];
            if (t >= a.t && t <= b.t) {
                const localT = (t - a.t) / Math.max(0.0001, b.t - a.t);
                return lerpPose(a.pose, b.pose, localT, b.ease || 'inOut');
            }
        }
        return keyframes[keyframes.length - 1].pose;
    }

    // ==================== HITSTOP & CAMERA ====================
    let hitstopTimer = 0, hitstopCooldown = 0;
    const HITSTOP_COOLDOWN = 70, MAX_HITSTOP = 55;
    let cameraShakeTimer = 0, cameraShakeIntensity = 0, cameraShakeOffset = { x: 0, y: 0 };
    let cameraZoom = 1, cameraTargetZoom = 1;
    let cameraX = VIEW_W / 2, cameraY = VIEW_H / 2;
    let cameraTargetX = VIEW_W / 2, cameraTargetY = VIEW_H / 2;

    function triggerHitstop(ms) {
        const now = performance.now();
        if (now - hitstopCooldown < HITSTOP_COOLDOWN) return false;
        hitstopTimer = Math.min(Math.max(0, ms), MAX_HITSTOP);
        hitstopCooldown = now;
        return true;
    }
    function triggerCameraShake(intensity, ms = 140) {
        cameraShakeIntensity = Math.max(cameraShakeIntensity, intensity);
        cameraShakeTimer = Math.max(cameraShakeTimer, ms);
    }
    function updateHitstop(rawDt) {
        if (hitstopTimer > 0) {
            hitstopTimer -= rawDt * 1000;
            if (hitstopTimer <= 0) hitstopTimer = 0;
            return true;
        }
        return false;
    }
    function updateCamera(dt) {
        if (cameraShakeTimer > 0) {
            cameraShakeTimer -= dt * 1000;
            const decay = Math.max(0, cameraShakeTimer / 220);
            const I = cameraShakeIntensity * decay;
            cameraShakeOffset.x = (Math.random() - 0.5) * 2 * I;
            cameraShakeOffset.y = (Math.random() - 0.5) * 2 * I;
            if (cameraShakeTimer <= 0) {
                cameraShakeOffset = { x: 0, y: 0 };
                cameraShakeIntensity = 0;
            }
        }
        const follow = clamp(5.5 * dt, 0, 1);
        cameraZoom += (cameraTargetZoom - cameraZoom) * clamp(4.5 * dt, 0, 1);
        cameraX += (cameraTargetX - cameraX) * follow;
        cameraY += (cameraTargetY - cameraY) * follow;
    }

    // ==================== FAN SMEARS ====================
    const smears = [];
    const MAX_SMEARS = 90;
    function spawnSmear(pivot, p1, p2, color = 'rgba(80,80,80,0.35)', duration = 0.14) {
        if (!pivot || !p1 || !p2) return;
        if (![pivot.x, pivot.y, p1.x, p1.y, p2.x, p2.y].every(Number.isFinite)) return;
        smears.push({ pivot: { ...pivot }, p1: { ...p1 }, p2: { ...p2 }, color, age: 0, duration });
        if (smears.length > MAX_SMEARS) smears.shift();
    }
    function updateSmears(dt) {
        for (let i = smears.length - 1; i >= 0; i--) {
            smears[i].age += dt;
            if (smears[i].age >= smears[i].duration) smears.splice(i, 1);
        }
    }
    function drawSmears(c) {
        for (const s of smears) {
            const alpha = (1 - s.age / s.duration) * 0.42;
            c.save();
            c.globalAlpha = Math.max(0, alpha);
            c.fillStyle = s.color;
            c.beginPath();
            c.moveTo(s.pivot.x, s.pivot.y);
            c.lineTo(s.p1.x, s.p1.y);
            c.lineTo(s.p2.x, s.p2.y);
            c.closePath();
            c.fill();
            c.restore();
        }
    }

    // ==================== DUST & SMOKE ====================
    const dustClouds = [];
    const MAX_DUST = 260;
    function spawnDust(x, y, count = 10, spread = 45, scale = 1) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (18 + Math.random() * 95) * scale;
            dustClouds.push({
                x: x + (Math.random() - 0.5) * spread * 0.6,
                y: y + (Math.random() - 0.5) * spread * 0.35,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 28 * scale,
                r: (9 + Math.random() * 17) * scale,
                age: 0,
                duration: 0.38 + Math.random() * 0.42
            });
        }
        while (dustClouds.length > MAX_DUST) dustClouds.shift();
    }
    function updateDust(dt) {
        for (let i = dustClouds.length - 1; i >= 0; i--) {
            const d = dustClouds[i];
            d.age += dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.vx *= 0.94;
            d.vy = d.vy * 0.94 + 16 * dt;
            d.r += 12 * dt;
            if (d.age >= d.duration) dustClouds.splice(i, 1);
        }
    }
    function drawDust(c) {
        for (const d of dustClouds) {
            const p = d.age / d.duration;
            c.save();
            c.globalAlpha = Math.max(0, (1 - p) * 0.32);
            c.fillStyle = '#f2f2f2';
            c.beginPath();
            c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            c.fill();
            c.restore();
        }
    }

    // ==================== PARTICLES (DEBRIS / SPARKS) ====================
    const particles = [];
    const MAX_PARTICLES = 520;
    function spawnParticles(x, y, count, color, spread = Math.PI * 2, speed = [100, 280]) {
        for (let i = 0; i < count; i++) {
            const ang = spread === Math.PI * 2
                ? Math.random() * Math.PI * 2
                : (Math.random() - 0.5) * spread;
            const spd = speed[0] + Math.random() * (speed[1] - speed[0]);
            particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 40,
                life: 1,
                maxLife: 0.25 + Math.random() * 0.3,
                color,
                size: 1.8 + Math.random() * 2.4
            });
        }
        while (particles.length > MAX_PARTICLES) particles.shift();
    }
    function updateParticles(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= dt / p.maxLife;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 450 * dt;
            if (p.life <= 0) particles.splice(i, 1);
        }
    }
    function drawParticles(c) {
        for (const p of particles) {
            c.save();
            c.globalAlpha = Math.max(0, p.life);
            c.fillStyle = p.color;
            c.beginPath();
            c.arc(p.x, p.y, Math.max(0.4, p.size * p.life), 0, Math.PI * 2);
            c.fill();
            c.restore();
        }
    }

    // ==================== SHOCKWAVES ====================
    const shockwaves = [];
    function spawnShockwave(x, y, opts = {}) {
        shockwaves.push({
            x, y,
            radius: opts.radius ?? 22,
            maxRadius: opts.maxRadius ?? 180,
            lineWidth: opts.lineWidth ?? 5,
            color: opts.color ?? 'rgba(255,255,255,0.65)',
            age: 0,
            duration: opts.duration ?? 0.42,
            squash: opts.squash ?? 0.3
        });
        if (shockwaves.length > 40) shockwaves.shift();
    }
    function updateShockwaves(dt) {
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const w = shockwaves[i];
            w.age += dt;
            w.radius += (w.maxRadius - w.radius) * clamp(7 * dt, 0, 1);
            if (w.age >= w.duration) shockwaves.splice(i, 1);
        }
    }
    function drawShockwaves(c) {
        for (const w of shockwaves) {
            const p = w.age / w.duration;
            c.save();
            c.globalAlpha = Math.max(0, 1 - p);
            c.strokeStyle = w.color;
            c.lineWidth = w.lineWidth * (1 - p);
            c.beginPath();
            c.ellipse(w.x, w.y, w.radius, w.radius * w.squash, 0, 0, Math.PI * 2);
            c.stroke();
            c.restore();
        }
    }

    // ==================== CONCRETE CRACKS (PERMANENT) ====================
    const concreteCracks = [];
    const MAX_CRACKS = 24;
    function spawnCrack(x, y, segments = 5, scale = 1, vertical = false) {
        const branches = [];
        const baseAng = vertical ? -Math.PI / 2 : 0;
        const build = (sx, sy, count, ang, lenScale) => {
            let cx = sx, cy = sy, dir = ang;
            for (let i = 0; i < count; i++) {
                dir += (Math.random() - 0.5) * (vertical ? 0.55 : 0.42);
                const len = (6 + Math.random() * 14) * scale * lenScale;
                const nx = cx + Math.cos(dir) * len;
                const ny = cy + Math.sin(dir) * len;
                branches.push({ x: cx, y: cy, nx, ny });
                cx = nx;
                cy = ny;
            }
        };
        build(x, y, Math.max(2, segments), baseAng + (Math.random() - 0.5) * 0.35, 1);
        build(x, y, Math.max(2, segments - 1), baseAng + Math.PI + (Math.random() - 0.5) * 0.35, 0.8);
        if (vertical) {
            build(x, y, Math.max(2, segments - 2), baseAng + 0.85, 0.55);
            build(x, y, Math.max(2, segments - 2), baseAng - 0.85, 0.55);
        } else {
            build(x, y, Math.max(2, segments - 2), baseAng + 0.75, 0.55);
            build(x, y, Math.max(2, segments - 2), baseAng + 2.4, 0.55);
        }
        concreteCracks.push({ branches, vertical });
        while (concreteCracks.length > MAX_CRACKS) concreteCracks.shift();
    }
    function drawCracks(c) {
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (const cr of concreteCracks) {
            c.strokeStyle = cr.vertical ? '#7d7d7d' : '#8a8a8a';
            c.lineWidth = 2.2;
            c.globalAlpha = 0.7;
            for (const seg of cr.branches) {
                c.beginPath();
                c.moveTo(seg.x, seg.y);
                c.lineTo(seg.nx, seg.ny);
                c.stroke();
            }
            c.strokeStyle = '#5f5f5f';
            c.lineWidth = 1;
            c.globalAlpha = 0.4;
            for (const seg of cr.branches) {
                c.beginPath();
                c.moveTo(seg.x + 1, seg.y + 1);
                c.lineTo(seg.nx + 1, seg.ny + 1);
                c.stroke();
            }
        }
        c.restore();
    }

    // ==================== HEADBAND RIBBON (legacy-compatible) ====================
    class HeadbandRibbon {
        constructor(color = '#ef4444') {
            this.color = color;
        }
        draw(c, head, facing = 1, time = 0, scale = 1) {
            if (!head) return;
            const f = facing >= 0 ? 1 : -1;
            const r = head.radius;
            c.save();
            c.strokeStyle = this.color;
            c.lineCap = 'round';
            c.lineWidth = Math.max(2, 3.2 * scale);
            c.beginPath();
            c.arc(head.x, head.y, r * 0.82, Math.PI * 0.98, Math.PI * 2.02);
            c.stroke();

            const wave = Math.sin(time * 7 + head.x * 0.01) * 0.35;
            const tailX = head.x - f * r * 0.85;
            const tailY = head.y - r * 0.12;
            c.lineWidth = Math.max(1.6, 2.4 * scale);
            for (let i = 0; i < 2; i++) {
                const lift = (i === 0 ? -1 : 1) * (5 + i * 3) * scale;
                c.beginPath();
                c.moveTo(tailX, tailY + i * 3 * scale);
                c.quadraticCurveTo(
                    tailX - f * (16 + i * 5) * scale,
                    tailY + lift + wave * 8 * scale,
                    tailX - f * (28 + i * 7) * scale,
                    tailY + lift * 1.8 + Math.sin(time * 8 + i) * 4 * scale
                );
                c.stroke();
            }
            c.restore();
        }
    }

    // ==================== DRAW STICKMAN ====================
    function drawStickman(c, opts) {
        const {
            x, y, scale = 1, pose = {}, color = '#111111', backColor = null,
            facing = 1, groundY = 505, hipOffsetX = 0, hipOffsetY = 0, spineTilt = 0,
            glow = null, headbandColor = null, time = 0, vx = 0
        } = opts || {};

        const angles = { ...convertLegacyPose(pose) };
        angles.torso = safeNum(angles.torso, 8) + safeNum(spineTilt);
        const skel = solveFK(angles, x + hipOffsetX, y + hipOffsetY, facing, scale);
        const limbW = 9.8 * scale;
        const f = facing >= 0 ? 1 : -1;

        const drawSeg = (target, a, b, w = 1) => {
            target.lineWidth = limbW * w;
            target.beginPath();
            target.moveTo(a.x, a.y);
            target.lineTo(b.x, b.y);
            target.stroke();
        };

        // ---- 1. Cinematic cast shadow ----
        const height = Math.max(0, groundY - skel.hip.y);
        if (height < 560) {
            const lift = clamp(height / 320, 0, 1);
            const spreadScale = 1 + lift * 0.25;
            const project = p => ({
                x: p.x + (p.x - skel.hip.x) * 0.12,
                y: groundY + 2 + (groundY - p.y) * 0.016
            });
            const a = project(skel.lShoulder), b = project(skel.lElbow), d = project(skel.lWrist);
            const e = project(skel.lHip), g = project(skel.lKnee), h = project(skel.lAnkle);
            const i = project(skel.shoulder), j = project(skel.rElbow), k = project(skel.rWrist);
            const l = project(skel.rKnee), m = project(skel.rAnkle);
            const hd = project(skel.head);

            // Soft contact pool
            c.save();
            c.globalAlpha = clamp(0.19 - lift * 0.12, 0.05, 0.19);
            c.fillStyle = '#000';
            c.beginPath();
            c.ellipse(skel.hip.x, groundY + 3, 36 * scale * spreadScale, 7.5 * scale * (1 - lift * 0.35), 0, 0, Math.PI * 2);
            c.fill();
            c.restore();

            // Flattened pose silhouette
            c.save();
            c.globalAlpha = clamp(0.085 - lift * 0.055, 0.02, 0.085);
            c.strokeStyle = '#000';
            c.fillStyle = '#000';
            c.lineCap = 'round';
            c.lineJoin = 'round';
            c.lineWidth = 6 * scale;
            const segs = [
                [a, b, 0.9], [b, d, 0.8], [e, g, 0.95], [g, h, 0.85],
                [skel.hip, skel.shoulder, 1.05], [e, l, 0.95], [l, m, 0.85],
                [i, j, 0.9], [j, k, 0.8]
            ];
            for (const [p1, p2, w] of segs) {
                c.lineWidth = 6 * scale * w;
                c.beginPath();
                c.moveTo(p1.x, p1.y);
                c.lineTo(p2.x, p2.y);
                c.stroke();
            }
            c.beginPath();
            c.arc(hd.x, hd.y, skel.head.radius * 0.85, 0, Math.PI * 2);
            c.fill();
            c.restore();
        }

        // ---- 2. Body ----
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        if (glow) {
            c.shadowColor = glow;
            c.shadowBlur = 14 * scale;
        }

        // Back limbs
        c.strokeStyle = backColor || color;
        drawSeg(c, skel.lShoulder, skel.lElbow, 0.92);
        drawSeg(c, skel.lElbow, skel.lWrist, 0.86);
        drawSeg(c, skel.lHip, skel.lKnee, 0.95);
        drawSeg(c, skel.lKnee, skel.lAnkle, 0.88);

        // Torso
        c.strokeStyle = color;
        c.fillStyle = color;
        drawSeg(c, skel.hip, skel.shoulder, 1.1);
        drawSeg(c, skel.shoulder, skel.neck, 0.66);

        // Front leg + foot
        drawSeg(c, skel.rHip, skel.rKnee, 1);
        drawSeg(c, skel.rKnee, skel.rAnkle, 0.92);
        drawSeg(c, skel.lHip, skel.lKnee, 0.95);

        // Feet (rotated ellipses follow ankle direction)
        const foot = (ankle, ang, front) => {
            c.save();
            c.translate(ankle.x, ankle.y);
            c.rotate(ang - Math.PI / 2);
            c.beginPath();
            c.ellipse(f * 2.5 * scale, 0, 7.2 * scale, 4.4 * scale, 0, 0, Math.PI * 2);
            c.fillStyle = front ? color : (backColor || color);
            c.fill();
            c.restore();
        };
        foot(skel.lAnkle, skel.lFootAngle, false);
        foot(skel.rAnkle, skel.rFootAngle, true);

        // Head
        c.fillStyle = color;
        c.beginPath();
        c.arc(skel.head.x, skel.head.y, skel.head.radius, 0, Math.PI * 2);
        c.fill();

        // Front arm
        drawSeg(c, skel.rShoulder, skel.rElbow, 0.96);
        drawSeg(c, skel.rElbow, skel.rWrist, 0.9);

        // Fists
        c.beginPath();
        c.arc(skel.lFist.x, skel.lFist.y, skel.lFist.radius, 0, Math.PI * 2);
        c.fillStyle = backColor || color;
        c.fill();
        c.beginPath();
        c.arc(skel.rFist.x, skel.rFist.y, skel.rFist.radius, 0, Math.PI * 2);
        c.fillStyle = color;
        c.fill();

        // Headband
        if (headbandColor) {
            new HeadbandRibbon(headbandColor).draw(c, skel.head, facing, time, scale);
        }

        c.restore();
        return skel;
    }

    // ==================== SCENE REGISTRATION ====================
    function registerScene(scene) {
        scenes.push(scene);
        const opt = document.createElement('option');
        opt.value = scenes.length - 1;
        opt.textContent = scene.name;
        sceneSelect.appendChild(opt);
        if (!currentScene) selectScene(0);
    }
    function selectScene(i) {
        currentScene = scenes[i];
        elapsed = 0;
        isPlaying = true;
        if (playBtn) playBtn.textContent = '⏸ Pause';
        scrubber.max = currentScene.duration;
        scrubber.value = 0;
        resetSystems();
    }
    function resetSystems() {
        hitstopTimer = hitstopCooldown = 0;
        cameraShakeTimer = cameraShakeIntensity = 0;
        cameraShakeOffset = { x: 0, y: 0 };
        cameraZoom = cameraTargetZoom = 1;
        cameraX = cameraTargetX = VIEW_W / 2;
        cameraY = cameraTargetY = VIEW_H / 2;
        smears.length = 0;
        dustClouds.length = 0;
        particles.length = 0;
        shockwaves.length = 0;
        concreteCracks.length = 0;
        lastJoints1 = lastJoints2 = null;
    }

    sceneSelect.addEventListener('change', e => selectScene(Number(e.target.value)));
    playBtn.addEventListener('click', () => {
        if (!isPlaying && currentScene && elapsed >= currentScene.duration) {
            elapsed = 0;
            resetSystems();
        }
        isPlaying = !isPlaying;
        playBtn.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    });
    restartBtn.addEventListener('click', () => {
        elapsed = 0;
        isPlaying = true;
        playBtn.textContent = '⏸ Pause';
        resetSystems();
    });
    speedSelect.addEventListener('change', e => { speed = Number(e.target.value); });
    scrubber.addEventListener('input', e => {
        elapsed = Number(e.target.value);
        isPlaying = false;
        playBtn.textContent = '▶ Play';
        hitstopTimer = 0;
    });

    function stopRecording() {
        if (recorder && recorder.state === 'recording') recorder.stop();
    }

    recordBtn.addEventListener('click', () => {
        if (recorder?.state === 'recording') return recorder.stop();
        const stream = canvas.captureStream(60);
        recordedChunks = [];
        recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
        recorder.ondataavailable = e => { if (e.data.size) recordedChunks.push(e.data); };
        recorder.onstop = () => {
            const url = URL.createObjectURL(new Blob(recordedChunks, { type: 'video/webm' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = `stickman-${Date.now()}.webm`;
            a.click();
            URL.revokeObjectURL(url);
            recordBtn.textContent = '⏺ Rekam Video';
            recordBtn.classList.remove('recording');
        };
        elapsed = 0;
        isPlaying = true;
        playBtn.textContent = '⏸ Pause';
        resetSystems();
        recorder.start();
        recordBtn.textContent = '⏹ Stop & Save';
        recordBtn.classList.add('recording');
    });

    // ==================== AUTO SMEARS (trajectory based) ====================
    function autoSmear(prev, curr, color, pivotMap) {
        if (!prev || !curr) return;
        for (const joint of ['lFist', 'rFist', 'lFoot', 'rFoot']) {
            const a = prev.contacts?.[joint];
            const b = curr.contacts?.[joint];
            if (!a || !b) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            if (dx * dx + dy * dy > 46) {
                const pivot = curr[pivotMap[joint]];
                if (pivot) spawnSmear(pivot, a, b, color, 0.11);
            }
        }
    }

    // ==================== MAIN LOOP ====================
    let lastJoints1 = null, lastJoints2 = null;
    function loop(ts) {
        if (!lastTs) lastTs = ts;
        const rawDt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
        lastTs = ts;

        const frozen = updateHitstop(rawDt);
        const dt = frozen ? 0 : rawDt * speed;

        if (currentScene) {
            if (isPlaying && !frozen) {
                elapsed += dt;
                if (elapsed >= currentScene.duration) {
                    elapsed = currentScene.duration;
                    isPlaying = false;
                    if (playBtn) playBtn.textContent = '▶ Play';
                    if (recorder?.state === 'recording') stopRecording();
                }
            }

            updateCamera(rawDt);
            updateSmears(dt);
            updateDust(dt);
            updateParticles(dt);
            updateShockwaves(dt);
            ctx.clearRect(0, 0, VIEW_W, VIEW_H);

            ctx.save();
            ctx.translate(cameraShakeOffset.x, cameraShakeOffset.y);
            ctx.translate(VIEW_W / 2, VIEW_H / 2);
            ctx.scale(cameraZoom, cameraZoom);
            ctx.translate(-cameraX, -cameraY);

            const res = currentScene.render(ctx, elapsed, dt, VIEW_W, VIEW_H);

            if (res) {
                const {
                    joints1, joints2, smear1, smear2, dust: newDust,
                    particles: newParts, cracks: newCracks, shockwaves: newShock,
                    cameraZoom: zoom, camera, autoSmears
                } = res;

                if (smear1 && lastJoints1 && joints1) {
                    for (const s of smear1) {
                        const prev = lastJoints1.contacts?.[s.joint];
                        const curr = joints1.contacts?.[s.joint];
                        const piv = joints1[s.pivot];
                        if (prev && curr && piv) spawnSmear(piv, prev, curr, s.color);
                    }
                }
                if (smear2 && lastJoints2 && joints2) {
                    for (const s of smear2) {
                        const prev = lastJoints2.contacts?.[s.joint];
                        const curr = joints2.contacts?.[s.joint];
                        const piv = joints2[s.pivot];
                        if (prev && curr && piv) spawnSmear(piv, prev, curr, s.color);
                    }
                }
                if (autoSmears) {
                    autoSmear(lastJoints1, joints1, 'rgba(90,90,90,0.30)', {
                        lFist: 'lShoulder', rFist: 'rShoulder', lFoot: 'lHip', rFoot: 'rHip'
                    });
                    autoSmear(lastJoints2, joints2, 'rgba(25,25,25,0.34)', {
                        lFist: 'lShoulder', rFist: 'rShoulder', lFoot: 'lHip', rFoot: 'rHip'
                    });
                }
                if (newDust) for (const d of newDust) spawnDust(d.x, d.y, d.count, d.spread, d.scale);
                if (newParts) for (const p of newParts) spawnParticles(p.x, p.y, p.count, p.color, p.spread, p.speed);
                if (newCracks) for (const cr of newCracks) spawnCrack(cr.x, cr.y, cr.segments, cr.scale, !!cr.vertical);
                if (newShock) for (const sw of newShock) spawnShockwave(sw.x, sw.y, sw);

                if (camera) {
                    if (Number.isFinite(camera.x)) cameraTargetX = camera.x;
                    if (Number.isFinite(camera.y)) cameraTargetY = camera.y;
                    if (Number.isFinite(camera.zoom)) cameraTargetZoom = clamp(camera.zoom, 0.9, 1.8);
                } else if (Number.isFinite(zoom)) {
                    cameraTargetZoom = clamp(zoom, 0.9, 1.8);
                    cameraTargetX = VIEW_W / 2;
                    cameraTargetY = VIEW_H / 2;
                }

                lastJoints1 = joints1;
                lastJoints2 = joints2;
            }

            drawCracks(ctx);
            drawShockwaves(ctx);
            drawSmears(ctx);
            drawDust(ctx);
            drawParticles(ctx);

            ctx.restore();
            scrubber.value = elapsed;
            timecode.textContent = `${elapsed.toFixed(2)}s / ${currentScene.duration.toFixed(2)}s`;
        }
        requestAnimationFrame(loop);
    }

    // ==================== PUBLIC API ====================
    window.StickmanEngine = {
        registerScene, drawStickman, lerpPose, lerp, clamp, Easing, deg2rad,
        triggerHitstop, triggerCameraShake, spawnDust, spawnParticles, solveFK, BONE,
        sampleKeyframes, convertLegacyPose, getHitstopTimer: () => hitstopTimer,
        spawnSmear, spawnCrack, spawnShockwave, HeadbandRibbon,
        lerpAngleDeg, safeNum
    };

    requestAnimationFrame(loop);
})();
