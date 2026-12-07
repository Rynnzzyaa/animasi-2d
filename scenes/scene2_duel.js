/**
 * Scene 2: Mini Duel 2 Stickman (Biru vs Merah)
 */
(() => {
    const { registerScene, drawStickman, sampleKeyframes, lerp } = window.StickmanEngine;

    const GUARD = {
        torso: 170,
        lUpperArm: -45,
        lForeArm: -100,
        rUpperArm: 55,
        rForeArm: 120,
        lThigh: -25,
        lCalf: -15,
        rThigh: 30,
        rCalf: 10,
    };

    const PUNCH = {
        torso: 155,
        lUpperArm: -55,
        lForeArm: -80,
        rUpperArm: 95,
        rForeArm: 92,
        lThigh: -35,
        lCalf: -30,
        rThigh: 42,
        rCalf: 5,
    };

    const HIT_BACK = {
        torso: 205,
        lUpperArm: -70,
        lForeArm: -40,
        rUpperArm: 65,
        rForeArm: 40,
        lThigh: -10,
        lCalf: -5,
        rThigh: 25,
        rCalf: 35,
    };

    const DURATION = 4.0;

    function render(ctx, t, dt, w, h) {
        const groundY = 580;

        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, w, h);

        // Grid arena tipis
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += 64) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, groundY);
            ctx.stroke();
        }

        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, groundY, w, h - groundY);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(w, groundY);
        ctx.stroke();

        // Gerak posisi X kedua stickman
        let p1x = 420;
        let p2x = 860;

        if (t >= 0.8 && t <= 1.3) {
            const p = (t - 0.8) / 0.5;
            p1x = lerp(420, 575, p);
            p2x = lerp(860, 705, p);
        } else if (t > 1.3 && t <= 2.4) {
            p1x = 575;
            p2x = 705;
        } else if (t > 2.4) {
            const p = Math.min(1, (t - 2.4) / 0.5);
            p1x = lerp(575, 420, p);
            p2x = lerp(705, 860, p);
        }

        const p1Pose = sampleKeyframes(
            [
                { t: 0, pose: GUARD },
                { t: 0.9, pose: GUARD },
                { t: 1.35, pose: PUNCH, ease: 'out' },
                { t: 1.75, pose: GUARD, ease: 'inOut' },
                { t: 2.0, pose: HIT_BACK, ease: 'out' },
                { t: 2.6, pose: GUARD, ease: 'inOut' },
                { t: 4.0, pose: GUARD },
            ],
            t
        );

        const p2Pose = sampleKeyframes(
            [
                { t: 0, pose: GUARD },
                { t: 1.25, pose: GUARD },
                { t: 1.45, pose: HIT_BACK, ease: 'out' },
                { t: 1.85, pose: GUARD, ease: 'inOut' },
                { t: 2.05, pose: PUNCH, ease: 'out' },
                { t: 2.5, pose: GUARD, ease: 'inOut' },
                { t: 4.0, pose: GUARD },
            ],
            t
        );

        // Efek benturan (impact spark)
        if ((t >= 1.3 && t <= 1.65) || (t >= 1.98 && t <= 2.3)) {
            const flashT = t < 1.8 ? (t - 1.3) / 0.35 : (t - 1.98) / 0.32;
            const cx = (p1x + p2x) / 2;
            const cy = groundY - 120;
            ctx.save();
            ctx.strokeStyle = `rgba(250, 204, 21, ${1 - flashT})`;
            ctx.lineWidth = 4;
            for (let i = 0; i < 8; i++) {
                const ang = (i * Math.PI) / 4;
                const r1 = 10 + flashT * 20;
                const r2 = 30 + flashT * 65;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
                ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
                ctx.stroke();
            }
            ctx.restore();
        }

        drawStickman(ctx, {
            x: p1x,
            y: groundY - 78,
            scale: 1.15,
            pose: p1Pose,
            color: '#e0f2fe',
            glow: '#38bdf8',
            headbandColor: '#38bdf8',
            facing: 1,
            groundY,
            time: t,
        });

        drawStickman(ctx, {
            x: p2x,
            y: groundY - 78,
            scale: 1.15,
            pose: p2Pose,
            color: '#fee2e2',
            glow: '#f87171',
            headbandColor: '#ef4444',
            facing: -1,
            groundY,
            time: t,
        });

        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.font = '600 15px system-ui, sans-serif';
        ctx.fillText('SCENE 2 — Mini Duel Stickman', 28, 36);
    }

    registerScene({
        name: '2. Mini Duel 2 Stickman',
        duration: DURATION,
        render,
    });
})();
