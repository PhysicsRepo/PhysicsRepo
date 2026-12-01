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
// 4. VERNIER CALIPER ENGINE (LC = 0.01 cm)
// ==========================================
let vernierCanvas, vernierCtx;
const vernState = { trueCm: 2.46, zeroError: 0.00, hideAnswer: false };

function updateVernierParams() {
    vernState.trueCm = parseFloat(document.getElementById('slider-vern-val').value);
    vernState.zeroError = parseFloat(document.getElementById('slider-vern-ze').value);
    vernState.hideAnswer = document.getElementById('chk-vern-hide').checked;

    const observedCm = Math.max(0, +(vernState.trueCm + vernState.zeroError).toFixed(2));
    const totalHundredths = Math.round(observedCm * 100);
    const msrTenths = Math.floor(totalHundredths / 10);
    const msrCm = msrTenths / 10;
    const vsd = totalHundredths % 10;

    document.getElementById('lbl-vern-val').textContent = vernState.hideAnswer ? "HIDDEN" : vernState.trueCm.toFixed(2) + ' cm';
    document.getElementById('lbl-vern-ze').textContent = (vernState.zeroError > 0 ? '+' : '') + vernState.zeroError.toFixed(2) + ' cm';

    document.getElementById('vern-msr').textContent = vernState.hideAnswer ? "???" : msrCm.toFixed(2) + ' cm';
    document.getElementById('vern-vsd').textContent = vernState.hideAnswer ? "??" : vsd;
    document.getElementById('vern-obs').textContent = vernState.hideAnswer ? "???" : observedCm.toFixed(2) + ' cm';
    document.getElementById('vern-corr').textContent = vernState.hideAnswer ? "???" : vernState.trueCm.toFixed(2) + ' cm';

    drawVernier();
}

function randomizeVernier() {
    const randVal = +(0.45 + Math.random() * 4.8).toFixed(2);
    document.getElementById('slider-vern-val').value = randVal;
    updateVernierParams();
}

function drawVernier() {
    if (!vernierCtx || !vernierCanvas) return;
    const w = vernierCanvas.width, h = vernierCanvas.height;
    vernierCtx.clearRect(0, 0, w, h);

    const observedCm = Math.max(0, +(vernState.trueCm + vernState.zeroError).toFixed(2));
    const totalHundredths = Math.round(observedCm * 100);
    const vsdCoincide = totalHundredths % 10;

    const pxPerCm = 62;
    const originX = 115;
    const beamY = 82;
    const beamH = 44;
    const jawOpenPx = vernState.trueCm * pxPerCm;

    // 1. Fixed Main Beam & Fixed Left Jaw
    vernierCtx.fillStyle = '#1E293B';
    vernierCtx.strokeStyle = '#64748B';
    vernierCtx.lineWidth = 1.5;

    // Fixed upper & lower jaws
    vernierCtx.beginPath();
    vernierCtx.moveTo(originX - 28, beamY - 34);
    vernierCtx.lineTo(originX, beamY - 22);
    vernierCtx.lineTo(originX, beamY + beamH + 85);
    vernierCtx.lineTo(originX - 24, beamY + beamH + 62);
    vernierCtx.lineTo(originX - 28, beamY + beamH);
    vernierCtx.closePath();
    vernierCtx.fill();
    vernierCtx.stroke();

    // Main horizontal ruler bar
    vernierCtx.fillStyle = '#0F172A';
    vernierCtx.fillRect(originX, beamY, w - originX - 20, beamH);
    vernierCtx.strokeRect(originX, beamY, w - originX - 20, beamH);

    // Main Scale graduations (0.1 cm ticks)
    const maxCm = Math.floor((w - originX - 35) / pxPerCm);
    vernierCtx.fillStyle = '#E2E8F0';
    vernierCtx.font = "11px 'JetBrains Mono', monospace";
    vernierCtx.textAlign = "center";

    for (let mm = 0; mm <= maxCm * 10; mm++) {
        const tx = originX + (mm / 10) * pxPerCm;
        const isCm = mm % 10 === 0;
        const isHalf = mm % 5 === 0;
        const tickLen = isCm ? 18 : (isHalf ? 13 : 8);

        vernierCtx.strokeStyle = isCm ? '#38BDF8' : '#94A3B8';
        vernierCtx.lineWidth = isCm ? 1.6 : 1;
        vernierCtx.beginPath();
        vernierCtx.moveTo(tx, beamY + beamH);
        vernierCtx.lineTo(tx, beamY + beamH - tickLen);
        vernierCtx.stroke();

        if (isCm) {
            vernierCtx.fillText(`${mm / 10}`, tx, beamY + 18);
        }
    }

    // 2. Test Object between Lower Jaws
    if (vernState.trueCm > 0.02) {
        const objY = beamY + beamH + 18;
        const objH = 52;
        const grad = vernierCtx.createLinearGradient(originX, objY, originX + jawOpenPx, objY);
        grad.addColorStop(0, '#0284C7');
        grad.addColorStop(0.5, '#38BDF8');
        grad.addColorStop(1, '#0369A1');
        vernierCtx.fillStyle = grad;
        vernierCtx.fillRect(originX, objY, jawOpenPx, objH);
        vernierCtx.strokeStyle = '#BAE6FD';
        vernierCtx.strokeRect(originX, objY, jawOpenPx, objH);
    }

    // 3. Sliding Vernier Carriage (positioned by observedCm so scale aligns accurately)
    const vernStartX = originX + observedCm * pxPerCm;
    const vernSpanPx = 0.9 * pxPerCm; // 10 Vernier divisions = 9 Main Scale divisions (0.9 cm)

    vernierCtx.fillStyle = 'rgba(245, 158, 11, 0.16)';
    vernierCtx.strokeStyle = '#F59E0B';
    vernierCtx.lineWidth = 1.6;

    // Sliding jaw attached to true jawOpenPx
    const jawX = originX + jawOpenPx;
    vernierCtx.beginPath();
    vernierCtx.moveTo(jawX, beamY - 22);
    vernierCtx.lineTo(jawX + 26, beamY - 34);
    vernierCtx.lineTo(jawX + 26, beamY + beamH + 62);
    vernierCtx.lineTo(jawX, beamY + beamH + 85);
    vernierCtx.closePath();
    vernierCtx.fill();
    vernierCtx.stroke();

    // Vernier Scale Plate below Main Scale
    const vPlateY = beamY + beamH + 1;
    const vPlateH = 34;
    vernierCtx.fillStyle = '#1E293B';
    vernierCtx.fillRect(vernStartX - 6, vPlateY, vernSpanPx + 18, vPlateH);
    vernierCtx.strokeRect(vernStartX - 6, vPlateY, vernSpanPx + 18, vPlateH);

    // 10 Vernier Ticks
    for (let v = 0; v <= 10; v++) {
        const vx = vernStartX + v * (vernSpanPx / 10);
        const isCoinciding = (v === vsdCoincide) || (vsdCoincide === 0 && v === 10);
        vernierCtx.strokeStyle = isCoinciding ? '#10B981' : '#FBBF24';
        vernierCtx.lineWidth = isCoinciding ? 2.4 : 1.2;
        vernierCtx.beginPath();
        vernierCtx.moveTo(vx, vPlateY);
        vernierCtx.lineTo(vx, vPlateY + (v % 5 === 0 ? 16 : 11));
        vernierCtx.stroke();

        if (v === 0 || v === 5 || v === 10) {
            vernierCtx.fillStyle = '#FDE68A';
            vernierCtx.font = "9px 'JetBrains Mono', monospace";
            vernierCtx.fillText(`${v}`, vx, vPlateY + 27);
        }
    }

    // 4. Zoomed Loupe Box at Bottom Right showing exact alignment
    const zoomX = w - 260, zoomY = h - 102, zoomW = 240, zoomH = 88;
    vernierCtx.fillStyle = '#0B1120';
    vernierCtx.strokeStyle = '#334155';
    vernierCtx.lineWidth = 1.5;
    vernierCtx.fillRect(zoomX, zoomY, zoomW, zoomH);
    vernierCtx.strokeRect(zoomX, zoomY, zoomW, zoomH);

    vernierCtx.fillStyle = '#94A3B8';
    vernierCtx.font = "10px 'JetBrains Mono', monospace";
    vernierCtx.textAlign = "left";
    vernierCtx.fillText(`Magnified Vernier Alignment (VSD = ${vsdCoincide})`, zoomX + 10, zoomY + 15);

    const zMidY = zoomY + 50;
    vernierCtx.strokeStyle = '#475569';
    vernierCtx.beginPath();
    vernierCtx.moveTo(zoomX + 12, zMidY);
    vernierCtx.lineTo(zoomX + zoomW - 12, zMidY);
    vernierCtx.stroke();

    // Draw zoomed Vernier divisions 0..10 and corresponding Main Scale ticks
    const zStep = 19;
    const zStart = zoomX + 24;
    for (let v = 0; v <= 10; v++) {
        const vx = zStart + v * zStep;
        const isMatch = (v === vsdCoincide) || (vsdCoincide === 0 && v === 10);
        // Vernier tick (bottom)
        vernierCtx.strokeStyle = isMatch ? '#10B981' : '#F59E0B';
        vernierCtx.lineWidth = isMatch ? 2.5 : 1.4;
        vernierCtx.beginPath();
        vernierCtx.moveTo(vx, zMidY + 2);
        vernierCtx.lineTo(vx, zMidY + 18);
        vernierCtx.stroke();

        // Main scale tick (top, shifted proportionally by 0.1 * (v - vsdCoincide))
        const mx = vx + (v - vsdCoincide) * (zStep * 0.11);
        vernierCtx.strokeStyle = isMatch ? '#10B981' : '#38BDF8';
        vernierCtx.beginPath();
        vernierCtx.moveTo(mx, zMidY - 2);
        vernierCtx.lineTo(mx, zMidY - 18);
        vernierCtx.stroke();

        vernierCtx.fillStyle = isMatch ? '#10B981' : '#94A3B8';
        vernierCtx.font = "9px 'JetBrains Mono', monospace";
        vernierCtx.textAlign = "center";
        vernierCtx.fillText(`${v}`, vx, zMidY + 29);
    }
    vernierCtx.textAlign = "left";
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
    updateVernierParams();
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
