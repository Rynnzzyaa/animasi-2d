/**
 * Scene 3: Brutal Combat — 45s cinematic stickman fight.
 * Strict FK poses, 8 acts, contact-driven impacts.
 */
(() => {
    const E = window.StickmanEngine;
    const {
        registerScene, drawStickman, solveFK, BONE, clamp, lerp, Easing,
        triggerHitstop, triggerCameraShake, spawnShockwave, getHitstopTimer
    } = E;

    const DURATION = 45.0;
    const GROUND = 505;
    const WALL_L = 120;
    const WALL_R = 1160;
    const SCALE = 1.12;
    const VIEW_W = 1280;
    const VIEW_H = 720;

    // ==================== POSE LIBRARY ====================
    const NEUTRAL = {
        torso: 0, head: 0,
        lShoulder: 0, lElbow: 0, rShoulder: 0, rElbow: 0,
        lHip: 0, lKnee: 0, rHip: 0, rKnee: 0
    };
    const P = o => Object.assign({}, NEUTRAL, o);

    const STANCE = P({ torso: 8, head: -4, lShoulder: -22, lElbow: 118, rShoulder: 26, rElbow: 122, lHip: -28, lKnee: 36, rHip: 30, rKnee: 30 });
    const AGGR = P({ torso: 14, head: -6, lShoulder: -32, lElbow: 112, rShoulder: 30, rElbow: 118, lHip: -44, lKnee: 54, rHip: 46, rKnee: 50 });
    const GUARD = P({ torso: 5, head: -2, lShoulder: -8, lElbow: 132, rShoulder: 20, rElbow: 138, lHip: -20, lKnee: 30, rHip: 24, rKnee: 32 });
    const GUARD_TIGHT = P({ torso: 8, head: 2, lShoulder: 4, lElbow: 140, rShoulder: 18, rElbow: 145, lHip: -18, lKnee: 28, rHip: 22, rKnee: 30 });
    const GUARD_SHIFT = P({ torso: 2, head: 4, lShoulder: -2, lElbow: 136, rShoulder: 24, rElbow: 142, lHip: -20, lKnee: 30, rHip: 24, rKnee: 32 });
    const LOW = P({ torso: 22, head: 6, lShoulder: -16, lElbow: 112, rShoulder: 24, rElbow: 118, lHip: -34, lKnee: 48, rHip: 36, rKnee: 46 });
    const DUCK = P({ torso: 52, head: 8, lShoulder: -4, lElbow: 135, rShoulder: 16, rElbow: 140, lHip: -48, lKnee: 82, rHip: 44, rKnee: 78 });
    const CROUCH = P({ torso: 36, head: 0, lShoulder: -16, lElbow: 120, rShoulder: 22, rElbow: 125, lHip: -46, lKnee: 72, rHip: 46, rKnee: 70 });
    const LAND_CROUCH = P({ torso: 40, head: 2, lShoulder: -24, lElbow: 110, rShoulder: 30, rElbow: 116, lHip: -58, lKnee: 90, rHip: 56, rKnee: 88 });
    const EXHAUST = P({ torso: 18, head: 14, lShoulder: -20, lElbow: 100, rShoulder: 26, rElbow: 104, lHip: -30, lKnee: 44, rHip: 32, rKnee: 42 });
    const SLUMP = P({ torso: 26, head: 22, lShoulder: -10, lElbow: 82, rShoulder: 18, rElbow: 86, lHip: -26, lKnee: 42, rHip: 28, rKnee: 40 });
    const RUN = P({ torso: 26, head: 2, lShoulder: -55, lElbow: 100, rShoulder: 55, rElbow: 105, lHip: -60, lKnee: 80, rHip: 50, rKnee: 60 });

    const STOMP_RAISE = P({ torso: 12, head: -4, lShoulder: -30, lElbow: 110, rShoulder: 30, rElbow: 118, lHip: -34, lKnee: 44, rHip: 78, rKnee: 46 });

    const JAB_ANTIC = P({ torso: 10, head: -4, lShoulder: -20, lElbow: 120, rShoulder: 10, rElbow: 130, lHip: -28, lKnee: 36, rHip: 30, rKnee: 30 });
    const JAB = P({ torso: 18, head: -8, lShoulder: -26, lElbow: 120, rShoulder: 64, rElbow: 14, lHip: -32, lKnee: 38, rHip: 34, rKnee: 26 });
    const JAB_REC = P({ torso: 12, head: -4, lShoulder: -20, lElbow: 120, rShoulder: 20, rElbow: 128, lHip: -26, lKnee: 34, rHip: 28, rKnee: 30 });
    const JAB_FEINT = P({ torso: 14, head: -5, lShoulder: -24, lElbow: 118, rShoulder: 42, rElbow: 55, lHip: -30, lKnee: 36, rHip: 32, rKnee: 28 });

    const CROSS_ANTIC = P({ torso: 14, head: -6, lShoulder: -26, lElbow: 116, rShoulder: 2, rElbow: 134, lHip: -30, lKnee: 38, rHip: 32, rKnee: 28 });
    const CROSS = P({ torso: 24, head: -10, lShoulder: -30, lElbow: 118, rShoulder: 58, rElbow: 10, lHip: -34, lKnee: 40, rHip: 36, rKnee: 24 });
    const CROSS_REC = P({ torso: 14, head: -6, lShoulder: -24, lElbow: 118, rShoulder: 18, rElbow: 130, lHip: -28, lKnee: 36, rHip: 30, rKnee: 28 });

    const HOOK_ANTIC = P({ torso: 8, head: -4, lShoulder: -20, lElbow: 116, rShoulder: 2, rElbow: 126, lHip: -32, lKnee: 40, rHip: 34, rKnee: 30 });
    const HOOK = P({ torso: 20, head: -2, lShoulder: -22, lElbow: 114, rShoulder: 46, rElbow: 55, lHip: -34, lKnee: 42, rHip: 38, rKnee: 26 });
    const HOOK_REC = P({ torso: 12, head: -4, lShoulder: -20, lElbow: 118, rShoulder: 20, rElbow: 126, lHip: -28, lKnee: 36, rHip: 32, rKnee: 28 });

    const UPPER_ANTIC = P({ torso: 30, head: 4, lShoulder: -14, lElbow: 120, rShoulder: -18, rElbow: 132, lHip: -36, lKnee: 58, rHip: 38, rKnee: 56 });
    const UPPER = P({ torso: 16, head: -6, lShoulder: -18, lElbow: 110, rShoulder: 86, rElbow: 16, lHip: -34, lKnee: 46, rHip: 40, rKnee: 30 });
    const UPPER_FOLLOW = P({ torso: 30, head: -2, lShoulder: -16, lElbow: 108, rShoulder: 100, rElbow: 10, lHip: -30, lKnee: 40, rHip: 36, rKnee: 28 });

    const BODY_ANTIC = P({ torso: 22, head: 2, lShoulder: -16, lElbow: 118, rShoulder: -6, rElbow: 128, lHip: -32, lKnee: 48, rHip: 34, rKnee: 46 });
    const BODY = P({ torso: 30, head: 4, lShoulder: -20, lElbow: 110, rShoulder: 40, rElbow: 70, lHip: -34, lKnee: 50, rHip: 38, rKnee: 40 });
    const BODY_REC = P({ torso: 20, head: 0, lShoulder: -18, lElbow: 114, rShoulder: 18, rElbow: 124, lHip: -30, lKnee: 44, rHip: 34, rKnee: 42 });

    const HEAVY_ANTIC = P({ torso: 14, head: 4, lShoulder: -18, lElbow: 110, rShoulder: -4, rElbow: 120, lHip: -30, lKnee: 42, rHip: 32, rKnee: 38 });
    const HEAVY = P({ torso: 22, head: -8, lShoulder: -24, lElbow: 112, rShoulder: 62, rElbow: 20, lHip: -34, lKnee: 44, rHip: 36, rKnee: 34 });
    const HEAVY_REC = P({ torso: 16, head: 2, lShoulder: -20, lElbow: 108, rShoulder: 20, rElbow: 120, lHip: -30, lKnee: 42, rHip: 34, rKnee: 38 });

    const SIDE_ANTIC = P({ torso: 20, head: -2, lShoulder: -20, lElbow: 112, rShoulder: 24, rElbow: 118, lHip: -26, lKnee: 34, rHip: 20, rKnee: 72 });
    const SIDE_KICK = P({ torso: -8, head: 6, lShoulder: -42, lElbow: 80, rShoulder: 46, rElbow: 94, lHip: -18, lKnee: 26, rHip: 102, rKnee: 8 });
    const SIDE_REC = P({ torso: 8, head: 0, lShoulder: -26, lElbow: 100, rShoulder: 34, rElbow: 110, lHip: -24, lKnee: 34, rHip: 40, rKnee: 46 });

    const ROUND_ANTIC = P({ torso: 24, head: 4, lShoulder: -26, lElbow: 108, rShoulder: 34, rElbow: 112, lHip: -30, lKnee: 42, rHip: 60, rKnee: 82 });
    const ROUND_KICK = P({ torso: -16, head: 8, lShoulder: -52, lElbow: 70, rShoulder: 58, rElbow: 90, lHip: -26, lKnee: 38, rHip: 128, rKnee: 12 });
    const ROUND_FOLLOW = P({ torso: 4, head: 4, lShoulder: -38, lElbow: 84, rShoulder: 42, rElbow: 96, lHip: -24, lKnee: 36, rHip: 80, rKnee: 40 });

    const SWEEP_ANTIC = P({ torso: 32, head: 4, lShoulder: -30, lElbow: 100, rShoulder: 30, rElbow: 108, lHip: -40, lKnee: 70, rHip: 44, rKnee: 84 });
    const SWEEP = P({ torso: 20, head: 2, lShoulder: -40, lElbow: 92, rShoulder: 40, rElbow: 100, lHip: -34, lKnee: 48, rHip: 88, rKnee: 82 });
    const SWEEP_REC = P({ torso: 28, head: 6, lShoulder: -30, lElbow: 96, rShoulder: 34, rElbow: 104, lHip: -38, lKnee: 60, rHip: 54, rKnee: 76 });

    // Hurdle leap pose used at the exact side-swap crossing: torso near upright,
    // knees lifted, arms hanging close to the body. Keeps the mirror flip subtle.
    const CROSS_AIR = P({ torso: 8, head: 0, lShoulder: 4, lElbow: 10, rShoulder: 8, rElbow: 14, lHip: 26, lKnee: 58, rHip: 32, rKnee: 64 });
    // Upright stance held for the instant of the side-swap: the head sits on the
    // body axis, so mirroring the facing does not teleport it.
    const SWAP_STAND = P({ torso: 2, head: 0, lShoulder: -4, lElbow: 16, rShoulder: 10, rElbow: 12, lHip: -12, lKnee: 20, rHip: 8, rKnee: 16 });
    // Compact guard-tuck for jumps.
    const JUMP_TUCK = P({ torso: 6, head: 2, lShoulder: 20, lElbow: 128, rShoulder: 26, rElbow: 124, lHip: -56, lKnee: 102, rHip: -50, rKnee: 98 });
    const JUMP_PUNCH = P({ torso: 20, head: -4, lShoulder: -20, lElbow: 100, rShoulder: 52, rElbow: 26, lHip: -54, lKnee: 92, rHip: -46, rKnee: 98 });
    const FLYING_PUNCH = P({ torso: 30, head: -6, lShoulder: -30, lElbow: 96, rShoulder: 60, rElbow: 14, lHip: -64, lKnee: 100, rHip: 42, rKnee: 76 });
    const AIR_HIT = P({ torso: -36, head: 26, lShoulder: -60, lElbow: 54, rShoulder: -48, rElbow: 62, lHip: -18, lKnee: 42, rHip: 34, rKnee: 62 });
    const AIR_FALL = P({ torso: 14, head: 12, lShoulder: -44, lElbow: 68, rShoulder: -34, rElbow: 76, lHip: -30, lKnee: 58, rHip: 24, rKnee: 70 });

    const AXE_ANTIC = P({ torso: 10, head: -6, lShoulder: -54, lElbow: 42, rShoulder: 58, rElbow: 40, lHip: -22, lKnee: 34, rHip: 164, rKnee: 10 });
    const AXE_KICK = P({ torso: 36, head: 6, lShoulder: -48, lElbow: 50, rShoulder: 48, rElbow: 52, lHip: -16, lKnee: 28, rHip: 86, rKnee: 6 });
    const AXE_FOLLOW = P({ torso: 46, head: 10, lShoulder: -42, lElbow: 58, rShoulder: 42, rElbow: 60, lHip: -20, lKnee: 34, rHip: 62, rKnee: 20 });
    const SPIN_ANTIC = P({ torso: -28, head: 6, lShoulder: -58, lElbow: 46, rShoulder: -52, rElbow: 52, lHip: -54, lKnee: 96, rHip: -46, rKnee: 104 });
    const BACKFLIP_ANTIC = P({ torso: 34, head: 4, lShoulder: -26, lElbow: 96, rShoulder: 32, rElbow: 102, lHip: -50, lKnee: 82, rHip: 50, rKnee: 80 });
    const BACKFLIP = P({ torso: -62, head: 8, lShoulder: -70, lElbow: 40, rShoulder: -62, rElbow: 46, lHip: 58, lKnee: 74, rHip: 70, rKnee: 66 });

    const ANTIC_UPPER = P({ torso: 28, head: 4, lShoulder: -18, lElbow: 116, rShoulder: -22, rElbow: 130, lHip: -36, lKnee: 58, rHip: 38, rKnee: 56 });
    const ANTI_AIR = P({ torso: -18, head: -10, lShoulder: -28, lElbow: 92, rShoulder: 98, rElbow: 14, lHip: -34, lKnee: 48, rHip: 34, rKnee: 34 });

    const HIT_HEAD = P({ torso: -24, head: 32, lShoulder: -40, lElbow: 70, rShoulder: -30, rElbow: 80, lHip: -16, lKnee: 30, rHip: 18, rKnee: 34 });
    const HIT_JAW = P({ torso: -40, head: 30, lShoulder: -52, lElbow: 60, rShoulder: -44, rElbow: 66, lHip: -8, lKnee: 20, rHip: 14, rKnee: 26 });
    const HIT_BODY = P({ torso: 50, head: 20, lShoulder: -6, lElbow: 70, rShoulder: 8, rElbow: 74, lHip: -20, lKnee: 44, rHip: 18, rKnee: 48 });
    const HIT_BACK = P({ torso: -36, head: 18, lShoulder: -34, lElbow: 50, rShoulder: -24, rElbow: 60, lHip: -10, lKnee: 24, rHip: 20, rKnee: 30 });
    const KNOCKDOWN = P({ torso: -84, head: -10, lShoulder: -50, lElbow: 40, rShoulder: -40, rElbow: 50, lHip: 55, lKnee: 25, rHip: 70, rKnee: 15 });
    const PRONE = P({ torso: 88, head: 8, lShoulder: 65, lElbow: 25, rShoulder: 70, rElbow: 20, lHip: -70, lKnee: 10, rHip: -60, rKnee: 18 });
    const FACE_DOWN = P({ torso: 92, head: 4, lShoulder: 72, lElbow: 22, rShoulder: 78, rElbow: 18, lHip: -64, lKnee: 14, rHip: -54, rKnee: 22 });
    const KNEEL = P({ torso: 30, head: 14, lShoulder: -20, lElbow: 80, rShoulder: -10, rElbow: 86, lHip: -88, lKnee: 95, rHip: -70, rKnee: 118 });
    const KNEEL_HANDS = P({ torso: 70, head: 25, lShoulder: 45, lElbow: 18, rShoulder: 50, rElbow: 14, lHip: -80, lKnee: 95, rHip: -60, rKnee: 105 });
    const ROLL = P({ torso: 80, head: 20, lShoulder: 30, lElbow: 60, rShoulder: 38, rElbow: 54, lHip: -40, lKnee: 96, rHip: -28, rKnee: 104 });
    const GROUND_RECOVER = P({ torso: 55, head: 10, lShoulder: 20, lElbow: 58, rShoulder: 28, rElbow: 52, lHip: -58, lKnee: 100, rHip: 40, rKnee: 74 });
    const UPKICK_ANTIC = P({ torso: -55, head: 25, lShoulder: -50, lElbow: 60, rShoulder: -42, rElbow: 66, lHip: -80, lKnee: 100, rHip: 60, rKnee: 100 });
    const UPKICK = P({ torso: -60, head: 20, lShoulder: -62, lElbow: 50, rShoulder: -54, rElbow: 56, lHip: -76, lKnee: 96, rHip: 160, rKnee: 5 });
    const UPKICK_FOLLOW = P({ torso: -58, head: 22, lShoulder: -58, lElbow: 54, rShoulder: -50, rElbow: 60, lHip: -72, lKnee: 94, rHip: 140, rKnee: 10 });
    const KIP_UP = P({ torso: -24, head: 4, lShoulder: -48, lElbow: 52, rShoulder: -40, rElbow: 58, lHip: -58, lKnee: 104, rHip: -48, rKnee: 108 });

    const GRAB = P({ torso: 10, head: -4, lShoulder: 70, lElbow: 32, rShoulder: 76, rElbow: 30, lHip: -24, lKnee: 32, rHip: 26, rKnee: 30 });
    const GRAB_DOWN = P({ torso: 58, head: 10, lShoulder: -42, lElbow: 12, rShoulder: -34, rElbow: 16, lHip: -52, lKnee: 84, rHip: 50, rKnee: 82 });
    const GRABBED = P({ torso: 20, head: 8, lShoulder: 30, lElbow: 60, rShoulder: 36, rElbow: 54, lHip: -30, lKnee: 54, rHip: 26, rKnee: 58 });
    const LIFT_ANTIC = P({ torso: 24, head: 4, lShoulder: 40, lElbow: 60, rShoulder: 46, rElbow: 56, lHip: -42, lKnee: 66, rHip: 42, rKnee: 64 });
    const LIFT = P({ torso: 6, head: -4, lShoulder: 148, lElbow: 10, rShoulder: 154, rElbow: 8, lHip: -36, lKnee: 56, rHip: 36, rKnee: 54 });
    const LIFTED = P({ torso: -20, head: 10, lShoulder: -30, lElbow: 44, rShoulder: -22, rElbow: 50, lHip: 40, lKnee: 50, rHip: 54, rKnee: 42 });
    const SLAM_ANTIC = P({ torso: -6, head: 0, lShoulder: 120, lElbow: 24, rShoulder: 126, rElbow: 20, lHip: -32, lKnee: 48, rHip: 34, rKnee: 46 });
    const SLAM = P({ torso: 44, head: 6, lShoulder: 42, lElbow: 18, rShoulder: 48, rElbow: 14, lHip: -50, lKnee: 78, rHip: 48, rKnee: 74 });
    const SLAMMED_AIR = P({ torso: -46, head: 18, lShoulder: -60, lElbow: 40, rShoulder: -52, rElbow: 46, lHip: 30, lKnee: 46, rHip: 44, rKnee: 38 });

    const CLINCH = P({ torso: 12, head: -6, lShoulder: 72, lElbow: 112, rShoulder: 78, rElbow: 108, lHip: -24, lKnee: 32, rHip: 26, rKnee: 30 });
    const CLINCH_KNEE = P({ torso: 8, head: -4, lShoulder: 76, lElbow: 112, rShoulder: 80, rElbow: 108, lHip: -18, lKnee: 28, rHip: 118, rKnee: 112 });
    const CLINCH_RELEASE = P({ torso: 10, head: 0, lShoulder: 30, lElbow: 60, rShoulder: 36, rElbow: 56, lHip: -26, lKnee: 36, rHip: 28, rKnee: 34 });
    const CLINCHED = P({ torso: 36, head: 10, lShoulder: 18, lElbow: 62, rShoulder: 24, rElbow: 58, lHip: -28, lKnee: 52, rHip: 24, rKnee: 56 });
    const CLINCH_TUG = P({ torso: 19, head: -11, lShoulder: 74, lElbow: 112, rShoulder: 80, rElbow: 106, lHip: -26, lKnee: 34, rHip: 24, rKnee: 32 });
    const CLINCHED_TUG = P({ torso: 43, head: 15, lShoulder: 22, lElbow: 58, rShoulder: 28, rElbow: 54, lHip: -26, lKnee: 50, rHip: 28, rKnee: 54 });
    const CLINCH_HIT = P({ torso: 56, head: 24, lShoulder: 4, lElbow: 58, rShoulder: 10, rElbow: 54, lHip: -30, lKnee: 64, rHip: 26, rKnee: 66 });
    const PARRY = P({ torso: 8, head: -2, lShoulder: 50, lElbow: 45, rShoulder: 56, rElbow: 42, lHip: -26, lKnee: 34, rHip: 28, rKnee: 32 });
    const FLY_BACK = P({ torso: -52, head: 22, lShoulder: -56, lElbow: 44, rShoulder: -48, rElbow: 50, lHip: -24, lKnee: 40, rHip: 30, rKnee: 34 });
    const WALL_HIT = P({ torso: -38, head: 24, lShoulder: -44, lElbow: 46, rShoulder: -36, rElbow: 52, lHip: -34, lKnee: 46, rHip: 28, rKnee: 40 });
    const CROUCH_WALL = P({ torso: 40, head: 12, lShoulder: -10, lElbow: 90, rShoulder: 8, rElbow: 96, lHip: -46, lKnee: 72, rHip: 44, rKnee: 70 });

    // ==================== TRACK HELPERS ====================
    function standY(p) {
        const sk = solveFK(p, 0, 0, 1, SCALE);
        const low = Math.max(sk.lAnkle.y, sk.rAnkle.y, sk.lToe.y, sk.rToe.y);
        return GROUND - low;
    }
    const STAND_HIP = standY(STANCE);

    function K(t, x, p, ease = 'inOut', opts = {}) {
        if (ease && typeof ease === 'object') {
            opts = ease;
            ease = 'inOut';
        }
        let y;
        if (opts.y !== undefined) y = opts.y;
        else if (opts.lift !== undefined) y = STAND_HIP - opts.lift;
        else y = standY(p);
        return { t, x, y, pose: p, ease };
    }

    // Per-joint lag/lead for overlapping action (normalized over transition).
    // Positive = lags behind core, negative = leads. Small values keep timing readable.
    const JOINT_LAG = {
        torso: -0.03,
        head: 0.06,
        lShoulder: 0.015, rShoulder: 0.015,
        lElbow: 0.055, rElbow: 0.055,
        lHip: -0.02, rHip: -0.02,
        lKnee: 0.035, rKnee: 0.035
    };

    function lerpPoseStaggered(a, b, k) {
        const out = {};
        const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
        for (const key of keys) {
            const lag = JOINT_LAG[key] || 0;
            // Remap k so lagging joints arrive later, leading joints earlier.
            const kk = clamp((k - lag) / (1 - Math.abs(lag) * 0.6), 0, 1);
            // Slightly smoother local easing for extremities to avoid robotic snap.
            const local = (key === 'lElbow' || key === 'rElbow' || key === 'lKnee' || key === 'rKnee' || key === 'head')
                ? Easing.smooth(kk)
                : kk;
            out[key] = E.lerpAngleDeg(E.safeNum(a[key]), E.safeNum(b[key]), local);
        }
        return out;
    }

    function sampleTrack(keys, t) {
        if (t <= keys[0].t) return keys[0];
        for (let i = 0; i < keys.length - 1; i++) {
            const a = keys[i], b = keys[i + 1];
            if (t >= a.t && t <= b.t) {
                const raw = (t - a.t) / Math.max(0.0001, b.t - a.t);
                const easeFn = Easing[b.ease] || Easing.inOut;
                const k = easeFn(clamp(raw, 0, 1));
                return {
                    x: lerp(a.x, b.x, k),
                    y: lerp(a.y, b.y, k),
                    pose: lerpPoseStaggered(a.pose, b.pose, k),
                    t,
                    raw,
                    k,
                    ease: b.ease || 'inOut'
                };
            }
        }
        const last = keys[keys.length - 1];
        return { ...last, t, raw: 1, k: 1, ease: 'linear' };
    }

    // ==================== CHOREOGRAPHY TRACKS ====================
    const P1_KEYS = [
        K(0.0, 470, STANCE), K(0.5, 470, STANCE),
        K(0.65, 470, STOMP_RAISE, 'inBack'), K(0.85, 476, AGGR, 'outBack'),
        K(1.2, 484, AGGR), K(1.5, 496, JAB_ANTIC, 'out'),
        K(1.65, 508, JAB_FEINT, 'outExpo'), K(1.8, 502, AGGR, 'outBack'),
        K(2.15, 496, AGGR), K(2.5, 490, GUARD_SHIFT), K(2.7, 492, GUARD),
        K(3.1, 522, STANCE), K(3.5, 590, STANCE),
        K(3.62, 596, JAB_ANTIC, 'out'), K(3.75, 608, JAB, 'outExpo'),
        K(3.88, 600, JAB_REC, 'outBack'), K(4.05, 596, GUARD),
        K(4.18, 596, HIT_HEAD, 'outExpo'), K(4.35, 590, HIT_HEAD),
        K(4.5, 596, CROSS_ANTIC, 'out'), K(4.63, 604, CROSS, 'outExpo'),
        K(4.8, 600, CROSS_REC), K(4.98, 612, DUCK, 'outExpo'), K(5.18, 620, DUCK),
        K(5.32, 616, BODY, 'outExpo'), K(5.5, 620, BODY_REC),
        K(5.72, 620, UPPER_ANTIC, 'inBack'), K(6.0, 628, UPPER, 'outExpo'),
        K(6.2, 626, UPPER_FOLLOW), K(6.45, 615, STANCE, 'outBack'),
        K(7.0, 615, GUARD), K(7.6, 628, LOW), K(8.0, 640, CROUCH),
        K(8.35, 646, GRAB_DOWN, 'outExpo'), K(8.8, 642, GRAB_DOWN),
        K(9.3, 634, GRAB_DOWN), K(9.65, 622, GRAB_DOWN),
        K(9.9, 606, GRAB_DOWN), K(10.06, 596, HIT_JAW, 'out'),
        K(10.2, 572, HIT_JAW), K(10.4, 560, HIT_HEAD, 'outBack'),
        K(10.6, 582, GUARD), K(10.7, 600, STANCE),
        K(10.85, 604, JAB_ANTIC, 'out'), K(10.98, 610, JAB, 'outExpo'),
        K(11.12, 606, JAB_REC), K(11.2, 606, HIT_HEAD, 'outExpo'),
        K(11.35, 598, HIT_HEAD), K(11.5, 604, HOOK_ANTIC, 'out'),
        K(11.63, 610, HOOK, 'outExpo'), K(11.8, 604, HOOK_REC),
        K(12.0, 620, GUARD), K(12.2, 638, GRAB, 'outExpo'), K(12.5, 640, GRAB),
        K(12.7, 642, LIFT_ANTIC, 'inBack'), K(13.0, 642, LIFT, 'out'),
        K(13.35, 642, LIFT), K(13.55, 644, SLAM_ANTIC, 'inBack'),
        K(13.7, 644, SLAM, 'outExpo'), K(13.95, 640, CROUCH),
        K(14.4, 635, STANCE), K(15.0, 630, LOW),
        K(15.4, 600, STANCE), K(15.8, 560, AGGR), K(16.0, 530, CROUCH),
        K(16.25, 620, JUMP_TUCK, 'out', { lift: 120 }),
        K(16.45, 766, CROSS_AIR, 'linear', { lift: 205 }),
        K(16.7, 790, LAND_CROUCH, 'in', { lift: 0 }),
        K(16.85, 800, DUCK), K(17.05, 800, CROUCH), K(17.3, 790, GUARD),
        K(17.55, 765, AGGR), K(17.75, 745, GUARD),
        K(17.9, 750, HIT_BODY, 'outExpo'), K(18.05, 830, HIT_BACK, 'out'),
        K(18.2, 930, HIT_BACK), K(18.35, 985, CROUCH), K(18.5, 990, STANCE),
        K(18.62, 990, JUMP_TUCK, 'out'),
        K(18.75, 900, FLYING_PUNCH, 'linear', { lift: 95 }),
        K(18.88, 800, FLYING_PUNCH, 'linear', { lift: 92 }),
        K(19.0, 805, AIR_HIT, { lift: 70 }), K(19.2, 818, AIR_HIT, { lift: 25 }),
        K(19.4, 830, LAND_CROUCH, 'in', { lift: 0 }), K(19.55, 830, CROUCH),
        K(19.7, 832, HIT_BODY, 'outExpo'),
        K(19.9, 840, KNOCKDOWN, 'in', { y: GROUND - 25 }),
        K(20.2, 845, PRONE, { y: GROUND - 22 }), K(21.5, 845, PRONE, 'linear', { y: GROUND - 22 }),
        K(21.7, 845, PRONE, { y: GROUND - 10 }), K(21.9, 840, KNEEL, { y: GROUND - 40 }),
        K(22.1, 840, CROUCH), K(22.25, 845, ROUND_ANTIC, 'out'),
        K(22.4, 856, ROUND_KICK, 'outExpo'), K(22.55, 854, ROUND_FOLLOW),
        K(22.8, 830, STANCE), K(23.05, 555, RUN, 'linear'), K(23.3, 300, RUN, 'linear'),
        K(23.5, 250, STANCE),
        K(23.65, 242, JAB_ANTIC, 'out'), K(23.8, 248, JAB, 'outExpo'),
        K(23.95, 244, JAB_REC), K(24.05, 240, JAB_ANTIC, 'out'),
        K(24.15, 248, JAB, 'outExpo'), K(24.25, 244, CROSS_ANTIC, 'out'),
        K(24.35, 252, CROSS, 'outExpo'), K(24.5, 246, HOOK_ANTIC, 'out'),
        K(24.6, 254, HOOK, 'outExpo'), K(24.75, 244, CROUCH),
        K(24.85, 242, BODY_ANTIC, 'out'), K(24.95, 250, BODY, 'outExpo'),
        K(25.1, 244, BODY_REC), K(25.36, 252, HIT_BODY, 'outExpo'),
        K(25.5, 340, HIT_BACK, 'out'), K(25.7, 480, HIT_BACK),
        K(25.9, 540, GUARD), K(26.4, 575, STANCE), K(27.2, 580, STANCE),
        K(28.0, 560, CROUCH),
        K(28.3, 570, CROUCH), K(28.6, 588, JUMP_TUCK, 'out', { lift: 70 }),
        K(28.88, 600, JUMP_PUNCH, 'linear', { lift: 160 }),
        K(29.1, 590, JUMP_PUNCH, 'linear', { lift: 210 }),
        K(29.25, 585, JUMP_PUNCH, { lift: 205 }), K(29.45, 575, AIR_HIT, { lift: 180 }),
        K(29.7, 640, AIR_HIT, { lift: 150 }), K(30.0, 650, AIR_HIT, { lift: 130 }),
        K(30.12, 650, AIR_HIT, { lift: 118 }), K(30.32, 655, KNOCKDOWN, { lift: 40 }),
        K(30.6, 635, PRONE, 'in', { y: GROUND - 22 }), K(30.85, 635, PRONE, { y: GROUND - 10 }),
        K(31.2, 637, PRONE, { y: GROUND - 22 }),
        K(31.8, 638, ROLL, { y: GROUND - 28 }), K(32.3, 636, GROUND_RECOVER, { y: GROUND - 34 }),
        K(32.8, 634, KNEEL, { y: GROUND - 36 }), K(33.2, 630, KNEEL, { y: GROUND - 36 }),
        K(33.8, 620, CROUCH), K(34.2, 614, EXHAUST), K(34.5, 610, EXHAUST),
        K(34.9, 600, EXHAUST), K(35.25, 600, HEAVY_ANTIC, 'inBack'),
        K(35.55, 610, HEAVY, 'outExpo'), K(35.75, 605, HEAVY_REC),
        K(36.05, 600, EXHAUST), K(36.3, 596, GUARD),
        K(36.55, 596, HIT_HEAD, 'outExpo'), K(36.75, 590, HIT_HEAD),
        K(37.0, 610, GUARD), K(37.25, 610, BODY_ANTIC, 'out'),
        K(37.5, 618, BODY, 'outExpo'), K(37.7, 615, BODY_REC),
        K(37.9, 610, HIT_HEAD, 'outExpo'), K(38.1, 603, HIT_HEAD),
        K(38.35, 620, EXHAUST), K(38.7, 625, EXHAUST), K(39.0, 620, GUARD),
        K(39.5, 620, GUARD), K(39.7, 625, PARRY, 'outExpo'), K(40.0, 630, CLINCH, 'outExpo'),
        K(40.2, 631, CLINCH_TUG), K(40.35, 630, CLINCH), K(40.5, 630, CLINCH_KNEE, 'outExpo'), K(40.62, 630, CLINCH),
        K(40.82, 631, CLINCH_TUG), K(41.0, 630, CLINCH), K(41.15, 630, CLINCH_KNEE, 'outExpo'), K(41.27, 630, CLINCH),
        K(41.45, 631, CLINCH_TUG), K(41.65, 630, CLINCH), K(41.8, 630, CLINCH_KNEE, 'outExpo'), K(41.92, 630, CLINCH),
        K(42.1, 631, CLINCH_TUG), K(42.25, 630, CLINCH), K(42.4, 630, CLINCH_KNEE, 'outExpo'), K(42.52, 630, CLINCH),
        K(42.72, 631, CLINCH_TUG), K(42.9, 630, CLINCH_RELEASE, 'outBack'), K(43.3, 580, STANCE),
        K(44.0, 550, STANCE), K(45.0, 540, STANCE, 'linear')
    ];

    const P2_KEYS = [
        K(0.0, 810, SLUMP), K(0.6, 800, GUARD), K(1.2, 780, GUARD_TIGHT),
        K(1.55, 770, GUARD_TIGHT), K(1.7, 772, GUARD_SHIFT, 'outBack'),
        K(2.0, 762, GUARD), K(2.3, 752, JAB_ANTIC, 'out'),
        K(2.45, 746, JAB_FEINT, 'outExpo'), K(2.65, 752, GUARD),
        K(3.1, 712, STANCE), K(3.5, 690, GUARD_TIGHT),
        K(3.75, 692, HIT_HEAD, 'outExpo'), K(3.95, 690, GUARD),
        K(4.05, 688, CROSS_ANTIC, 'out'), K(4.2, 682, JAB, 'outExpo'),
        K(4.38, 686, JAB_REC), K(4.5, 690, GUARD),
        K(4.63, 694, HIT_HEAD, 'outExpo'), K(4.85, 690, GUARD),
        K(4.98, 688, HOOK_ANTIC, 'out'), K(5.12, 680, HOOK, 'outExpo'),
        K(5.28, 684, HOOK_REC), K(5.34, 684, GUARD),
        K(5.42, 688, HIT_BODY, 'outExpo'),
        K(5.58, 688, HIT_BODY), K(5.8, 690, GUARD),
        K(6.0, 696, HIT_JAW, 'outExpo'), K(6.12, 706, AIR_HIT, 'out', { lift: 45 }),
        K(6.35, 718, AIR_HIT, 'out', { lift: 115 }),
        K(6.55, 730, AIR_HIT, { lift: 150 }), K(6.8, 742, AIR_FALL, 'in', { lift: 80 }),
        K(7.05, 750, KNOCKDOWN, 'in', { y: GROUND - 25 }),
        K(7.25, 752, KNOCKDOWN, 'out', { y: GROUND - 10 }),
        K(7.5, 754, KNOCKDOWN, { y: GROUND - 25 }),
        K(7.9, 752, ROLL, { y: GROUND - 28 }),
        K(8.25, 748, ROLL, { y: GROUND - 30 }),
        K(8.6, 735, ROLL, { y: GROUND - 32 }),
        K(8.95, 722, GROUND_RECOVER, { y: GROUND - 38 }),
        K(9.3, 705, UPKICK_ANTIC, 'inBack', { y: GROUND - 36 }),
        K(9.6, 690, UPKICK_ANTIC, { y: GROUND - 30 }),
        K(9.9, 682, UPKICK, 'outExpo', { y: GROUND - 28 }),
        K(10.05, 682, UPKICK_FOLLOW, { y: GROUND - 28 }),
        K(10.25, 686, KIP_UP, { lift: 30 }), K(10.5, 688, STANCE, 'outBack', { lift: 0 }),
        K(10.7, 690, GUARD), K(10.98, 692, HIT_HEAD, 'outExpo'),
        K(11.1, 688, CROSS_ANTIC, 'out'), K(11.2, 682, CROSS, 'outExpo'),
        K(11.35, 686, CROSS_REC), K(11.5, 688, GUARD),
        K(11.63, 692, HIT_HEAD, 'outExpo'), K(11.8, 690, GUARD),
        K(12.2, 690, GUARD), K(12.45, 688, GRABBED, { lift: 10 }),
        K(12.7, 690, GRABBED, { lift: 60 }), K(13.0, 690, LIFTED, 'out', { lift: 150 }),
        K(13.35, 690, LIFTED, { lift: 155 }), K(13.55, 692, LIFTED, { lift: 100 }),
        K(13.72, 700, SLAMMED_AIR, 'in', { lift: 55 }),
        K(13.85, 710, PRONE, 'in', { y: GROUND - 24 }),
        K(14.05, 712, PRONE, 'out', { y: GROUND - 10 }),
        K(14.25, 714, PRONE, { y: GROUND - 22 }), K(15.0, 714, PRONE, 'linear', { y: GROUND - 22 }),
        K(15.2, 710, PRONE, { y: GROUND - 10 }), K(15.38, 706, KNEEL, { y: GROUND - 40 }),
        K(15.58, 702, CROUCH), K(15.8, 745, CROUCH), K(16.0, 760, DUCK),
        K(16.45, 760, SWAP_STAND), K(16.65, 750, BACKFLIP_ANTIC, 'inBack'),
        K(16.85, 680, BACKFLIP, 'linear', { lift: 120 }),
        K(17.1, 560, BACKFLIP, 'linear', { lift: 155 }),
        K(17.3, 490, LAND_CROUCH, 'in', { lift: 0 }), K(17.5, 545, AGGR),
        K(17.65, 600, SIDE_ANTIC, 'out'), K(17.85, 620, SIDE_KICK, 'outExpo'),
        K(17.92, 624, SIDE_KICK, 'linear'), K(18.08, 640, SIDE_REC), K(18.2, 675, STANCE), K(18.5, 705, ANTIC_UPPER, 'inBack'),
        K(18.88, 720, ANTI_AIR, 'outExpo'), K(19.0, 720, ANTI_AIR),
        K(19.25, 745, SWEEP_ANTIC), K(19.55, 770, SWEEP_ANTIC),
        K(19.7, 780, SWEEP, 'outExpo'), K(19.9, 780, SWEEP_REC),
        K(20.2, 770, STANCE), K(21.5, 760, EXHAUST),
        K(21.8, 760, GUARD), K(22.0, 770, GUARD),
        K(22.4, 780, HIT_BODY, 'outExpo'), K(22.55, 720, FLY_BACK, 'out', { lift: 70 }),
        K(22.7, 450, FLY_BACK, 'linear', { lift: 55 }),
        K(22.85, 178, WALL_HIT, 'in', { lift: 20 }),
        K(23.0, 170, WALL_HIT, 'out', { y: GROUND - 38 }),
        K(23.2, 171, CROUCH_WALL), K(23.35, 172, GUARD),
        K(23.5, 172, GUARD), K(23.78, 170, GUARD),
        K(23.84, 172, HIT_HEAD, 'outExpo'), K(23.98, 170, GUARD),
        K(24.15, 172, GUARD), K(24.19, 172, HIT_HEAD, 'outExpo'), K(24.3, 170, GUARD),
        K(24.35, 172, GUARD), K(24.39, 172, HIT_HEAD, 'outExpo'), K(24.5, 170, GUARD),
        K(24.6, 174, GUARD), K(24.64, 174, HIT_BODY, 'outExpo'), K(24.78, 172, GUARD),
        K(24.95, 174, GUARD), K(24.99, 174, HIT_BODY, 'outExpo'), K(25.1, 172, GUARD),
        K(25.2, 176, SIDE_ANTIC, 'out'), K(25.35, 186, SIDE_KICK, 'outExpo'),
        K(25.5, 210, SIDE_REC), K(26.0, 320, STANCE), K(26.5, 450, STANCE),
        K(27.2, 620, GUARD), K(28.0, 700, STANCE),
        K(28.3, 690, CROUCH), K(28.6, 690, JUMP_TUCK, 'out', { lift: 70 }),
        K(28.88, 688, JUMP_PUNCH, 'linear', { lift: 160 }),
        K(29.1, 700, JUMP_PUNCH, 'linear', { lift: 210 }),
        K(29.3, 700, SPIN_ANTIC, { lift: 225 }), K(29.55, 692, AXE_ANTIC, { lift: 230 }),
        K(29.85, 690, AXE_ANTIC, { lift: 228 }), K(30.05, 690, AXE_KICK, 'outExpo', { lift: 223 }),
        K(30.15, 691, AXE_KICK, 'linear', { lift: 221 }), K(30.3, 692, AXE_FOLLOW, { lift: 190 }), K(30.45, 700, AXE_FOLLOW, { lift: 90 }),
        K(30.6, 710, LAND_CROUCH, 'in', { lift: 0 }), K(31.0, 725, CROUCH),
        K(31.5, 725, EXHAUST), K(32.1, 728, EXHAUST), K(32.5, 722, CROUCH), K(33.5, 718, EXHAUST),
        K(34.5, 705, LOW), K(34.9, 700, LOW),
        K(35.25, 695, GUARD), K(35.55, 700, HIT_HEAD, 'outExpo'), K(35.75, 705, HIT_HEAD),
        K(36.05, 700, GUARD), K(36.25, 700, HEAVY_ANTIC, 'inBack'),
        K(36.55, 688, HEAVY, 'outExpo'), K(36.75, 688, HEAVY_REC),
        K(37.0, 690, GUARD), K(37.5, 694, GUARD), K(37.56, 694, HIT_BODY, 'outExpo'), K(37.75, 690, HIT_BODY),
        K(37.9, 688, HOOK_ANTIC, 'out'), K(38.05, 680, HOOK, 'outExpo'),
        K(38.25, 686, HOOK_REC), K(38.5, 685, EXHAUST), K(38.7, 685, EXHAUST),
        K(39.0, 685, HEAVY_ANTIC), K(39.5, 685, HEAVY, 'outExpo'),
        K(39.8, 675, GRABBED), K(40.0, 675, CLINCHED, 'out'),
        K(40.2, 676, CLINCHED_TUG), K(40.35, 675, CLINCHED), K(40.5, 674, CLINCH_HIT, 'outExpo'),
        K(40.62, 674, CLINCH_HIT), K(40.82, 676, CLINCHED_TUG), K(41.0, 674, CLINCH_HIT),
        K(41.15, 673, CLINCH_HIT, 'outExpo'), K(41.27, 674, CLINCH_HIT),
        K(41.45, 676, CLINCHED_TUG), K(41.65, 674, CLINCH_HIT),
        K(41.8, 672, CLINCH_HIT, 'outExpo'), K(41.92, 674, CLINCH_HIT),
        K(42.1, 676, CLINCHED_TUG), K(42.25, 674, CLINCH_HIT),
        K(42.4, 671, CLINCH_HIT, 'outExpo'), K(42.52, 674, CLINCH_HIT),
        K(42.72, 676, CLINCHED_TUG), K(42.9, 674, CLINCH_RELEASE, 'outBack'), K(43.2, 670, KNEEL, { y: GROUND - 40 }),
        K(43.45, 668, KNEEL_HANDS, { y: GROUND - 35 }),
        K(43.75, 664, FACE_DOWN, 'in', { y: GROUND - 24 }),
        K(44.1, 662, FACE_DOWN, { y: GROUND - 22 }),
        K(45.0, 660, FACE_DOWN, 'linear', { y: GROUND - 22 })
    ];

    // ==================== IMPACT EVENTS ====================
    // kind: hit | ground | stomp | collision | crack | wall
    const EVENTS = [
        { t: 0.85, kind: 'stomp', who: 1, dust: 8, spread: 40, scale: 0.75, shake: 2 },
        { t: 1.65, kind: 'whoosh', who: 1, joint: 'rFist' },
        { t: 2.45, kind: 'whoosh', who: 2, joint: 'rFist' },

        { t: 3.75, kind: 'hit', who: 1, joint: 'rFist', hitstop: 35, shake: 5, parts: 9, dust: 3, spread: 26, scale: 0.7 },
        { t: 4.2, kind: 'hit', who: 2, joint: 'rFist', hitstop: 35, shake: 5, parts: 9, dust: 3 },
        { t: 4.63, kind: 'hit', who: 1, joint: 'rFist', hitstop: 40, shake: 7, parts: 11, dust: 4 },
        { t: 5.32, kind: 'hit', who: 1, joint: 'rFist', hitstop: 40, shake: 7, parts: 11, dust: 4 },
        { t: 6.0, kind: 'hit', who: 1, joint: 'rFist', hitstop: 50, shake: 11, parts: 17, dust: 9, scale: 1.1 },
        { t: 7.05, kind: 'ground', x: 750, y: GROUND, hitstop: 35, shake: 9, dust: 22, spread: 62, scale: 1.5, shock: 120 },

        { t: 9.9, kind: 'hit', who: 2, joint: 'rFoot', hitstop: 45, shake: 9, parts: 13, dust: 5 },
        { t: 10.98, kind: 'hit', who: 1, joint: 'rFist', hitstop: 32, shake: 4, parts: 8 },
        { t: 11.2, kind: 'hit', who: 2, joint: 'rFist', hitstop: 35, shake: 5, parts: 9 },
        { t: 11.63, kind: 'hit', who: 1, joint: 'rFist', hitstop: 38, shake: 6, parts: 10 },
        { t: 13.85, kind: 'ground', x: 710, y: GROUND, hitstop: 55, shake: 18, dust: 26, spread: 82, scale: 1.9, crack: { segments: 7, scale: 1.3 }, shock: 230 },

        { t: 17.9, kind: 'hit', who: 2, joint: 'rFoot', hitstop: 45, shake: 10, parts: 14, dust: 6 },
        { t: 18.88, kind: 'hit', who: 2, joint: 'rFist', hitstop: 45, shake: 10, parts: 15, dust: 6 },
        { t: 19.7, kind: 'hit', who: 2, joint: 'rFoot', hitstop: 40, shake: 8, parts: 11, dust: 7 },
        { t: 19.9, kind: 'ground', x: 840, y: GROUND, hitstop: 30, shake: 7, dust: 14, spread: 46, scale: 1.2 },

        { t: 22.4, kind: 'hit', who: 1, joint: 'rFoot', hitstop: 50, shake: 12, parts: 18, dust: 8, scale: 1.2 },
        { t: 22.9, kind: 'wall', x: 132, y: 420, hitstop: 45, shake: 16, dust: 14, spread: 52, scale: 1.4, crack: { segments: 6, scale: 1.1, vertical: true }, shock: 170 },
        { t: 23.8, kind: 'hit', who: 1, joint: 'rFist', hitstop: 30, shake: 4, parts: 7 },
        { t: 24.15, kind: 'hit', who: 1, joint: 'rFist', hitstop: 32, shake: 5, parts: 8 },
        { t: 24.35, kind: 'hit', who: 1, joint: 'rFist', hitstop: 33, shake: 5, parts: 9 },
        { t: 24.6, kind: 'hit', who: 1, joint: 'rFist', hitstop: 34, shake: 5, parts: 9 },
        { t: 24.95, kind: 'hit', who: 1, joint: 'rFist', hitstop: 36, shake: 6, parts: 10 },
        { t: 25.35, kind: 'hit', who: 2, joint: 'rFoot', hitstop: 45, shake: 9, parts: 13, dust: 5 },

        { t: 29.1, kind: 'collision', hitstop: 45, shake: 10, parts: 18, dust: 5, shock: 90 },
        { t: 30.05, kind: 'hit', who: 2, joint: 'rFoot', hitstop: 50, shake: 14, parts: 18, dust: 8, scale: 1.2 },
        { t: 30.6, kind: 'ground', x: 635, y: GROUND, hitstop: 55, shake: 18, dust: 24, spread: 78, scale: 1.9, crack: { segments: 8, scale: 1.4 }, shock: 240 },

        { t: 35.55, kind: 'hit', who: 1, joint: 'rFist', hitstop: 45, shake: 10, parts: 14, dust: 4 },
        { t: 36.55, kind: 'hit', who: 2, joint: 'rFist', hitstop: 45, shake: 10, parts: 14, dust: 4 },
        { t: 37.5, kind: 'hit', who: 1, joint: 'rFist', hitstop: 40, shake: 8, parts: 12, dust: 4 },
        { t: 38.05, kind: 'hit', who: 2, joint: 'rFist', hitstop: 45, shake: 9, parts: 13, dust: 4 },

        { t: 40.5, kind: 'hit', who: 1, joint: 'rKnee', hitstop: 35, shake: 6, parts: 9, dust: 3 },
        { t: 41.15, kind: 'hit', who: 1, joint: 'rKnee', hitstop: 38, shake: 7, parts: 10, dust: 3 },
        { t: 41.8, kind: 'hit', who: 1, joint: 'rKnee', hitstop: 42, shake: 8, parts: 12, dust: 4 },
        { t: 42.4, kind: 'hit', who: 1, joint: 'rKnee', hitstop: 55, shake: 14, parts: 18, dust: 10, spread: 44, scale: 1.2, shock: 110 },
        { t: 43.45, kind: 'ground', x: 668, y: GROUND, hitstop: 22, shake: 3, dust: 8, spread: 30, scale: 0.8 },
        { t: 43.75, kind: 'ground', x: 664, y: GROUND, hitstop: 30, shake: 5, dust: 12, spread: 42, scale: 1 }
    ];

    // ==================== STATIC ARENA DETAIL ====================
    const FLOOR_SPECKS = [];
    for (let i = 0; i < 90; i++) {
        const fx = (i * 137.51) % VIEW_W;
        const fy = GROUND + 6 + ((i * 53.17) % 185);
        FLOOR_SPECKS.push({
            x: fx, y: fy,
            r: 0.7 + ((i * 17) % 13) / 10,
            a: 0.04 + ((i * 29) % 9) / 100
        });
    }

    // ==================== RENDER STATE ====================
    let lastT = -1;
    let fired = new Set();

    function drawArena(c, w, h) {
        // Studio radial backdrop
        const bg = c.createRadialGradient(w * 0.5, h * 0.38, 70, w * 0.5, h * 0.55, 900);
        bg.addColorStop(0, '#cfcfcf');
        bg.addColorStop(0.55, '#c2c2c2');
        bg.addColorStop(1, '#b5b5b5');
        c.fillStyle = bg;
        c.fillRect(-500, -500, w + 1000, h + 1000);

        // Wall slabs outside the play field (x = 120 / w - 120)
        const wallGradL = c.createLinearGradient(0, 0, WALL_L, 0);
        wallGradL.addColorStop(0, '#a9a9a9');
        wallGradL.addColorStop(1, '#c0c0c0');
        c.fillStyle = wallGradL;
        c.fillRect(-500, -500, WALL_L + 500, h + 1000);
        const wallGradR = c.createLinearGradient(w - WALL_L, 0, w, 0);
        wallGradR.addColorStop(0, '#c0c0c0');
        wallGradR.addColorStop(1, '#a9a9a9');
        c.fillStyle = wallGradR;
        c.fillRect(w - WALL_L, -500, WALL_L + 500, h + 1000);

        // Wall seams for depth
        c.save();
        c.strokeStyle = 'rgba(90,90,90,0.16)';
        c.lineWidth = 1;
        for (let y = -60; y < h + 60; y += 92) {
            c.beginPath();
            c.moveTo(-500, y);
            c.lineTo(WALL_L, y);
            c.stroke();
            c.beginPath();
            c.moveTo(w - WALL_L, y + 28);
            c.lineTo(w + 500, y + 28);
            c.stroke();
        }
        c.restore();

        // Floor
        const floor = c.createLinearGradient(0, GROUND, 0, h + 200);
        floor.addColorStop(0, '#b0b0b0');
        floor.addColorStop(0.35, '#a5a5a5');
        floor.addColorStop(1, '#969696');
        c.fillStyle = floor;
        c.fillRect(-500, GROUND, w + 1000, h - GROUND + 500);

        // Wall base shadows
        c.save();
        c.fillStyle = 'rgba(70,70,70,0.12)';
        c.fillRect(0, GROUND - 8, WALL_L, 18);
        c.fillRect(w - WALL_L, GROUND - 8, WALL_L, 18);
        c.restore();

        // Floor horizon and perspective lines
        c.save();
        c.strokeStyle = 'rgba(80,80,80,0.35)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(WALL_L, GROUND);
        c.lineTo(w - WALL_L, GROUND);
        c.stroke();
        for (let i = 1; i <= 7; i++) {
            const yy = GROUND + i * i * 3.4;
            c.strokeStyle = `rgba(90,90,90,${0.13 - i * 0.012})`;
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(0, yy);
            c.lineTo(w, yy);
            c.stroke();
        }
        c.strokeStyle = 'rgba(70,70,70,0.24)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(WALL_L, GROUND);
        c.lineTo(WALL_L, h);
        c.stroke();
        c.beginPath();
        c.moveTo(w - WALL_L, GROUND);
        c.lineTo(w - WALL_L, h);
        c.stroke();
        c.restore();

        // Concrete specks
        c.save();
        for (const s of FLOOR_SPECKS) {
            c.globalAlpha = s.a;
            c.fillStyle = '#4d4d4d';
            c.beginPath();
            c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            c.fill();
        }
        c.restore();
    }

    // Secondary motion and micro-adjustments: breathing, balance, motion reaction.
    function alive(p, t, phase, amount, motion = {}) {
        if (amount <= 0) return { pose: p, hipOffsetX: 0, hipOffsetY: 0, spineTilt: 0 };
        const b = Math.sin(t * 2.35 + phase);
        const b2 = Math.sin(t * 1.37 + phase * 2.1);
        const b3 = Math.sin(t * 4.2 + phase * 0.7);
        const vx = clamp(motion.vx || 0, -900, 900);
        const vy = clamp(motion.vy || 0, -900, 900);
        const ax = clamp(motion.ax || 0, -2200, 2200);
        const facing = motion.facing || 1;
        const speed = clamp(Math.abs(vx) / 520, 0, 1);
        const airborne = !!motion.airborne;

        // Inertial reactions: body lags behind acceleration, head lags more.
        const inertX = clamp(-ax / 4200, -0.18, 0.18) * amount;
        const inertY = clamp(-vy / 1600, -0.12, 0.12) * amount;
        const lean = clamp(vx / 1400, -0.12, 0.12) * (0.5 + speed);

        const pose = {
            ...p,
            torso: p.torso + b * 0.55 * amount + lean * 28 + inertX * 18,
            head: p.head + b * 0.35 * amount - lean * 18 - inertX * 28 + inertY * 10,
            lShoulder: p.lShoulder + b * 0.7 * amount - inertX * 22 + b3 * 0.6 * speed,
            rShoulder: p.rShoulder - b * 0.55 * amount - inertX * 18 - b3 * 0.5 * speed,
            lElbow: p.lElbow + b3 * 0.8 * amount + Math.abs(inertX) * 10,
            rElbow: p.rElbow - b3 * 0.7 * amount + Math.abs(inertX) * 8,
            lHip: p.lHip + b2 * 0.3 * amount - lean * 10,
            rHip: p.rHip - b2 * 0.3 * amount - lean * 8,
            lKnee: p.lKnee + (airborne ? Math.sin(t * 6.5 + phase) * 1.4 : b2 * 0.25) * amount,
            rKnee: p.rKnee + (airborne ? Math.sin(t * 6.5 + phase + 1.1) * 1.2 : -b2 * 0.2) * amount
        };

        // Weight transfer / balance compensation. Keep subtle to avoid breaking contacts.
        const hipOffsetX = clamp(inertX * 10 * facing + Math.sin(t * 1.1 + phase) * 0.7 * amount, -6, 6);
        const hipOffsetY = clamp(inertY * 6 + (airborne ? 0 : Math.abs(b) * 0.35 * amount), -5, 5);
        const spineTilt = clamp(lean * 10 - inertX * 8, -4, 4);
        return { pose, hipOffsetX, hipOffsetY, spineTilt };
    }

    // Add grounded stepping so horizontal movement doesn't look like sliding.
    function applyLocomotion(pose, t, vx, facing, airborne, amount) {
        if (airborne || amount <= 0) return pose;
        const speed = Math.abs(vx);
        if (speed < 35) return pose;
        // Don't override explicit kick/jump poses.
        const ext = Math.max(Math.abs(pose.lHip || 0), Math.abs(pose.rHip || 0), Math.abs(120 - (pose.lKnee || 0)), Math.abs(120 - (pose.rKnee || 0)));
        if (ext > 95) return pose;

        const dir = vx * facing >= 0 ? 1 : -1;
        const phase = t * clamp(speed / 70, 2.2, 7.5);
        const stride = clamp(speed / 220, 0.08, 0.42) * amount;
        const lift = clamp(speed / 320, 0.04, 0.18) * amount;
        const sA = Math.sin(phase);
        const sB = Math.sin(phase + Math.PI);
        const kneeA = clamp(28 + (1 - sA) * 18 * stride / 0.42, 18, 58);
        const kneeB = clamp(28 + (1 - sB) * 18 * stride / 0.42, 18, 58);
        return {
            ...pose,
            lHip: (pose.lHip || 0) + sA * 26 * stride * dir,
            rHip: (pose.rHip || 0) + sB * 26 * stride * dir,
            lKnee: (pose.lKnee || 0) * (1 - lift) + kneeA * lift + Math.max(0, -sA) * 10 * stride,
            rKnee: (pose.rKnee || 0) * (1 - lift) + kneeB * lift + Math.max(0, -sB) * 10 * stride,
            torso: (pose.torso || 0) + clamp(speed / 900, 0, 0.08) * 18 * dir
        };
    }

    function pivotFor(joint) {
        if (joint === 'lFist') return 'lShoulder';
        if (joint === 'rFist') return 'rShoulder';
        if (joint === 'lFoot') return 'lHip';
        if (joint === 'rFoot') return 'rHip';
        if (joint === 'lKnee') return 'lHip';
        if (joint === 'rKnee') return 'rHip';
        return 'shoulder';
    }

    function processEvents(t, j1, j2, out) {
        for (const ev of EVENTS) {
            if (fired.has(ev) || t < ev.t || lastT >= ev.t) continue;
            fired.add(ev);
            // Seeking/scrubbing across a large gap should not unload a burst of stale FX.
            if (t - lastT > 0.3) continue;
            const attacker = ev.who === 2 ? j2 : j1;
            const defender = ev.who === 2 ? j1 : j2;
            const color = ev.who === 2 ? '#3c3c3c' : '#8b8b8b';
            let px, py;

            if (ev.kind === 'collision') {
                const a = j1.contacts.rFist, b = j2.contacts.rFist;
                px = (a.x + b.x) / 2;
                py = (a.y + b.y) / 2;
            } else if (ev.x !== undefined) {
                px = ev.x;
                py = ev.y;
            } else {
                const c = attacker.contacts[ev.joint] || attacker.contacts.head;
                let target = defender.contacts.head;
                if (ev.joint === 'rKnee' || ev.joint === 'rFoot') {
                    target = {
                        x: defender.contacts.shoulder.x,
                        y: defender.contacts.shoulder.y + 18
                    };
                }
                px = c.x + (target.x - c.x) * 0.22;
                py = c.y + (target.y - c.y) * 0.22;
            }

            if (ev.hitstop) triggerHitstop(ev.hitstop);
            if (ev.shake) triggerCameraShake(ev.shake, ev.kind === 'ground' ? 260 : 180);

            if (ev.kind === 'stomp') {
                out.dust.push({ x: ev.x ?? attacker.contacts.rFoot.x, y: GROUND, count: ev.dust, spread: ev.spread, scale: ev.scale });
                continue;
            }

            if (ev.kind === 'whoosh') {
                out[ev.who === 1 ? 'smear1' : 'smear2'].push({
                    joint: ev.joint,
                    pivot: pivotFor(ev.joint),
                    color: ev.who === 1 ? 'rgba(90,90,90,0.28)' : 'rgba(25,25,25,0.30)'
                });
                continue;
            }

            if (ev.parts) {
                out.particles.push({
                    x: px, y: py, count: ev.parts,
                    color, spread: Math.PI * 1.75, speed: [150, 380]
                });
            }
            if (ev.dust) {
                out.dust.push({
                    x: px, y: ev.kind === 'ground' ? py : py + 6,
                    count: ev.dust, spread: ev.spread || 38, scale: ev.scale || 1
                });
            }
            if (ev.shock) {
                out.shockwaves.push({
                    x: px, y: ev.kind === 'ground' || ev.kind === 'wall' ? py : py + 10,
                    maxRadius: ev.shock, squash: ev.kind === 'wall' ? 1 : 0.3,
                    color: 'rgba(255,255,255,0.55)'
                });
            }
            if (ev.crack) {
                out.cracks.push({
                    x: px, y: py,
                    segments: ev.crack.segments, scale: ev.crack.scale,
                    vertical: !!ev.crack.vertical
                });
            }
            if (ev.joint) {
                out[ev.who === 1 ? 'smear1' : 'smear2'].push({
                    joint: ev.joint,
                    pivot: pivotFor(ev.joint),
                    color: ev.who === 1 ? 'rgba(90,90,90,0.30)' : 'rgba(25,25,25,0.32)'
                });
            }
        }
    }

    // ==================== RENDER ====================
    function render(ctx, t, dt, w, h) {
        if (t < 0.02 || t + 0.0001 < lastT) {
            fired.clear();
            lastT = t;
        }

        const out = { dust: [], particles: [], cracks: [], shockwaves: [], smear1: [], smear2: [] };

        drawArena(ctx, w, h);

        const s1 = sampleTrack(P1_KEYS, t);
        const s2 = sampleTrack(P2_KEYS, t);

        // Velocity/acceleration estimate for secondary motion (sample-based, stable on scrub).
        const dtS = 1 / 60;
        const s1p = sampleTrack(P1_KEYS, Math.max(0, t - dtS));
        const s2p = sampleTrack(P2_KEYS, Math.max(0, t - dtS));
        const s1pp = sampleTrack(P1_KEYS, Math.max(0, t - dtS * 2));
        const s2pp = sampleTrack(P2_KEYS, Math.max(0, t - dtS * 2));
        const v1 = { vx: (s1.x - s1p.x) / dtS, vy: (s1.y - s1p.y) / dtS };
        const v2 = { vx: (s2.x - s2p.x) / dtS, vy: (s2.y - s2p.y) / dtS };
        const v1p = { vx: (s1p.x - s1pp.x) / dtS, vy: (s1p.y - s1pp.y) / dtS };
        const v2p = { vx: (s2p.x - s2pp.x) / dtS, vy: (s2p.y - s2pp.y) / dtS };
        const a1 = { ax: (v1.vx - v1p.vx) / dtS, ay: (v1.vy - v1p.vy) / dtS };
        const a2 = { ax: (v2.vx - v2p.vx) / dtS, ay: (v2.vy - v2p.vy) / dtS };

        const p1Amount = t > 42.8 ? 1.9 : (t > 34.5 ? 1.35 : 1);
        const p2Amount = t > 44.2 ? 0 : (t > 34.5 ? 1.2 : 1);

        const p1Face = s2.x >= s1.x ? 1 : -1;
        const p2Face = s1.x >= s2.x ? 1 : -1;

        const p1Air = Math.abs(s1.y - standY(s1.pose)) > 2;
        const p2Air = Math.abs(s2.y - standY(s2.pose)) > 2;
        const p1Live = alive(s1.pose, t, 0.6, p1Amount, { ...v1, ...a1, facing: p1Face, airborne: p1Air });
        const p2Live = alive(s2.pose, t, 2.4, p2Amount, { ...v2, ...a2, facing: p2Face, airborne: p2Air });

        // Bake weight-transfer offsets into pose/position so rendered skeleton == event skeleton.
        const p1Loc = applyLocomotion(p1Live.pose, t, v1.vx, p1Face, p1Air, p1Amount);
        const p2Loc = applyLocomotion(p2Live.pose, t, v2.vx, p2Face, p2Air, p2Amount);
        const p1Pose = { ...p1Loc, torso: p1Loc.torso + p1Live.spineTilt };
        const p2Pose = { ...p2Loc, torso: p2Loc.torso + p2Live.spineTilt };

        const p1x = s1.x + Math.sin(t * 1.7 + 0.6) * 0.45 * p1Amount + p1Live.hipOffsetX;
        const p2x = s2.x + Math.sin(t * 1.7 + 2.4) * 0.45 * p2Amount + p2Live.hipOffsetX;
        const p1y = s1.y + p1Live.hipOffsetY;
        const p2y = s2.y + p2Live.hipOffsetY;

        const j1 = solveFK(p1Pose, p1x, p1y, p1Face, SCALE);
        const j2 = solveFK(p2Pose, p2x, p2y, p2Face, SCALE);

        processEvents(t, j1, j2, out);

        // Draw fighters back-to-front
        drawStickman(ctx, {
            x: p1x, y: p1y, scale: SCALE, pose: p1Pose,
            color: '#6b6b6b', backColor: '#595959',
            facing: p1Face, groundY: GROUND, time: t
        });
        drawStickman(ctx, {
            x: p2x, y: p2y, scale: SCALE, pose: p2Pose,
            color: '#111111', backColor: '#000000',
            facing: p2Face, groundY: GROUND, time: t
        });

        // Dynamic action camera
        const dist = Math.abs(p2x - p1x);
        let zoom = clamp(1.38 - (dist - 100) * 0.00055, 1.08, 1.38);
        if (t >= 12.6 && t < 14.0) zoom *= 0.88;
        if (t >= 16.0 && t < 17.4) zoom *= 0.92;
        if (t >= 18.6 && t < 19.3) zoom *= 0.93;
        if (t >= 28.4 && t < 31.0) zoom *= 0.86;
        if (t >= 43.8) zoom *= 0.98;

        const halfW = w / (2 * zoom);
        const focusX = clamp((p1x + p2x) / 2, halfW + 10, w - halfW - 10);
        const focusY = clamp((j1.head.y + j2.head.y) / 2 + 58, 290, 414);

        lastT = t;

        return {
            joints1: j1,
            joints2: j2,
            smear1: out.smear1,
            smear2: out.smear2,
            dust: out.dust,
            particles: out.particles,
            cracks: out.cracks,
            shockwaves: out.shockwaves,
            camera: { x: focusX, y: focusY, zoom },
            autoSmears: true
        };
    }

    registerScene({
        name: '3. Brutal Combat — 45s Cinematic',
        duration: DURATION,
        render
    });
})();
