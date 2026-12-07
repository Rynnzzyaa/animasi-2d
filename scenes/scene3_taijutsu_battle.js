(() => {
    const E = window.StickmanEngine;

    const POSES = {
        slouch: { torso: 14, head: 14, lShoulder: 8, lElbow: 18, rShoulder: 14, rElbow: 16, lHip: -6, lKnee: 10, rHip: 8, rKnee: 10 },
        wideStance: { torso: 22, head: -14, lShoulder: -15, lElbow: 105, rShoulder: 38, rElbow: 110, lHip: -44, lKnee: 56, rHip: 44, rKnee: 52 },
        guard: { torso: 14, head: -8, lShoulder: -10, lElbow: 120, rShoulder: 34, rElbow: 125, lHip: -26, lKnee: 34, rHip: 28, rKnee: 30 },
        jab: { torso: 26, head: -16, lShoulder: -32, lElbow: 115, rShoulder: 88, rElbow: 5, lHip: -34, lKnee: 24, rHip: 38, rKnee: 28 },
        cross: { torso: 34, head: -20, lShoulder: 90, lElbow: 4, rShoulder: -28, rElbow: 120, lHip: -30, lKnee: 20, rHip: 42, rKnee: 34 },
        duck: { torso: 48, head: -25, lShoulder: -20, lElbow: 125, rShoulder: 30, rElbow: 130, lHip: -45, lKnee: 75, rHip: 45, rKnee: 70 },
        uppercut: { torso: 12, head: -6, lShoulder: -35, lElbow: 110, rShoulder: 122, rElbow: 70, lHip: -25, lKnee: 20, rHip: 34, rKnee: 18 },
        recoil: { torso: -42, head: -30, lShoulder: -48, lElbow: 55, rShoulder: -35, rElbow: 45, lHip: -12, lKnee: 25, rHip: 22, rKnee: 45 },
        knockedDown: { torso: -84, head: -10, lShoulder: -60, lElbow: 40, rShoulder: -40, rElbow: 50, lHip: 65, lKnee: 85, rHip: 50, rKnee: 75 },
        upKick: { torso: -78, head: 15, lShoulder: -85, lElbow: 20, rShoulder: -75, rElbow: 25, lHip: 20, lKnee: 75, rHip: 125, rKnee: 6 },
        slamLift: { torso: -15, head: -10, lShoulder: 135, lElbow: 25, rShoulder: 145, rElbow: 20, lHip: -30, lKnee: 35, rHip: 32, rKnee: 30 },
        slamDown: { torso: 56, head: -25, lShoulder: 55, lElbow: 35, rShoulder: 65, rElbow: 30, lHip: -42, lKnee: 55, rHip: 44, rKnee: 50 },
        slammedFlat: { torso: 90, head: 5, lShoulder: 85, lElbow: 25, rShoulder: 75, rElbow: 35, lHip: -88, lKnee: 15, rHip: -80, rKnee: 35 },
        sideKick: { torso: -46, head: 28, lShoulder: -35, lElbow: 95, rShoulder: 15, rElbow: 115, lHip: -10, lKnee: 18, rHip: 96, rKnee: 4 },
        clinchHold: { torso: 28, head: -16, lShoulder: 78, lElbow: 65, rShoulder: 84, rElbow: 60, lHip: -32, lKnee: 30, rHip: 28, rKnee: 25 },
        clinchKnee: { torso: 16, head: -8, lShoulder: 72, lElbow: 75, rShoulder: 78, rElbow: 70, lHip: -22, lKnee: 22, rHip: 98, rKnee: 115 },
        grabbedGut: { torso: 58, head: 28, lShoulder: 15, lElbow: 95, rShoulder: 20, rElbow: 90, lHip: -18, lKnee: 32, rHip: 22, rKnee: 36 },
        kneelCollapse: { torso: 45, head: 38, lShoulder: 10, lElbow: 110, rShoulder: 15, rElbow: 115, lHip: 35, lKnee: 125, rHip: -45, rKnee: 110 }
    };

    const triggered = new Set();
    const floorCracks = [];
    let camX = 0, camY = 0, camZoom = 1;

    function hit(id, x, y, shake = 9, hitstop = 45, dustScale = 1.0) {
        if (triggered.has(id)) return { dust: [], parts: [] };
        triggered.add(id);
        E.triggerHitstop(hitstop);
        E.triggerCameraShake(shake, 160);
        return {
            dust: [{ x, y, count: 10, spread: 40, scale: dustScale }],
            parts: [{ x, y, count: 12, color: '#ffffff', spread: Math.PI * 2, speed: [120, 290] }]
        };
    }

    function addCrack(x, y) {
        floorCracks.push({
            x, y,
            lines: [
                [-45, 2, -15, -4, 25, 3, 55, -2],
                [-20, -2, -38, 12],
                [10, 1, 32, 14],
                [-5, 0, 8, -9]
            ]
        });
    }

    E.registerScene({
        name: '3. Heavy Taijutsu (Pivot Style)',
        duration: 19.5,
        render(ctx, t, dt, W, H) {
            if (t < 0.05) {
                triggered.clear();
                floorCracks.length = 0;
                camX = W * 0.5; camY = H * 0.53; camZoom = 1.05;
            }

            const groundY = 505;
            const scale = 1.08;
            let newDust = [], newParts = [], smear1 = [], smear2 = [];

            // 1. Clean Light-Gray Pivot Studio Backdrop
            const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 80, W * 0.5, H * 0.5, W * 0.75);
            bg.addColorStop(0, '#cfcfcf');
            bg.addColorStop(1, '#b5b5b5');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Default Fighters (P1 = Gray Fighter, P2 = Black Fighter)
            let p1 = { x: W * 0.38, y: groundY, facing: 1, pose: POSES.wideStance };
            let p2 = { x: W * 0.62, y: groundY, facing: -1, pose: POSES.slouch };
            let targetZoom = 1.12;

            // ==================== TIMELINE (MATCHING REFERENCE VIDEO) ====================
            if (t < 2.2) {
                // 0.0 - 2.2s: Standoff -> Gray snaps into wide aggressive stance, Black readies guard
                p1.pose = t < 0.6 ? POSES.slouch : E.lerpPose(POSES.slouch, POSES.wideStance, Math.min(1, (t - 0.6) / 0.4), 'outBack');
                p2.pose = t < 1.5 ? POSES.slouch : E.lerpPose(POSES.slouch, POSES.guard, Math.min(1, (t - 1.5) / 0.45), 'outBack');
                p2.x = t < 1.5 ? W * 0.62 : E.lerp(W * 0.62, W * 0.56, Math.min(1, (t - 1.5) / 0.5));
            }
            else if (t < 5.2) {
                // 2.2 - 5.2s: Close-quarters Jab/Cross exchange -> Gray ducks & Uppercuts Black to the floor!
                targetZoom = 1.25;
                if (t < 3.0) {
                    // Black steps in with Jab-Cross, Gray blocks/slips
                    const k = E.Easing.punch((t - 2.2) / 0.8);
                    p1.x = W * 0.39; p2.x = E.lerp(W * 0.56, W * 0.475, k);
                    p2.pose = E.lerpPose(POSES.guard, POSES.jab, k, 'linear');
                    p1.pose = E.lerpPose(POSES.wideStance, POSES.guard, k);
                    if (k > 0.75) { const r = hit('h1', p1.x + 15, groundY - 62, 7, 35, 0.8); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else if (t < 3.8) {
                    // Gray ducks under Black's Cross & lands Counter Gut Punch
                    const k = E.Easing.punch((t - 3.0) / 0.8);
                    p1.x = E.lerp(W * 0.39, W * 0.435, k); p2.x = W * 0.475;
                    p1.pose = E.lerpPose(POSES.duck, POSES.cross, k, 'linear');
                    p2.pose = E.lerpPose(POSES.cross, POSES.recoil, Math.max(0, (k - 0.5) * 2));
                    if (k > 0.72) { const r = hit('h2', p2.x - 10, groundY - 45, 9, 40, 0.9); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else if (t < 4.5) {
                    // Gray launches Black airborne with Uppercut!
                    const k = E.Easing.punch((t - 3.8) / 0.7);
                    p1.x = W * 0.44;
                    p2.x = E.lerp(W * 0.475, W * 0.53, k);
                    p2.y = groundY - Math.sin(Math.max(0, (k - 0.3) / 0.7) * Math.PI) * 95;
                    p1.pose = E.lerpPose(POSES.cross, POSES.uppercut, k, 'linear');
                    p2.pose = { ...POSES.recoil, torso: -42 - k * 110 };
                    smear1.push({ joint: 'rFist', pivot: 'rShoulder', color: 'rgba(60,60,60,0.4)' });
                    if (k > 0.55) { const r = hit('h3', p2.x - 10, groundY - 75, 11, 45, 1.0); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else {
                    // Black crashes onto back
                    const k = E.Easing.out((t - 4.5) / 0.7);
                    p1.x = W * 0.44; p1.pose = E.lerpPose(POSES.uppercut, POSES.guard, k);
                    p2.x = E.lerp(W * 0.53, W * 0.55, k);
                    p2.y = groundY + 42;
                    p2.pose = POSES.knockedDown;
                    if (k < 0.3) { const r = hit('h4_fall', p2.x, groundY, 7, 25, 1.1); newDust.push(...r.dust); }
                }
            }
            else if (t < 8.8) {
                // 5.2 - 8.8s: Black Up-Kick from ground -> Both kip up -> Rapid brawl -> Gray Slams Black into floor!
                targetZoom = 1.22;
                if (t < 6.0) {
                    // Black fires Up-Kick from floor as Gray approaches
                    const k = (t - 5.2) / 0.8;
                    p1.x = E.lerp(W * 0.44, W * 0.48, Math.sin(k * Math.PI * 0.6));
                    p1.y = groundY - Math.sin(k * Math.PI) * 35;
                    p1.pose = k > 0.45 ? POSES.recoil : POSES.guard;
                    p2.x = W * 0.55; p2.y = groundY + 38;
                    p2.pose = k < 0.35 ? POSES.knockedDown : POSES.upKick;
                    smear2.push({ joint: 'rFoot', pivot: 'rHip', color: 'rgba(20,20,20,0.35)' });
                    if (k > 0.48) { const r = hit('h5_upkick', p1.x + 12, groundY - 52, 10, 45, 1.1); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else if (t < 7.2) {
                    // Both kip-up and trade heavy punches
                    const k = (t - 6.0) / 1.2;
                    p1.x = E.lerp(W * 0.43, W * 0.465, k); p1.y = groundY;
                    p2.x = E.lerp(W * 0.56, W * 0.525, k); p2.y = groundY;
                    p1.pose = k < 0.5 ? POSES.jab : POSES.cross;
                    p2.pose = k < 0.5 ? POSES.guard : POSES.jab;
                    if (k > 0.55) { const r = hit('h6_trade', W * 0.495, groundY - 62, 9, 40, 0.9); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else if (t < 8.0) {
                    // Gray hoists Black upside down & SLAMS him onto the concrete!
                    const k = (t - 7.2) / 0.8;
                    p1.x = W * 0.47;
                    if (k < 0.45) {
                        p1.pose = POSES.slamLift;
                        p2.x = p1.x + 15; p2.y = groundY - 85;
                        p2.pose = { torso: -165, head: 10, lShoulder: 20, lElbow: 40, rShoulder: -20, rElbow: 40, lHip: -25, lKnee: 30, rHip: 30, rKnee: 25 };
                    } else {
                        const slamK = E.Easing.inExpo((k - 0.45) / 0.55);
                        p1.pose = E.lerpPose(POSES.slamLift, POSES.slamDown, slamK, 'linear');
                        p2.x = E.lerp(p1.x + 15, W * 0.41, slamK);
                        p2.y = E.lerp(groundY - 85, groundY + 55, slamK);
                        p2.pose = E.lerpPose({ torso: -165, lHip: -25, rHip: 30 }, POSES.slammedFlat, slamK, 'linear');
                        smear1.push({ joint: 'rFist', pivot: 'rShoulder', color: 'rgba(60,60,60,0.45)' });
                        if (slamK > 0.92) {
                            const r = hit('h7_slam', W * 0.41, groundY, 18, 55, 1.6);
                            newDust.push(...r.dust); newParts.push(...r.parts);
                            if (!triggered.has('crack1')) { triggered.add('crack1'); addCrack(W * 0.43, groundY + 3); }
                        }
                    }
                } else {
                    // Recover stance after slam
                    const k = E.Easing.out((t - 8.0) / 0.8);
                    p1.x = E.lerp(W * 0.47, W * 0.53, k); p1.pose = E.lerpPose(POSES.slamDown, POSES.guard, k);
                    p2.x = E.lerp(W * 0.41, W * 0.37, k); p2.y = E.lerp(groundY + 55, groundY, k);
                    p2.facing = 1; p1.facing = -1;
                    p2.pose = E.lerpPose(POSES.slammedFlat, POSES.wideStance, k);
                }
            }
            else if (t < 13.8) {
                // 8.8 - 13.8s: Black Side Kick -> Gray leaps & gets blasted out of mid-air -> Black sweeps!
                p2.facing = 1; p1.facing = -1;
                targetZoom = 1.18;
                if (t < 10.2) {
                    // Black delivers heavy Side Kick to Gray
                    const k = E.Easing.kick((t - 8.8) / 1.4);
                    p2.x = E.lerp(W * 0.37, W * 0.44, k);
                    p1.x = E.lerp(W * 0.53, W * 0.59, Math.max(0, (k - 0.5) * 2));
                    p2.pose = k < 0.35 ? POSES.guard : POSES.sideKick;
                    p1.pose = k > 0.55 ? POSES.recoil : POSES.guard;
                    smear2.push({ joint: 'rFoot', pivot: 'rHip', color: 'rgba(20,20,20,0.4)' });
                    if (k > 0.6) { const r = hit('h8_sidekick', p1.x - 10, groundY - 48, 12, 50, 1.2); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else if (t < 12.0) {
                    // Gray jumps in -> Black intercepts with Rising Uppercut!
                    const k = (t - 10.2) / 1.8;
                    p2.x = E.lerp(W * 0.44, W * 0.46, k);
                    p1.x = E.lerp(W * 0.59, W * 0.51, k);
                    p1.y = groundY - Math.sin(k * Math.PI) * 115;
                    p2.pose = k < 0.4 ? POSES.guard : POSES.uppercut;
                    p1.pose = k < 0.45 ? POSES.wideStance : { ...POSES.recoil, torso: -55 };
                    if (k > 0.45 && k < 0.6) { const r = hit('h9_antiair', p1.x - 8, p1.y - 25, 13, 50, 1.1); newDust.push(...r.dust); newParts.push(...r.parts); }
                } else {
                    // Black dashes in with heavy Spinning Low/Mid Kick
                    const k = E.Easing.kick((t - 12.0) / 1.8);
                    p2.x = E.lerp(W * 0.46, W * 0.49, k);
                    p1.x = E.lerp(W * 0.51, W * 0.56, Math.max(0, (k - 0.5) * 2));
                    p2.pose = E.lerpPose(POSES.guard, POSES.sideKick, k, 'linear');
                    p1.pose = k > 0.55 ? POSES.recoil : POSES.guard;
                    smear2.push({ joint: 'rFoot', pivot: 'rHip', color: 'rgba(20,20,20,0.45)' });
                    if (k > 0.62) { const r = hit('h10_sweep', p1.x - 8, groundY - 42, 12, 45, 1.2); newDust.push(...r.dust); newParts.push(...r.parts); }
                }
            }
            else {
                // 13.8 - 19.5s: FINALE — Gray grabs Black in Muay Thai Clinch -> 3 Brutal Knee Strikes -> Collapse!
                p2.facing = 1; p1.facing = -1;
                targetZoom = 1.32;

                if (t < 14.8) {
                    // Gray slips punch & locks Black's head in clinch!
                    const k = E.Easing.outExpo((t - 13.8) / 1.0);
                    p1.x = E.lerp(W * 0.56, W * 0.515, k);
                    p2.x = E.lerp(W * 0.49, W * 0.475, k);
                    p1.pose = E.lerpPose(POSES.guard, POSES.clinchHold, k);
                    p2.pose = E.lerpPose(POSES.jab, POSES.grabbedGut, k);
                } else if (t < 17.4) {
                    // 3 Rapid Clinch Knee Strikes!
                    const local = t - 14.8;
                    const cycle = (local % 0.85) / 0.85;
                    const kneeHit = Math.sin(cycle * Math.PI);
                    p1.x = W * 0.515 - kneeHit * 6;
                    p2.x = W * 0.475 - kneeHit * 8;
                    p1.pose = E.lerpPose(POSES.clinchHold, POSES.clinchKnee, kneeHit, 'linear');
                    p2.pose = { ...POSES.grabbedGut, torso: 58 + kneeHit * 18, hipOffsetY: -kneeHit * 10 };

                    const hitIdx = Math.floor(local / 0.85);
                    if (kneeHit > 0.85) {
                        const r = hit(`clinch_knee_${hitIdx}`, p2.x + 8, groundY - 42, 13, 45, 1.15);
                        newDust.push(...r.dust); newParts.push(...r.parts);
                    }
                } else {
                    // Black collapses to knees & falls face down; Gray stands tall over him
                    const k = E.Easing.out((t - 17.4) / 2.1);
                    p1.x = W * 0.52; p1.pose = E.lerpPose(POSES.clinchHold, POSES.slouch, Math.min(1, k * 1.5));
                    p2.x = W * 0.46;
                    if (k < 0.45) {
                        p2.y = E.lerp(groundY, groundY + 28, k / 0.45);
                        p2.pose = POSES.kneelCollapse;
                    } else {
                        const fallK = E.Easing.in((k - 0.45) / 0.55);
                        p2.y = E.lerp(groundY + 28, groundY + 56, fallK);
                        p2.pose = E.lerpPose(POSES.kneelCollapse, POSES.slammedFlat, fallK);
                    }
                }
            }

            // 2. Smooth Action Camera Tracking
            const midX = (p1.x + p2.x) * 0.5;
            const midY = Math.min(p1.y, p2.y) - 42;
            camX = E.lerp(camX, midX, 0.14);
            camY = E.lerp(camY, midY, 0.14);
            camZoom = E.lerp(camZoom, targetZoom, 0.1);

            ctx.save();
            ctx.translate(W * 0.5, H * 0.55);
            ctx.scale(camZoom, camZoom);
            ctx.translate(-camX, -camY);

            // Subtle Horizon Line
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-400, groundY + 4); ctx.lineTo(W + 400, groundY + 4); ctx.stroke();

            // Persistent Floor Cracks
            ctx.strokeStyle = 'rgba(40, 40, 40, 0.55)';
            ctx.lineWidth = 2;
            for (const c of floorCracks) {
                for (const seg of c.lines) {
                    ctx.beginPath();
                    ctx.moveTo(c.x + seg[0], c.y + seg[1]);
                    for (let i = 2; i < seg.length; i += 2) ctx.lineTo(c.x + seg[i], c.y + seg[i + 1]);
                    ctx.stroke();
                }
            }

            // Draw Fighters: P1 (Gray) & P2 (Black) — matching reference video colors!
            const j1 = E.drawStickman(ctx, {
                x: p1.x, y: p1.y, scale, pose: p1.pose,
                color: '#6b6b6b', backColor: '#525252',
                facing: p1.facing, groundY
            });

            const j2 = E.drawStickman(ctx, {
                x: p2.x, y: p2.y, scale, pose: p2.pose,
                color: '#111111', backColor: '#262626',
                facing: p2.facing, groundY
            });

            ctx.restore();

            // Map world VFX to camera space
            const toCam = pt => ({
                x: (pt.x - camX) * camZoom + W * 0.5,
                y: (pt.y - camY) * camZoom + H * 0.55
            });
            const mappedDust = newDust.map(d => ({ ...d, ...toCam(d), scale: d.scale * camZoom }));
            const mappedParts = newParts.map(p => ({ ...p, ...toCam(p) }));

            return { joints1: j1, joints2: j2, smear1, smear2, dust: mappedDust, particles: mappedParts };
        }
    });
})();