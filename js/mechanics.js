/**
 * js/mechanics.js
 * Decoupled Simulation Engines for Classical Mechanics:
 * 1. 2D Projectile Motion Sandbox
 * 2. Inclined Plane & Free-Body Friction Lab
 * 3. 1D Elastic & Inelastic Collision Track
 * 4. Vernier Caliper Simulator (LC = 0.01 cm)
 * 5. Screw Gauge / Micrometer Simulator (LC = 0.01 mm)
 */

// ==========================================
// MODAL MANAGEMENT
// ==========================================
function openMechModal(simKey) {
    const modal = document.getElementById(`modal-${simKey}`);
    if (!modal) return;
    modal.classList.remove('hidden');

    setTimeout(() => {
        if (simKey === 'projectile') {
            safeResize(projCanvas);
            drawProjectile();
        } else if (simKey === 'incline') {
            safeResize(inclineCanvas);
            drawIncline();
        } else if (simKey === 'collision') {
            safeResize(collCanvas);
            drawCollision();
        } else if (simKey === 'vernier') {
            safeResize(vernierCanvas);
            drawVernier();
        } else if (simKey === 'screw') {
            safeResize(screwCanvas);
            drawScrew();
        }
    }, 50);
}

function closeMechModal(simKey) {
    const modal = document.getElementById(`modal-${simKey}`);
    if (!modal) return;
    modal.classList.add('hidden');

    if (simKey === 'projectile') {
        projState.isPlaying = false;
        const btn = document.getElementById('btn-play-proj');
        if (btn) btn.textContent = "Launch Projectile";
    } else if (simKey === 'incline') {
        incState.isPlaying = false;
        const btn = document.getElementById('btn-play-incline');
        if (btn) btn.textContent = "Release Block";
    } else if (simKey === 'collision') {
        collState.isPlaying = false;
        const btn = document.getElementById('btn-play-coll');
        if (btn) btn.textContent = "Start Carts";
    }
}

function safeResize(canvas) {
    if (!canvas || !canvas.parentElement) return;
    canvas.width = canvas.parentElement.clientWidth || 700;
    canvas.height = canvas.parentElement.clientHeight || 320;
}

// ==========================================
// 1. 2D PROJECTILE MOTION ENGINE
// ==========================================
let projCanvas, projCtx;
const projState = { angle: 45, v0: 40, g: 9.81, t: 0, isPlaying: false, trail: [] };

function updateProjectileParams() {
    projState.angle = parseFloat(document.getElementById('slider-proj-angle').value);
    projState.v0 = parseFloat(document.getElementById('slider-proj-v0').value);
    document.getElementById('lbl-proj-angle').textContent = projState.angle + '°';
    document.getElementById('lbl-proj-v0').textContent = projState.v0 + ' m/s';
    resetProjectile();
}

function resetProjectile() {
    projState.isPlaying = false;
    projState.t = 0;
    projState.trail = [];
    const btn = document.getElementById('btn-play-proj');
    if (btn) btn.textContent = "Launch Projectile";
    drawProjectile();
}

function toggleProjectile() {
    projState.isPlaying = !projState.isPlaying;
    const btn = document.getElementById('btn-play-proj');
    if (btn) btn.textContent = projState.isPlaying ? "Pause" : "Launch Projectile";
}

function drawProjectile() {
    if (!projCtx || !projCanvas) return;
    const w = projCanvas.width, h = projCanvas.height;
    projCtx.clearRect(0, 0, w, h);

    const groundY = h - 30;
    projCtx.strokeStyle = '#06B6D4';
    projCtx.lineWidth = 2;
    projCtx.beginPath();
    projCtx.moveTo(0, groundY);
    projCtx.lineTo(w, groundY);
    projCtx.stroke();

    const rad = projState.angle * Math.PI / 180;
    const vx0 = projState.v0 * Math.cos(rad);
    const vy0 = projState.v0 * Math.sin(rad);

    const x = vx0 * projState.t;
    const y = vy0 * projState.t - 0.5 * projState.g * projState.t * projState.t;

    if (y < 0 && projState.isPlaying) {
        projState.isPlaying = false;
        const btn = document.getElementById('btn-play-proj');
        if (btn) btn.textContent = "Re-launch Projectile";
    }

    const scale = 5;
    const px = 50 + x * scale;
    const py = groundY - Math.max(0, y) * scale;

    if (projState.isPlaying) projState.trail.push({ x: px, y: py });

    if (projState.trail.length > 1) {
        projCtx.strokeStyle = 'rgba(6, 182, 212, 0.5)';
        projCtx.setLineDash([4, 4]);
        projCtx.beginPath();
        projCtx.moveTo(projState.trail[0].x, projState.trail[0].y);
        for (let i = 1; i < projState.trail.length; i++) {
            projCtx.lineTo(projState.trail[i].x, projState.trail[i].y);
        }
        projCtx.stroke();
        projCtx.setLineDash([]);
    }

    projCtx.fillStyle = '#38BDF8';
    projCtx.beginPath();
    projCtx.arc(px, py, 7, 0, Math.PI * 2);
    projCtx.fill();

    const posEl = document.getElementById('proj-pos');
    if (posEl) posEl.textContent = `${x.toFixed(1)}, ${Math.max(0, y).toFixed(1)}`;
}

// ==========================================
// 2. INCLINED PLANE & FRICTION ENGINE
// ==========================================
let inclineCanvas, inclineCtx;
const incState = {
    angle: 30, mass: 5, muS: 0.40, muK: 0.25, g: 9.81,
    s: 0, v: 0, a: 0, isSliding: false, isPlaying: false
};

function updateInclineParams() {
    incState.angle = parseFloat(document.getElementById('slider-inc-angle').value);
    incState.mass = parseFloat(document.getElementById('slider-inc-mass').value);
    incState.muS = parseFloat(document.getElementById('slider-inc-mus').value);
    incState.muK = parseFloat(document.getElementById('slider-inc-muk').value);

    if (incState.muK > incState.muS) {
        incState.muK = incState.muS;
        document.getElementById('slider-inc-muk').value = incState.muK;
    }

    document.getElementById('lbl-inc-angle').textContent = incState.angle + '°';
    document.getElementById('lbl-inc-mass').textContent = incState.mass + ' kg';
    document.getElementById('lbl-inc-mus').textContent = incState.muS.toFixed(2);
    document.getElementById('lbl-inc-muk').textContent = incState.muK.toFixed(2);

    computeInclinePhysics();
    drawIncline();
}

function computeInclinePhysics() {
    const rad = incState.angle * Math.PI / 180;
    const fgParallel = incState.mass * incState.g * Math.sin(rad);
    const fn = incState.mass * incState.g * Math.cos(rad);
    const fsMax = incState.muS * fn;

    if (fgParallel > fsMax) {
        incState.isSliding = true;
        const fk = incState.muK * fn;
        incState.a = (fgParallel - fk) / incState.mass;
    } else {
        incState.isSliding = false;
        incState.a = 0;
        incState.v = 0;
    }

    const statusEl = document.getElementById('incline-status');
    const accelEl = document.getElementById('incline-accel');
    if (statusEl) {
        statusEl.textContent = incState.isSliding ? "SLIDING" : "STATIC";
        statusEl.className = incState.isSliding ? "text-amber-400" : "text-emerald-400";
    }
    if (accelEl) accelEl.textContent = incState.a.toFixed(2);
}

function toggleIncline() {
    incState.isPlaying = !incState.isPlaying;
    const btn = document.getElementById('btn-play-incline');
    if (btn) btn.textContent = incState.isPlaying ? "Pause" : "Release Block";
}

function resetIncline() {
    incState.isPlaying = false;
    incState.s = 0;
    incState.v = 0;
    const btn = document.getElementById('btn-play-incline');
    if (btn) btn.textContent = "Release Block";
    computeInclinePhysics();
    drawIncline();
}

function drawArrow(ctx, fromX, fromY, toX, toY, color, label) {
    const headlen = 8;
    const angle = Math.atan2(toY - fromY, toX - fromX);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    if (label) {
        ctx.font = "11px 'JetBrains Mono', monospace";
        ctx.fillText(label, toX + 6, toY + 4);
    }
}

function drawIncline() {
    if (!inclineCtx || !inclineCanvas) return;
    const w = inclineCanvas.width, h = inclineCanvas.height;
    inclineCtx.clearRect(0, 0, w, h);

    const rad = incState.angle * Math.PI / 180;
    const baseLen = w * 0.65;
    const startX = w * 0.18;
    const baseY = h - 35;
    const topX = startX;
    const topY = baseY - baseLen * Math.tan(rad);
    const endX = startX + baseLen;

    inclineCtx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    inclineCtx.strokeStyle = '#10B981';
    inclineCtx.lineWidth = 2;
    inclineCtx.beginPath();
    inclineCtx.moveTo(topX, Math.max(30, topY));
    inclineCtx.lineTo(startX, baseY);
    inclineCtx.lineTo(endX, baseY);
    inclineCtx.closePath();
    inclineCtx.fill();
    inclineCtx.stroke();

    const actualTopY = Math.max(30, topY);
    const dx = endX - topX;
    const dy = baseY - actualTopY;
    const slopeLen = Math.hypot(dx, dy);
    const ux = dx / slopeLen;
    const uy = dy / slopeLen;
    const nx = uy;
    const ny = -ux;

    const maxTravel = slopeLen - 70;
    if (incState.s > maxTravel) {
        incState.s = maxTravel;
        incState.isPlaying = false;
        const btn = document.getElementById('btn-play-incline');
        if (btn) btn.textContent = "Reached Bottom";
    }

    const blockSize = 36;
    const distAlong = 35 + incState.s;
    const bx = topX + ux * distAlong + nx * (blockSize / 2);
    const by = actualTopY + uy * distAlong + ny * (blockSize / 2);

    inclineCtx.save();
    inclineCtx.translate(bx, by);
    inclineCtx.rotate(Math.atan2(dy, dx));
    inclineCtx.fillStyle = '#06B6D4';
    inclineCtx.strokeStyle = '#E0F2FE';
    inclineCtx.lineWidth = 1.5;
    inclineCtx.fillRect(-blockSize / 2, -blockSize / 2, blockSize, blockSize);
    inclineCtx.strokeRect(-blockSize / 2, -blockSize / 2, blockSize, blockSize);
    inclineCtx.restore();

    const fScale = 1.6;
    const mg = incState.mass * incState.g;
    const fn = mg * Math.cos(rad);
    const fFric = incState.isSliding ? (incState.muK * fn) : Math.min(mg * Math.sin(rad), incState.muS * fn);

    drawArrow(inclineCtx, bx, by, bx, by + Math.min(85, mg * fScale), '#F43F5E', 'mg');
    drawArrow(inclineCtx, bx, by, bx + nx * Math.min(75, fn * fScale), by + ny * Math.min(75, fn * fScale), '#38BDF8', 'N');
    if (fFric > 0.1) {
        drawArrow(inclineCtx, bx, by, bx - ux * Math.min(70, fFric * fScale), by - uy * Math.min(70, fFric * fScale), '#F59E0B', 'f');
    }
}

// ==========================================
// 3. 1D COLLISION & MOMENTUM ENGINE
// ==========================================
let collCanvas, collCtx;
const collState = {
    e: 1.0, m1: 2.0, v1: 4.0, m2: 3.0, v2: -2.0,
    x1: 160, x2: 520, isPlaying: false, hasCollided: false
};

function updateCollisionParams() {
    collState.e = parseFloat(document.getElementById('slider-coll-e').value);
    collState.m1 = parseFloat(document.getElementById('slider-coll-m1').value);
    collState.v1 = parseFloat(document.getElementById('slider-coll-v1').value);
    collState.m2 = parseFloat(document.getElementById('slider-coll-m2').value);
    collState.v2 = parseFloat(document.getElementById('slider-coll-v2').value);

    const eLabel = collState.e === 1 ? "1.00 (Elastic)" : (collState.e === 0 ? "0.00 (Inelastic)" : collState.e.toFixed(2));
    document.getElementById('lbl-coll-e').textContent = eLabel;
    document.getElementById('lbl-coll-m1').textContent = collState.m1.toFixed(1) + ' kg';
    document.getElementById('lbl-coll-v1').textContent = (collState.v1 >= 0 ? '+' : '') + collState.v1.toFixed(1) + ' m/s';
    document.getElementById('lbl-coll-m2').textContent = collState.m2.toFixed(1) + ' kg';
    document.getElementById('lbl-coll-v2').textContent = collState.v2.toFixed(1) + ' m/s';

    resetCollision();
}

function toggleCollision() {
    collState.isPlaying = !collState.isPlaying;
    const btn = document.getElementById('btn-play-coll');
    if (btn) btn.textContent = collState.isPlaying ? "Pause" : "Start Carts";
}

function resetCollision() {
    collState.isPlaying = false;
    collState.hasCollided = false;
    collState.v1 = parseFloat(document.getElementById('slider-coll-v1').value);
    collState.v2 = parseFloat(document.getElementById('slider-coll-v2').value);
    const w = collCanvas?.width || 700;
    collState.x1 = w * 0.22;
    collState.x2 = w * 0.78;
    const btn = document.getElementById('btn-play-coll');
    if (btn) btn.textContent = "Start Carts";
    drawCollision();
}

function drawCollision() {
    if (!collCtx || !collCanvas) return;
    const w = collCanvas.width, h = collCanvas.height;
    collCtx.clearRect(0, 0, w, h);

    const trackY = h * 0.65;
    collCtx.strokeStyle = '#334155';
    collCtx.lineWidth = 4;
    collCtx.beginPath();
    collCtx.moveTo(20, trackY);
    collCtx.lineTo(w - 20, trackY);
    collCtx.stroke();

    const w1 = 44 + collState.m1 * 4;
    const h1 = 36 + collState.m1 * 2;
    const w2 = 44 + collState.m2 * 4;
    const h2 = 36 + collState.m2 * 2;

    collCtx.fillStyle = '#06B6D4';
    collCtx.fillRect(collState.x1 - w1 / 2, trackY - h1, w1, h1);
    collCtx.fillStyle = '#0F172A';
    collCtx.font = "bold 11px 'JetBrains Mono', monospace";
    collCtx.textAlign = "center";
    collCtx.fillText(`${collState.m1}kg`, collState.x1, trackY - h1 / 2 + 4);

    collCtx.fillStyle = '#EC4899';
    collCtx.fillRect(collState.x2 - w2 / 2, trackY - h2, w2, h2);
    collCtx.fillStyle = '#FFFFFF';
    collCtx.fillText(`${collState.m2}kg`, collState.x2, trackY - h2 / 2 + 4);
    collCtx.textAlign = "left";

    if (Math.abs(collState.v1) > 0.05) {
        drawArrow(collCtx, collState.x1, trackY - h1 - 15, collState.x1 + collState.v1 * 12, trackY - h1 - 15, '#38BDF8', `${collState.v1.toFixed(1)}m/s`);
    }
    if (Math.abs(collState.v2) > 0.05) {
        drawArrow(collCtx, collState.x2, trackY - h2 - 15, collState.x2 + collState.v2 * 12, trackY - h2 - 15, '#F472B6', `${collState.v2.toFixed(1)}m/s`);
    }

    const netP = collState.m1 * collState.v1 + collState.m2 * collState.v2;
    const totalKE = 0.5 * collState.m1 * collState.v1 * collState.v1 + 0.5 * collState.m2 * collState.v2 * collState.v2;

    const momEl = document.getElementById('coll-mom');
    const keEl = document.getElementById('coll-ke');
    if (momEl) momEl.textContent = netP.toFixed(1);
    if (keEl) keEl.textContent = totalKE.toFixed(1);
}

// ==========================================
// 4. INTERACTIVE VERNIER CALIPER ENGINE
// ==========================================
let vernierCanvas, vernierCtx;

const vernState = {
    jawCm: 2.46,          // Current physical opening of jaws (cm)
    msdPerCm: 10,         // 10 or 20 divisions per cm
    vsdCount: 10,         // 10, 20, or 50 Vernier divisions
    zeroErrorVsd: 0,      // Integer VSD offset (-8 to +8)
    zoom: 1.0,            // Canvas zoom level
    hideReadout: false,
    // Problem Object State
    problem: null,        // { type: 'external'|'internal'|'depth', sizeCm: number, x: number, y: number, snapped: boolean }
    draggingVernier: false,
    draggingObject: false,
    dragStartX: 0,
    dragStartJawCm: 0
};

function getVernierLC() {
    const msdCm = 1 / vernState.msdPerCm;
    return msdCm / vernState.vsdCount;
}

function getZeroErrorCm() {
    return vernState.zeroErrorVsd * getVernierLC();
}

function updateVernierFromSlider() {
    const slider = document.getElementById('slider-vern-val');
    let targetCm = parseFloat(slider.value);

    // Prevent closing jaws past snapped object dimension
    if (vernState.problem && vernState.problem.snapped) {
        if (targetCm < vernState.problem.sizeCm) {
            targetCm = vernState.problem.sizeCm;
            slider.value = targetCm.toFixed(3);
        }
    }

    vernState.jawCm = targetCm;
    refreshVernierTelemetry();
    drawVernier();
}

function updateVernierConfig() {
    vernState.msdPerCm = parseInt(document.getElementById('select-vern-msd').value, 10);
    vernState.vsdCount = parseInt(document.getElementById('select-vern-vsdcount').value, 10);
    vernState.zeroErrorVsd = parseInt(document.getElementById('slider-vern-ze').value, 10);
    vernState.zoom = parseFloat(document.getElementById('slider-vern-zoom').value);
    vernState.hideReadout = document.getElementById('chk-vern-hide').checked;

    const lc = getVernierLC();
    const slider = document.getElementById('slider-vern-val');
    slider.step = lc.toFixed(4);

    // Snap current jawCm to nearest LC step
    vernState.jawCm = Math.round(vernState.jawCm / lc) * lc;
    slider.value = vernState.jawCm.toFixed(3);

    document.getElementById('vern-lc-badge').textContent = `LC = ${lc.toFixed(3)} cm`;
    document.getElementById('lbl-vern-msd').textContent = `${vernState.msdPerCm} (${(1 / vernState.msdPerCm).toFixed(2)} cm)`;
    document.getElementById('lbl-vern-vsdcount').textContent = `${vernState.vsdCount} divisions`;
    document.getElementById('lbl-vern-zoom').textContent = `${vernState.zoom.toFixed(1)}x`;

    const zeCm = getZeroErrorCm();
    document.getElementById('lbl-vern-ze').textContent = `${vernState.zeroErrorVsd > 0 ? '+' : ''}${vernState.zeroErrorVsd} VSD (${zeCm >= 0 ? '+' : ''}${zeCm.toFixed(3)} cm)`;

    refreshVernierTelemetry();
    drawVernier();
}

function refreshVernierTelemetry() {
    const lc = getVernierLC();
    const msdCm = 1 / vernState.msdPerCm;
    const zeCm = getZeroErrorCm();
    const observedCm = Math.max(0, vernState.jawCm + zeCm);

    // Compute MSR and coinciding VSD
    const totalSteps = Math.round(observedCm / lc);
    const msdIndex = Math.floor(totalSteps / vernState.vsdCount);
    const msrCm = msdIndex * msdCm;
    const vsd = totalSteps % vernState.vsdCount;

    const hide = vernState.hideReadout;
    document.getElementById('lbl-vern-val').textContent = hide ? "HIDDEN" : `${vernState.jawCm.toFixed(3)} cm`;
    document.getElementById('vern-msr').textContent = hide ? "???" : `${msrCm.toFixed(3)} cm`;
    document.getElementById('vern-vsd').textContent = hide ? "??" : `${vsd}`;
    document.getElementById('vern-ze-disp').textContent = `${zeCm >= 0 ? '+' : ''}${zeCm.toFixed(3)} cm`;
    document.getElementById('vern-obs').textContent = hide ? "???" : `${observedCm.toFixed(3)} cm`;
    document.getElementById('vern-corr').textContent = hide ? "???" : `${vernState.jawCm.toFixed(3)} cm`;

    const snapBadge = document.getElementById('vern-snap-badge');
    if (vernState.problem && vernState.problem.snapped) {
        const modeMap = { external: 'EXTERNAL JAWS', internal: 'INTERNAL JAWS', depth: 'DEPTH BLADE' };
        snapBadge.textContent = modeMap[vernState.problem.type];
        snapBadge.className = "text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    } else {
        snapBadge.textContent = vernState.problem ? "DRAG OBJECT TO SNAP" : "FREE JAW";
        snapBadge.className = "text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-400";
    }
}

function createVernierProblem() {
    const lc = getVernierLC();
    const types = ['external', 'internal', 'depth'];
    const chosenType = types[Math.floor(Math.random() * types.length)];
    const minCm = chosenType === 'internal' ? 1.2 : 0.8;
    const maxCm = 4.6;
    const rawSize = minCm + Math.random() * (maxCm - minCm);
    const snappedSize = Math.round(rawSize / lc) * lc;

    // Open jaws wider than the created object so user can snap & close onto it
    vernState.jawCm = Math.min(6.2, snappedSize + 0.8);
    document.getElementById('slider-vern-val').value = vernState.jawCm.toFixed(3);

    // Enable Practice Mode automatically when creating a problem
    vernState.hideReadout = true;
    document.getElementById('chk-vern-hide').checked = true;

    const w = vernierCanvas?.width || 720;
    const h = vernierCanvas?.height || 340;

    vernState.problem = {
        type: chosenType,
        sizeCm: snappedSize,
        x: w * 0.72,
        y: h * 0.76,
        snapped: false
    };

    const fb = document.getElementById('vern-check-feedback');
    fb.textContent = `Created ${chosenType.toUpperCase()} object — drag it near the ${chosenType} jaws/blade to snap!`;
    fb.className = "text-amber-400";
    document.getElementById('input-vern-ans').value = '';

    refreshVernierTelemetry();
    drawVernier();
}

function clearVernierProblem() {
    vernState.problem = null;
    vernState.hideReadout = false;
    document.getElementById('chk-vern-hide').checked = false;
    const fb = document.getElementById('vern-check-feedback');
    fb.textContent = "Measure object & enter corrected value";
    fb.className = "text-gray-400";
    refreshVernierTelemetry();
    drawVernier();
}

function checkVernierAnswer() {
    const userVal = parseFloat(document.getElementById('input-vern-ans').value);
    const fb = document.getElementById('vern-check-feedback');
    if (isNaN(userVal)) {
        fb.textContent = "Enter a valid numerical reading first.";
        fb.className = "text-rose-400";
        return;
    }

    const target = (vernState.problem && vernState.problem.snapped)
        ? vernState.problem.sizeCm
        : vernState.jawCm;

    const tol = getVernierLC() * 0.6;
    if (Math.abs(userVal - target) <= tol) {
        fb.textContent = `Correct! Exact value = ${target.toFixed(3)} cm`;
        fb.className = "text-emerald-400 font-bold";
        vernState.hideReadout = false;
        document.getElementById('chk-vern-hide').checked = false;
        refreshVernierTelemetry();
    } else {
        fb.textContent = `Not quite (you entered ${userVal.toFixed(3)} cm). Check MSR, VSD & Zero Error!`;
        fb.className = "text-rose-400";
    }
}

function drawVernier() {
    if (!vernierCtx || !vernierCanvas) return;
    const w = vernierCanvas.width, h = vernierCanvas.height;
    vernierCtx.clearRect(0, 0, w, h);

    const lc = getVernierLC();
    const msdCm = 1 / vernState.msdPerCm;
    const zeCm = getZeroErrorCm();
    const observedCm = Math.max(0, vernState.jawCm + zeCm);
    const totalSteps = Math.round(observedCm / lc);
    const vsdCoincide = totalSteps % vernState.vsdCount;

    vernierCtx.save();

    // Apply zoom centered near the Vernier carriage
    const basePxPerCm = 68;
    const pxPerCm = basePxPerCm * vernState.zoom;
    const originX = 110;
    const beamY = 105;
    const beamH = 44;
    const jawOpenPx = vernState.jawCm * pxPerCm;

    // 1. Fixed Main Beam, External Lower Jaw, and Internal Upper Jaw
    vernierCtx.fillStyle = '#1E293B';
    vernierCtx.strokeStyle = '#64748B';
    vernierCtx.lineWidth = 1.5;

    // Fixed Upper Internal Jaw (nib points left, inner edge at originX)
    vernierCtx.beginPath();
    vernierCtx.moveTo(originX, beamY);
    vernierCtx.lineTo(originX, beamY - 46);
    vernierCtx.lineTo(originX - 18, beamY - 26);
    vernierCtx.lineTo(originX - 24, beamY);
    vernierCtx.closePath();
    vernierCtx.fill();
    vernierCtx.stroke();

    // Fixed Lower External Jaw (inner face at originX)
    vernierCtx.beginPath();
    vernierCtx.moveTo(originX - 26, beamY + beamH);
    vernierCtx.lineTo(originX, beamY + beamH);
    vernierCtx.lineTo(originX, beamY + beamH + 92);
    vernierCtx.lineTo(originX - 22, beamY + beamH + 66);
    vernierCtx.closePath();
    vernierCtx.fill();
    vernierCtx.stroke();

    // Main Horizontal Bar
    const barRightX = Math.max(w - 25, originX + 7.2 * pxPerCm);
    vernierCtx.fillStyle = '#0F172A';
    vernierCtx.fillRect(originX, beamY, barRightX - originX, beamH);
    vernierCtx.strokeRect(originX, beamY, barRightX - originX, beamH);

    // Main Scale Graduations
    const totalMsdTicks = Math.floor((barRightX - originX - 15) / (msdCm * pxPerCm));
    vernierCtx.fillStyle = '#E2E8F0';
    vernierCtx.font = "11px 'JetBrains Mono', monospace";
    vernierCtx.textAlign = "center";

    for (let i = 0; i <= totalMsdTicks; i++) {
        const cmVal = i * msdCm;
        const tx = originX + cmVal * pxPerCm;
        const isCm = (i % vernState.msdPerCm === 0);
        const isHalfCm = (vernState.msdPerCm === 10 && i % 5 === 0) || (vernState.msdPerCm === 20 && i % 10 === 0);
        const tickLen = isCm ? 20 : (isHalfCm ? 14 : 9);

        vernierCtx.strokeStyle = isCm ? '#38BDF8' : '#94A3B8';
        vernierCtx.lineWidth = isCm ? 1.6 : 1;
        vernierCtx.beginPath();
        vernierCtx.moveTo(tx, beamY + beamH);
        vernierCtx.lineTo(tx, beamY + beamH - tickLen);
        vernierCtx.stroke();

        if (isCm) {
            vernierCtx.fillText(`${Math.round(cmVal)}`, tx, beamY + 18);
        }
    }

    // 2. Depth Blade extending out the right end of the Main Bar
    const depthBladeLenPx = jawOpenPx;
    if (depthBladeLenPx > 1) {
        vernierCtx.fillStyle = '#94A3B8';
        vernierCtx.fillRect(barRightX, beamY + beamH / 2 - 4, depthBladeLenPx, 8);
        vernierCtx.strokeStyle = '#CBD5E1';
        vernierCtx.strokeRect(barRightX, beamY + beamH / 2 - 4, depthBladeLenPx, 8);
    }

    // 3. Movable Vernier Carriage & Jaws
    const jawX = originX + jawOpenPx;
    const vernStartX = originX + observedCm * pxPerCm;
    const vernSpanCm = (vernState.vsdCount - 1) * msdCm;
    const vernSpanPx = vernSpanCm * pxPerCm;

    vernierCtx.fillStyle = 'rgba(245, 158, 11, 0.16)';
    vernierCtx.strokeStyle = '#F59E0B';
    vernierCtx.lineWidth = 1.6;

    // Movable Upper Internal Jaw (inner edge at jawX)
    vernierCtx.beginPath();
    vernierCtx.moveTo(jawX, beamY);
    vernierCtx.lineTo(jawX, beamY - 46);
    vernierCtx.lineTo(jawX + 18, beamY - 26);
    vernierCtx.lineTo(jawX + 24, beamY);
    vernierCtx.closePath();
    vernierCtx.fill();
    vernierCtx.stroke();

    // Movable Lower External Jaw (inner face at jawX)
    vernierCtx.beginPath();
    vernierCtx.moveTo(jawX, beamY + beamH);
    vernierCtx.lineTo(jawX + 26, beamY + beamH);
    vernierCtx.lineTo(jawX + 22, beamY + beamH + 66);
    vernierCtx.lineTo(jawX, beamY + beamH + 92);
    vernierCtx.closePath();
    vernierCtx.fill();
    vernierCtx.stroke();

    // Vernier Scale Plate
    const vPlateY = beamY + beamH + 1;
    const vPlateH = 38;
    vernierCtx.fillStyle = '#1E293B';
    vernierCtx.fillRect(vernStartX - 6, vPlateY, vernSpanPx + 18, vPlateH);
    vernierCtx.strokeRect(vernStartX - 6, vPlateY, vernSpanPx + 18, vPlateH);

    // Vernier Scale Ticks
    const labelStep = vernState.vsdCount === 10 ? 5 : (vernState.vsdCount === 20 ? 5 : 10);
    for (let v = 0; v <= vernState.vsdCount; v++) {
        const vx = vernStartX + v * (vernSpanPx / vernState.vsdCount);
        const isCoinciding = (v === vsdCoincide) || (vsdCoincide === 0 && v === vernState.vsdCount);
        const isMajor = v % labelStep === 0;

        vernierCtx.strokeStyle = isCoinciding ? '#10B981' : '#FBBF24';
        vernierCtx.lineWidth = isCoinciding ? 2.4 : 1.1;
        vernierCtx.beginPath();
        vernierCtx.moveTo(vx, vPlateY);
        vernierCtx.lineTo(vx, vPlateY + (isMajor ? 18 : 11));
        vernierCtx.stroke();

        if (isMajor) {
            vernierCtx.fillStyle = '#FDE68A';
            vernierCtx.font = "9px 'JetBrains Mono', monospace";
            vernierCtx.fillText(`${v}`, vx, vPlateY + 30);
        }
    }

    // 4. Problem Object Rendering (External Sphere/Block, Internal Hollow Ring, or Depth Beaker)
    if (vernState.problem) {
        const p = vernState.problem;
        const objPx = p.sizeCm * pxPerCm;

        if (p.snapped) {
            if (p.type === 'external') {
                p.x = originX + objPx / 2;
                p.y = beamY + beamH + 62;
            } else if (p.type === 'internal') {
                p.x = originX + objPx / 2;
                p.y = beamY - 26;
            } else if (p.type === 'depth') {
                p.x = barRightX + objPx / 2;
                p.y = beamY + beamH / 2;
            }
        }

        if (p.type === 'external') {
            // Solid Cylinder / Sphere between lower jaws
            vernierCtx.fillStyle = 'rgba(6, 182, 212, 0.32)';
            vernierCtx.strokeStyle = '#06B6D4';
            vernierCtx.lineWidth = 2;
            vernierCtx.fillRect(p.x - objPx / 2, p.y - 22, objPx, 44);
            vernierCtx.strokeRect(p.x - objPx / 2, p.y - 22, objPx, 44);
            vernierCtx.fillStyle = '#E0F2FE';
            vernierCtx.font = "10px 'JetBrains Mono', monospace";
            vernierCtx.fillText("Outer Ø", p.x, p.y + 4);
        } else if (p.type === 'internal') {
            // Hollow Ring measured by upper internal jaws
            vernierCtx.strokeStyle = '#A855F7';
            vernierCtx.lineWidth = 7;
            vernierCtx.beginPath();
            vernierCtx.ellipse(p.x, p.y, objPx / 2 + 3.5, 18, 0, 0, Math.PI * 2);
            vernierCtx.stroke();
            vernierCtx.fillStyle = '#F3E8FF';
            vernierCtx.font = "10px 'JetBrains Mono', monospace";
            vernierCtx.fillText("Inner Ø", p.x, p.y - 24);
        } else if (p.type === 'depth') {
            // Hollow Beaker measured by right depth blade
            const bx = p.x - objPx / 2;
            const by = p.y - 26;
            vernierCtx.strokeStyle = '#10B981';
            vernierCtx.lineWidth = 3;
            vernierCtx.beginPath();
            vernierCtx.moveTo(bx, by);
            vernierCtx.lineTo(bx + objPx, by);
            vernierCtx.lineTo(bx + objPx, by + 52);
            vernierCtx.lineTo(bx, by + 52);
            vernierCtx.stroke();
            vernierCtx.fillStyle = '#D1FAE5';
            vernierCtx.font = "10px 'JetBrains Mono', monospace";
            vernierCtx.fillText("Depth", p.x, by - 6);
        }
    }

    vernierCtx.restore();
    vernierCtx.textAlign = "left";
}

// Pointer & Keyboard Interactions for Vernier Canvas
function setupVernierEvents() {
    if (!vernierCanvas) return;

    const getPos = (e) => {
        const rect = vernierCanvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
    };

    vernierCanvas.addEventListener('mousedown', (e) => {
        const { x, y } = getPos(e);
        const pxPerCm = 68 * vernState.zoom;
        const originX = 110;
        const jawX = originX + vernState.jawCm * pxPerCm;

        // Check if user grabbed the problem object first
        if (vernState.problem) {
            const p = vernState.problem;
            const halfW = (p.sizeCm * pxPerCm) / 2 + 16;
            if (Math.abs(x - p.x) <= halfW && Math.abs(y - p.y) <= 34) {
                vernState.draggingObject = true;
                p.snapped = false;
                refreshVernierTelemetry();
                return;
            }
        }

        // Otherwise drag the movable Vernier carriage
        if (Math.abs(x - jawX) < 120) {
            vernState.draggingVernier = true;
            vernState.dragStartX = x;
            vernState.dragStartJawCm = vernState.jawCm;
        }
    });

    window.addEventListener('mousemove', (e) => {
        if (!vernState.draggingVernier && !vernState.draggingObject) return;
        const { x, y } = getPos(e);
        const pxPerCm = 68 * vernState.zoom;
        const lc = getVernierLC();

        if (vernState.draggingObject && vernState.problem) {
            const p = vernState.problem;
            p.x = x;
            p.y = y;

            // Check snap zones (external lower jaws, internal upper jaws, right depth blade)
            const originX = 110;
            const beamY = 105;
            const beamH = 44;
            const barRightX = Math.max(vernierCanvas.width - 25, originX + 7.2 * pxPerCm);

            if (p.type === 'external' && Math.hypot(x - (originX + 60), y - (beamY + beamH + 62)) < 55) {
                p.snapped = true;
                vernState.draggingObject = false;
                if (vernState.jawCm < p.sizeCm) vernState.jawCm = p.sizeCm;
            } else if (p.type === 'internal' && Math.hypot(x - (originX + 60), y - (beamY - 26)) < 50) {
                p.snapped = true;
                vernState.draggingObject = false;
                if (vernState.jawCm < p.sizeCm) vernState.jawCm = p.sizeCm;
            } else if (p.type === 'depth' && Math.hypot(x - (barRightX + 40), y - (beamY + beamH / 2)) < 55) {
                p.snapped = true;
                vernState.draggingObject = false;
                if (vernState.jawCm < p.sizeCm) vernState.jawCm = p.sizeCm;
            }

            document.getElementById('slider-vern-val').value = vernState.jawCm.toFixed(3);
            refreshVernierTelemetry();
            drawVernier();
            return;
        }

        if (vernState.draggingVernier) {
            const deltaCm = (x - vernState.dragStartX) / pxPerCm;
            let nextCm = Math.max(0, Math.min(6.5, vernState.dragStartJawCm + deltaCm));
            nextCm = Math.round(nextCm / lc) * lc;

            if (vernState.problem && vernState.problem.snapped && nextCm < vernState.problem.sizeCm) {
                nextCm = vernState.problem.sizeCm;
            }

            vernState.jawCm = nextCm;
            document.getElementById('slider-vern-val').value = nextCm.toFixed(3);
            refreshVernierTelemetry();
            drawVernier();
        }
    });

    window.addEventListener('mouseup', () => {
        vernState.draggingVernier = false;
        vernState.draggingObject = false;
    });

    // Keyboard Arrow Keys to step by 1 LC when Vernier modal is open
    window.addEventListener('keydown', (e) => {
        const modal = document.getElementById('modal-vernier');
        if (!modal || modal.classList.contains('hidden')) return;
        if (document.activeElement?.tagName === 'INPUT') return;

        const lc = getVernierLC();
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const dir = e.key === 'ArrowRight' ? 1 : -1;
            let nextCm = Math.max(0, Math.min(6.5, +(vernState.jawCm + dir * lc).toFixed(4)));
            if (vernState.problem && vernState.problem.snapped && nextCm < vernState.problem.sizeCm) {
                nextCm = vernState.problem.sizeCm;
            }
            vernState.jawCm = nextCm;
            document.getElementById('slider-vern-val').value = nextCm.toFixed(3);
            refreshVernierTelemetry();
            drawVernier();
        }
    });
}
// ==========================================
// 5. SCREW GAUGE (MICROMETER) ENGINE (LC = 0.01 mm)
// ==========================================
let screwCanvas, screwCtx;
const screwState = { trueMm: 4.82, zeroError: 0.00, hideAnswer: false };

function updateScrewParams() {
    screwState.trueMm = parseFloat(document.getElementById('slider-screw-val').value);
    screwState.zeroError = parseFloat(document.getElementById('slider-screw-ze').value);
    screwState.hideAnswer = document.getElementById('chk-screw-hide').checked;

    const observedMm = Math.max(0, +(screwState.trueMm + screwState.zeroError).toFixed(2));
    const totalHundredths = Math.round(observedMm * 100);
    // Pitch = 0.50 mm (50 hundredths per revolution)
    const halfMmSteps = Math.floor(totalHundredths / 50);
    const psrMm = halfMmSteps * 0.5;
    const csr = totalHundredths % 50;

    document.getElementById('lbl-screw-val').textContent = screwState.hideAnswer ? "HIDDEN" : screwState.trueMm.toFixed(2) + ' mm';
    document.getElementById('lbl-screw-ze').textContent = (screwState.zeroError > 0 ? '+' : '') + screwState.zeroError.toFixed(2) + ' mm';

    document.getElementById('screw-psr').textContent = screwState.hideAnswer ? "???" : psrMm.toFixed(2) + ' mm';
    document.getElementById('screw-csr').textContent = screwState.hideAnswer ? "??" : csr;
    document.getElementById('screw-obs').textContent = screwState.hideAnswer ? "???" : observedMm.toFixed(2) + ' mm';
    document.getElementById('screw-corr').textContent = screwState.hideAnswer ? "???" : screwState.trueMm.toFixed(2) + ' mm';

    drawScrew();
}

function randomizeScrew() {
    const randVal = +(0.65 + Math.random() * 10.5).toFixed(2);
    document.getElementById('slider-screw-val').value = randVal;
    updateScrewParams();
}

function drawScrew() {
    if (!screwCtx || !screwCanvas) return;
    const w = screwCanvas.width, h = screwCanvas.height;
    screwCtx.clearRect(0, 0, w, h);

    const observedMm = Math.max(0, +(screwState.trueMm + screwState.zeroError).toFixed(2));
    const totalHundredths = Math.round(observedMm * 100);
    const csr = totalHundredths % 50;

    const midY = h * 0.48;
    const anvilX = 95;
    const pxPerMm = 14;
    const spindleGapPx = screwState.trueMm * pxPerMm;

    // 1. U-Frame Left Anvil & Frame Arc
    screwCtx.strokeStyle = '#475569';
    screwCtx.lineWidth = 14;
    screwCtx.beginPath();
    screwCtx.arc(165, midY + 42, 88, Math.PI * 0.15, Math.PI * 1.05);
    screwCtx.stroke();

    // Fixed Anvil Block
    screwCtx.fillStyle = '#64748B';
    screwCtx.fillRect(anvilX - 18, midY - 14, 18, 28);

    // Test Wire/Sphere between Anvil & Spindle
    if (screwState.trueMm > 0.05) {
        const rWire = Math.max(4, (spindleGapPx / 2));
        const grad = screwCtx.createRadialGradient(anvilX + rWire - 2, midY - 2, 1, anvilX + rWire, midY, rWire);
        grad.addColorStop(0, '#F472B6');
        grad.addColorStop(1, '#BE185D');
        screwCtx.fillStyle = grad;
        screwCtx.beginPath();
        screwCtx.arc(anvilX + rWire, midY, Math.min(26, rWire), 0, Math.PI * 2);
        screwCtx.fill();
    }

    // Moving Spindle Rod
    const spindleLeftX = anvilX + spindleGapPx;
    const sleeveStartX = 275;
    screwCtx.fillStyle = '#94A3B8';
    screwCtx.fillRect(spindleLeftX, midY - 11, sleeveStartX - spindleLeftX, 22);

    // 2. Main Pitch Sleeve (0 to 13 mm)
    const sleeveW = 215;
    const sleeveH = 54;
    screwCtx.fillStyle = '#0F172A';
    screwCtx.strokeStyle = '#64748B';
    screwCtx.lineWidth = 1.5;
    screwCtx.fillRect(sleeveStartX, midY - sleeveH / 2, sleeveW, sleeveH);
    screwCtx.strokeRect(sleeveStartX, midY - sleeveH / 2, sleeveW, sleeveH);

    // Horizontal Datum Reference Line
    screwCtx.strokeStyle = '#06B6D4';
    screwCtx.lineWidth = 1.6;
    screwCtx.beginPath();
    screwCtx.moveTo(sleeveStartX, midY);
    screwCtx.lineTo(sleeveStartX + sleeveW, midY);
    screwCtx.stroke();

    // Pitch Ticks: top = whole mm, bottom = 0.5 mm half-divisions
    screwCtx.fillStyle = '#E2E8F0';
    screwCtx.font = "10px 'JetBrains Mono', monospace";
    screwCtx.textAlign = "center";

    for (let half = 0; half <= 26; half++) {
        const mmVal = half * 0.5;
        const tx = sleeveStartX + 10 + mmVal * pxPerMm;
        const isWhole = half % 2 === 0;

        screwCtx.strokeStyle = isWhole ? '#38BDF8' : '#94A3B8';
        screwCtx.lineWidth = isWhole ? 1.5 : 1;
        screwCtx.beginPath();
        if (isWhole) {
            screwCtx.moveTo(tx, midY);
            screwCtx.lineTo(tx, midY - 14);
            if ((half / 2) % 5 === 0) {
                screwCtx.fillText(`${half / 2}`, tx, midY - 17);
            }
        } else {
            screwCtx.moveTo(tx, midY);
            screwCtx.lineTo(tx, midY + 12);
        }
        screwCtx.stroke();
    }

    // 3. Rotating Thimble Drum (positioned at observedMm along sleeve)
    const thimbleEdgeX = sleeveStartX + 10 + observedMm * pxPerMm;
    const thimbleW = 135;
    const thimbleH = 88;

    const drumGrad = screwCtx.createLinearGradient(0, midY - thimbleH / 2, 0, midY + thimbleH / 2);
    drumGrad.addColorStop(0, '#1E293B');
    drumGrad.addColorStop(0.5, '#334155');
    drumGrad.addColorStop(1, '#0F172A');

    screwCtx.fillStyle = drumGrad;
    screwCtx.strokeStyle = '#EC4899';
    screwCtx.lineWidth = 1.8;
    screwCtx.fillRect(thimbleEdgeX, midY - thimbleH / 2, thimbleW, thimbleH);
    screwCtx.strokeRect(thimbleEdgeX, midY - thimbleH / 2, thimbleW, thimbleH);

    // Circular Scale Divisions visible around datum line (csr - 8 to csr + 8)
    for (let offset = -8; offset <= 8; offset++) {
        const divNum = (csr + offset + 50) % 50;
        const dy = -offset * 4.8; // higher numbers rotate upward
        const ty = midY + dy;
        const isDatumMatch = offset === 0;
        const isMajor = divNum % 5 === 0;

        screwCtx.strokeStyle = isDatumMatch ? '#10B981' : (isMajor ? '#F472B6' : '#CBD5E1');
        screwCtx.lineWidth = isDatumMatch ? 2.4 : 1.2;
        const tickW = isMajor ? 22 : 13;

        screwCtx.beginPath();
        screwCtx.moveTo(thimbleEdgeX, ty);
        screwCtx.lineTo(thimbleEdgeX + tickW, ty);
        screwCtx.stroke();

        if (isMajor || isDatumMatch) {
            screwCtx.fillStyle = isDatumMatch ? '#10B981' : '#FCE7F3';
            screwCtx.font = isDatumMatch ? "bold 11px 'JetBrains Mono', monospace" : "10px 'JetBrains Mono', monospace";
            screwCtx.textAlign = "left";
            screwCtx.fillText(`${divNum}`, thimbleEdgeX + 26, ty + 3.5);
        }
    }

    // Ratchet Knob on Far Right
    screwCtx.fillStyle = '#475569';
    screwCtx.fillRect(thimbleEdgeX + thimbleW, midY - 22, 34, 44);
    screwCtx.strokeStyle = '#94A3B8';
    screwCtx.strokeRect(thimbleEdgeX + thimbleW, midY - 22, 34, 44);

    // Top helper note
    screwCtx.fillStyle = '#94A3B8';
    screwCtx.font = "11px 'JetBrains Mono', monospace";
    screwCtx.textAlign = "left";
    screwCtx.fillText(`Datum Line Aligns with Circular Division: ${csr}`, 24, 26);
}

// ==========================================
// UNIFIED ANIMATION LOOP & BOOTSTRAP
// ==========================================
// ==========================================
// UNIFIED ANIMATION LOOP & BOOTSTRAP
// ==========================================
window.onload = function() {
    projCanvas = document.getElementById('projectileCanvas');
    projCtx = projCanvas?.getContext('2d');

    inclineCanvas = document.getElementById('inclineCanvas');
    inclineCtx = inclineCanvas?.getContext('2d');

    collCanvas = document.getElementById('collisionCanvas');
    collCtx = collCanvas?.getContext('2d');

    vernierCanvas = document.getElementById('vernierCanvas');
    vernierCtx = vernierCanvas?.getContext('2d');

    screwCanvas = document.getElementById('screwCanvas');
    screwCtx = screwCanvas?.getContext('2d');

    updateProjectileParams();
    updateInclineParams();
    updateCollisionParams();
    
    // Initialize the upgraded Vernier Caliper controls & drag/arrow-key listeners
    setupVernierEvents();
    updateVernierConfig();
    
    updateScrewParams();

    requestAnimationFrame(mechanicsLoop);
};

let lastTimestamp = 0;
function mechanicsLoop(ts) {
    const dt = Math.min(0.05, (ts - lastTimestamp) / 1000 || 0.016);
    lastTimestamp = ts;

    // 1. Update Projectile
    if (projState.isPlaying) {
        projState.t += dt;
        drawProjectile();
    }

    // 2. Update Inclined Plane
    if (incState.isPlaying && incState.isSliding) {
        incState.v += incState.a * dt * 15;
        incState.s += incState.v * dt;
        drawIncline();
    }

    // 3. Update 1D Collision
    if (collState.isPlaying) {
        const pxScale = 35;
        collState.x1 += collState.v1 * pxScale * dt;
        collState.x2 += collState.v2 * pxScale * dt;

        const w1 = 44 + collState.m1 * 4;
        const w2 = 44 + collState.m2 * 4;

        if (!collState.hasCollided && (collState.x1 + w1 / 2 >= collState.x2 - w2 / 2)) {
            collState.hasCollided = true;
            const m1 = collState.m1, m2 = collState.m2;
            const u1 = collState.v1, u2 = collState.v2;
            const e = collState.e;

            collState.v1 = (m1 * u1 + m2 * u2 - m2 * e * (u1 - u2)) / (m1 + m2);
            collState.v2 = (m1 * u1 + m2 * u2 + m1 * e * (u1 - u2)) / (m1 + m2);
        }

        const w = collCanvas?.width || 700;
        if (collState.x1 < 30 || collState.x2 > w - 30) {
            collState.isPlaying = false;
            const btn = document.getElementById('btn-play-coll');
            if (btn) btn.textContent = "Reset to Replay";
        }

        drawCollision();
    }

    requestAnimationFrame(mechanicsLoop);
}
