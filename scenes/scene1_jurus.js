/**
 * Scene 1: Stickman Latihan & Jurus Tendangan Udara
 */
(() => {
    const { registerScene, drawStickman, sampleKeyframes, lerp } = window.StickmanEngine;

    const IDLE = {
        torso: 175,
        lUpperArm: -25,
        lForeArm: -55,
        rUpperArm: 35,
        rForeArm: 95,
        lThigh: -22,
        lCalf: -10,
        rThigh: 24,
        rCalf: 12,
    };

    const CROUCH = {
        torso: 150,
        lUpperArm: -45,
        lForeArm: -80,
        rUpperArm: 55,
        rForeArm: 110,
        lThigh: -55,
        lCalf: 15,
        rThigh: 45,
        rCalf: -10,
    };

    const FLYING_KICK = {
        torso: 125,
        lUpperArm: -70,
        lForeArm: -110,
        rUpperArm: 90,
        rForeArm: 85,
        lThigh: -35,
        lCalf: -95,
        rThigh: 85,
        rCalf: 88,
    };

    const HERO_LAND = {
        torso: 158,
        lUpperArm: -80,
        lForeArm: -90,
        rUpperArm: 50,
        rForeArm: 30,
        lThigh: -60,
        lCalf: 10,
        rThigh: 55,
        rCalf: 5,
    };

    const DURATION = 5.0;

    function render(ctx, t, dt, w, h) {
        const groundY = 580;

        // Latar malam dojo simpel
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(1, '#1e293b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Bulan
        ctx.save();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
        ctx.shadowColor = '#bae6fd';
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.arc(980, 150, 56, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Lantai
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(0, groundY, w, h - groundY);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(w, groundY);
        ctx.stroke();

        // Keyframe posisi X & Y
        let x = 220;
        let y = groundY - 78;
        let pose;

        if (t < 1.2) {
            // Jalan santai masuk frame
            const p = t / 1.2;
            x = lerp(160, 420, p);
            const step = Math.sin(t * 10);
            y = groundY - 78 - Math.abs(step) * 6;
            pose = {
                torso: 172,
                lUpperArm: step * 32,
                lForeArm: step * 32 + 20,
                rUpperArm: -step * 32,
                rForeArm: -step * 32 + 25,
                lThigh: -step * 28,
                lCalf: -step * 28 - 14,
                rThigh: step * 28,
                rCalf: step * 28 - 14,
            };
        } else {
            // Transisi jurus: kuda-kuda -> jongkok -> flying kick -> landing -> idle
            pose = sampleKeyframes(
                [
                    { t: 1.2, pose: IDLE },
                    { t: 1.8, pose: CROUCH, ease: 'inOut' },
                    { t: 2.35, pose: FLYING_KICK, ease: 'out' },
                    { t: 3.1, pose: FLYING_KICK, ease: 'linear' },
                    { t: 3.55, pose: HERO_LAND, ease: 'inOut' },
                    { t: 4.3, pose: IDLE, ease: 'inOut' },
                    { t: 5.0, pose: IDLE, ease: 'linear' },
                ],
                t
            );

            if (t >= 1.8 && t <= 3.55) {
                const airT = (t - 1.8) / (3.55 - 1.8);
                x = lerp(420, 880, airT);
                y = groundY - 78 - Math.sin(airT * Math.PI) * 190;
            } else if (t > 3.55) {
                x = 880;
                y = groundY - 78;
            } else {
                x = 420;
                y = groundY - 78 + (t - 1.2) * 20;
            }
        }

        // Efek shockwave saat mendarat
        if (t >= 3.55 && t <= 4.1) {
            const p = (t - 3.55) / 0.55;
            ctx.save();
            ctx.strokeStyle = `rgba(56, 189, 248, ${1 - p})`;
            ctx.lineWidth = 4 * (1 - p);
            ctx.beginPath();
            ctx.ellipse(880, groundY + 2, 30 + p * 140, 10 + p * 24, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Jejak slash saat flying kick
        if (t >= 2.2 && t <= 3.2) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(x - 160, y + 10);
            ctx.lineTo(x + 40, y - 10);
            ctx.stroke();
            ctx.restore();
        }

        drawStickman(ctx, {
            x,
            y,
            scale: 1.15,
            pose,
            color: '#f8fafc',
            glow: '#38bdf8',
            headbandColor: '#ef4444',
            facing: 1,
            groundY,
            time: t,
        });

        // Judul kecil
        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.font = '600 15px system-ui, sans-serif';
        ctx.fillText('SCENE 1 — Jurus Stickman', 28, 36);
    }

    registerScene({
        name: '1. Jurus Flying Kick',
        duration: DURATION,
        render,
    });
})();
