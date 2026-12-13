/* A simulated ultrasound screen drawn on a canvas: sector fan, speckle, an organ that moves with the probe.
   It is an illustration, not a real image. Used as a texture on the 3D monitors and in the HTML overlay. */
export function createUltrasound(W = 512, H = 384) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    // speckle noise tile
    const noise = document.createElement('canvas');
    noise.width = noise.height = 256;
    const ng = noise.getContext('2d'), img = ng.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.pow(Math.random(), 2.4) * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    ng.putImageData(img, 0, 0);
    const cx = W / 2, top = 34, R = H - 46, half = 0.62;

    function fan() {
        g.beginPath();
        g.moveTo(cx - 22, top);
        g.arc(cx, top - 30, R + 30, Math.PI / 2 + half, Math.PI / 2 - half, true);
        g.lineTo(cx + 22, top);
        g.closePath();
    }

    /** t: time (s); dir: {theta, phi} probe direction (rad); live: link up */
    function draw(t, dir = { theta: 0.4, phi: 0 }, live = true, label = 'OTELO 1 · REMOTE') {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        g.save();
        fan(); g.clip();
        if (live) {
            g.globalAlpha = 0.9;
            const ox = (t * 37) % 256, oy = (t * 23) % 256;
            for (let x = -256; x < W + 256; x += 256) for (let y = -256; y < H + 256; y += 256) g.drawImage(noise, x + ox, y + oy);
            g.globalAlpha = 1;
            // depth attenuation
            const att = g.createLinearGradient(0, top, 0, H);
            att.addColorStop(0, 'rgba(0,0,0,0.05)'); att.addColorStop(1, 'rgba(0,0,0,0.72)');
            g.fillStyle = att; g.fillRect(0, 0, W, H);
            // skin + fat layers
            g.fillStyle = 'rgba(235,235,235,0.75)'; g.fillRect(0, top, W, 6);
            g.fillStyle = 'rgba(180,180,180,0.25)'; g.fillRect(0, top + 18, W, 4);
            // organ (liver-like) and a dark vessel, displaced by the probe direction
            const sx = Math.sin(dir.phi) * dir.theta * 160, sy = Math.cos(dir.phi) * dir.theta * 40;
            const breathe = Math.sin(t * 1.3) * 6;
            g.save();
            g.translate(cx + sx, top + 170 + sy + breathe);
            g.rotate(-0.25 + dir.theta * 0.3);
            g.fillStyle = 'rgba(120,120,120,0.45)';
            g.beginPath(); g.ellipse(0, 0, 150, 85, 0, 0, Math.PI * 2); g.fill();
            g.strokeStyle = 'rgba(240,240,240,0.7)'; g.lineWidth = 3;
            g.beginPath(); g.ellipse(0, 0, 150, 85, 0, 0, Math.PI * 2); g.stroke();
            g.fillStyle = 'rgba(0,0,0,0.85)';
            g.beginPath(); g.ellipse(40, 20, 34, 22, 0.3, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.ellipse(-60, -10, 12, 10, 0, 0, Math.PI * 2); g.fill();
            g.restore();
        } else {
            g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
        }
        g.restore();
        // frame, scale and labels
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1; fan(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '600 13px "JetBrains Mono Variable", monospace';
        g.fillText(label, 12, 20);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '11px "JetBrains Mono Variable", monospace';
        g.fillText('3.5 MHz  ·  G 62  ·  D 16 cm', 12, H - 12);
        g.fillText(live ? 'SIMULATED' : 'NO SIGNAL', W - 100, 20);
        for (let k = 0; k <= 8; k++) { const y = top + k * (R - 10) / 8; g.fillRect(W - 20, y, k % 2 ? 4 : 8, 1.5); }
        if (live) { g.fillStyle = '#2ee6a6'; g.beginPath(); g.arc(W - 112, 16, 4, 0, Math.PI * 2); g.fill(); }
    }
    return { canvas, draw, W, H };
}
