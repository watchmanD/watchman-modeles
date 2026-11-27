// Génère les modèles d'affiches (PSD à calques + aperçu + modele.json)
// Usage : node build.js <dossier_sortie>
const fs = require('fs');
const path = require('path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
initializeCanvas((w, h) => createCanvas(w, h));
// Usage : node build.js series/AAAA-MM-JJ-x.js [--remplacer]
const fichierSerie = process.argv[2];
if (!fichierSerie) { console.error('Usage : node build.js series/AAAA-MM-JJ-x.js [--remplacer]'); process.exit(1); }
const TEMPLATES = require(path.resolve(fichierSerie));
const SERIE = path.basename(fichierSerie, '.js');
const AJOUTE = SERIE.slice(0, 10);
const REMPLACER = process.argv.includes('--remplacer');

const W = 1080, H = 1350;
const NM = path.join(__dirname, 'node_modules/@expo-google-fonts');
const FONTS = {
  impact:   { ps: 'Impact',          file: 'anton/400Regular/Anton_400Regular.ttf', fam: 'Anton' },
  black:    { ps: 'Arial-Black',     file: 'archivo-black/400Regular/ArchivoBlack_400Regular.ttf', fam: 'Archivo Black' },
  serif:    { ps: 'Georgia-Bold',    file: 'gelasio/700Bold/Gelasio_700Bold.ttf', fam: 'GelasioB' },
  serifi:   { ps: 'Georgia-Italic',  file: 'gelasio/400Regular_Italic/Gelasio_400Regular_Italic.ttf', fam: 'GelasioI' },
  script:   { ps: 'BrushScriptMT',   file: 'yesteryear/400Regular/Yesteryear_400Regular.ttf', fam: 'Yesteryear' },
  bold:     { ps: 'Arial-BoldMT',    file: 'arimo/700Bold/Arimo_700Bold.ttf', fam: 'ArimoB' },
  regular:  { ps: 'ArialMT',         file: 'arimo/400Regular/Arimo_400Regular.ttf', fam: 'ArimoR' },
};
for (const f of Object.values(FONTS)) GlobalFonts.registerFromPath(path.join(NM, f.file), f.fam);

const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) });

// ---------- Effets (calques pixels neutres, se fondent sur la couleur de fond) ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const FX = {
  trame(ctx, o) {
    const pas = o.pas ?? 9; ctx.fillStyle = '#fff';
    for (let y = 0; y < H; y += pas) for (let x = (y / pas) % 2 ? pas / 2 : 0; x < W; x += pas) {
      const r = (o.r ?? 1.6) * (0.5 + 0.5 * Math.sin(x / 140 + y / 210));
      if (r > 0.3) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
  },
  reflets(ctx, o) {
    for (const r of o.liste) {
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a ?? -0.5);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r.l);
      g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.2, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.scale(1, r.e ?? 0.08); ctx.beginPath(); ctx.arc(0, 0, r.l, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const h = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.l * 0.35);
      h.addColorStop(0, 'rgba(255,255,255,0.7)'); h.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = h; ctx.fillRect(0, 0, W, H);
    }
  },
  rayons(ctx, o) {
    const cx = o.x ?? W / 2, cy = o.y ?? -80, n = o.n ?? 14;
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i - (n - 1) / 2) * (o.spread ?? 0.11) + (rnd() - 0.5) * 0.04;
      const wdt = 0.025 + rnd() * 0.035, L = H * 1.3;
      const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * L, cy + Math.sin(a) * L);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - wdt) * L, cy + Math.sin(a - wdt) * L);
      ctx.lineTo(cx + Math.cos(a + wdt) * L, cy + Math.sin(a + wdt) * L); ctx.fill();
    }
  },
  halo(ctx, o) {
    const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
    g.addColorStop(0, `rgba(255,255,255,${o.a ?? 0.9})`); g.addColorStop(0.35, `rgba(255,255,255,${(o.a ?? 0.9) * 0.35})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
  vignette(ctx, o) {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.85);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${o.a ?? 0.85})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
  degradeBas(ctx, o) {
    const g = ctx.createLinearGradient(0, o.from ?? H * 0.5, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${o.a ?? 0.8})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
  bokeh(ctx, o) {
    for (let i = 0; i < (o.n ?? 40); i++) {
      const x = rnd() * W, y = (o.y0 ?? 0) + rnd() * ((o.y1 ?? H) - (o.y0 ?? 0)), r = 8 + rnd() * (o.rmax ?? 45);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.15 + rnd() * 0.35;
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.7, `rgba(255,255,255,${a * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  },
  projecteurs(ctx, o) {
    for (const p of o.sources) {
      const g = ctx.createLinearGradient(p.x, 0, p.tx, H);
      g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(p.x - 12, -10); ctx.lineTo(p.x + 12, -10);
      ctx.lineTo(p.tx + p.w, H); ctx.lineTo(p.tx - p.w, H); ctx.fill();
    }
  },
  fumee(ctx, o) {
    for (let i = 0; i < (o.n ?? 26); i++) {
      const x = rnd() * W, y = (o.y0 ?? H * 0.55) + rnd() * ((o.y1 ?? H) - (o.y0 ?? H * 0.55)), r = 120 + rnd() * 220;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.06 + rnd() * 0.08})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  },
  grain(ctx, o) {
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = rnd() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    ctx.putImageData(img, 0, 0);
  },
  etincelles(ctx, o) {
    for (let i = 0; i < (o.n ?? 60); i++) {
      const x = rnd() * W, y = (o.y0 ?? 0) + rnd() * ((o.y1 ?? H) - (o.y0 ?? 0)), r = 1 + rnd() * 3;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  },
};

// silhouettes d'exemple (aperçu seulement, masquées à la création)
function buste(x, cx, bas, h, rim) {
  const tete = h * 0.17, cy = bas - h * 0.62;
  const g = x.createLinearGradient(0, cy - tete, 0, bas);
  g.addColorStop(0, '#3a3a40'); g.addColorStop(1, '#141418');
  x.fillStyle = g; x.strokeStyle = `rgba(${rim.r},${rim.g},${rim.b},0.8)`; x.lineWidth = Math.max(2, h * 0.008);
  x.beginPath();
  x.moveTo(cx - h * 0.42, bas);
  x.bezierCurveTo(cx - h * 0.42, bas - h * 0.25, cx - h * 0.3, bas - h * 0.36, cx - h * 0.1, bas - h * 0.39);
  x.lineTo(cx - h * 0.07, cy + tete * 0.9);
  x.bezierCurveTo(cx - tete * 1.25, cy + tete * 0.4, cx - tete * 1.1, cy - tete * 1.15, cx, cy - tete * 1.15);
  x.bezierCurveTo(cx + tete * 1.1, cy - tete * 1.15, cx + tete * 1.25, cy + tete * 0.4, cx + h * 0.07, cy + tete * 0.9);
  x.lineTo(cx + h * 0.1, bas - h * 0.39);
  x.bezierCurveTo(cx + h * 0.3, bas - h * 0.36, cx + h * 0.42, bas - h * 0.25, cx + h * 0.42, bas);
  x.closePath(); x.fill(); x.stroke();
}
function silhouettes(x, f, n, rim) {
  x.save(); x.beginPath(); x.rect(f.x, f.y, f.w, f.h); x.clip();
  x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 40;
  if (n === 1) buste(x, f.x + f.w / 2, f.y + f.h, Math.min(f.h, f.w * 1.15), rim);
  else {
    const hb = Math.min(f.h * 0.9, (f.w / n) * 2.1);
    for (let i = 1; i < n; i += 2) buste(x, f.x + (f.w * (i + 0.5)) / n, f.y + f.h * 0.8, hb * 0.88, rim);
    for (let i = 0; i < n; i += 2) buste(x, f.x + (f.w * (i + 0.5)) / n, f.y + f.h, hb, rim);
  }
  x.restore();
}

// ---------- Formes ----------
function knotsRect(x, y, w, h) {
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => ({ linked: false, points: [a, b, a, b, a, b] }));
}
function knotsEllipse(x, y, w, h) {
  const k = 0.5522847498, cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2;
  const P = (ax, ay, ix, iy, ox, oy) => ({ linked: true, points: [ix, iy, ax, ay, ox, oy] });
  return [
    P(cx, y, cx - rx * k, y, cx + rx * k, y),
    P(x + w, cy, x + w, cy - ry * k, x + w, cy + ry * k),
    P(cx, y + h, cx + rx * k, y + h, cx - rx * k, y + h),
    P(x, cy, x, cy + ry * k, x, cy - ry * k),
  ];
}
function knotsRRect(x, y, w, h, r) {
  const k = 0.5522847498 * r, P = (ax, ay, ix, iy, ox, oy) => ({ linked: true, points: [ix, iy, ax, ay, ox, oy] });
  return [
    P(x + r, y, x + r - k, y, x + r, y), P(x + w - r, y, x + w - r, y, x + w - r + k, y),
    P(x + w, y + r, x + w, y + r - k, x + w, y + r), P(x + w, y + h - r, x + w, y + h - r, x + w, y + h - r + k),
    P(x + w - r, y + h, x + w - r + k, y + h, x + w - r, y + h), P(x + r, y + h, x + r, y + h, x + r - k, y + h),
    P(x, y + h - r, x, y + h - r + k, x, y + h - r), P(x, y + r, x, y + r, x, y + r - k),
  ];
}
function knotsPath(f) {
  // f.start [x,y], f.curves [[c1x,c1y,c2x,c2y,x,y]...] ; chemin fermé (le dernier point revient au départ)
  const pts = [f.start].concat(f.curves.map((c) => [c[4], c[5]]));
  const n = f.curves.length; const knots = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const inC = f.curves[(i - 1 + n) % n]; const outC = f.curves[i];
    knots.push({ linked: false, points: [inC[2], inC[3], a[0], a[1], outC[0], outC[1]] });
  }
  return knots;
}
function knotsForme(f) {
  if (f.type === 'ellipse') return knotsEllipse(f.x, f.y, f.w, f.h);
  if (f.type === 'rrect') return knotsRRect(f.x, f.y, f.w, f.h, f.r);
  if (f.type === 'path') return knotsPath(f);
  return knotsRect(f.x, f.y, f.w, f.h);
}
function tracerForme(ctx, s) {
  ctx.beginPath();
  if (!s) { ctx.rect(0, 0, W, H); return; }
  if (s.type === 'ellipse') ctx.ellipse(s.x + s.w / 2, s.y + s.h / 2, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
  else if (s.type === 'rrect') ctx.roundRect(s.x, s.y, s.w, s.h, s.r);
  else if (s.type === 'path') { ctx.moveTo(s.start[0], s.start[1]); for (const c of s.curves) ctx.bezierCurveTo(...c); ctx.closePath(); }
  else ctx.rect(s.x, s.y, s.w, s.h);
}

// ---------- Texte ----------
function police(f, size) { return `${size}px "${FONTS[f].fam}"`; }
function mesure(ctx, t) {
  ctx.font = police(t.font, t.size); ctx.letterSpacing = `${t.track || 0}px`;
  const lignes = t.text.split('\n');
  const m = lignes.map((l) => ctx.measureText(l));
  return { w: Math.max(...m.map((x) => x.width)), asc: m[0].actualBoundingBoxAscent, desc: m[m.length - 1].actualBoundingBoxDescent, lignes };
}
function ajusterTaille(ctx, t) {
  const maxW = t.w ?? W - 120;
  while (mesure(ctx, t).w > maxW && t.size > 10) t.size = Math.floor(t.size * 0.97);
}

// ---------- Construction ----------
function construire(tpl, dossier) {
  const pal = tpl.palettes[0];
  const col = (c) => hex(pal[c] ?? c);
  const calques = []; // ordre bas → haut
  const composite = createCanvas(W, H), cctx = composite.getContext('2d');
  const champsCalques = new Set();

  const ajouterRaster = (L, dessin, extra = {}) => {
    const c = createCanvas(W, H), x = c.getContext('2d');
    dessin(x);
    const id = x.getImageData(0, 0, W, H);
    const op = extra.opacity ?? 1, mode = extra.blendMode ?? 'normal';
    if (!extra.hidden) {
      cctx.save(); cctx.globalAlpha = op;
      cctx.globalCompositeOperation = { normal: 'source-over', screen: 'screen', multiply: 'multiply', overlay: 'overlay', 'soft light': 'soft-light' }[mode];
      cctx.drawImage(c, 0, 0); cctx.restore();
    }
    calques.push({ name: L, top: 0, left: 0, bottom: H, right: W, imageData: { width: W, height: H, data: new Uint8ClampedArray(id.data) }, ...extra });
  };

  for (const L of tpl.calques) {
    if (L.k === 'fond' || L.k === 'forme' || L.k === 'zone') {
      const forme = L.k === 'fond' ? null : L.forme;
      const couleur = col(L.role);
      const extra = { hidden: !!L.cache, opacity: L.opacity ?? 1, blendMode: L.blend ?? 'normal', vectorFill: { type: 'color', color: couleur } };
      if (forme) extra.vectorMask = { paths: [{ open: false, fillRule: 'non-zero', knots: knotsForme(forme) }] };
      ajouterRaster(L.nom, (x) => { x.fillStyle = `rgb(${couleur.r},${couleur.g},${couleur.b})`; tracerForme(x, forme); x.fill(); }, extra);
      if (L.k === 'zone' && L.foule) {
        const f = forme, rim = col('texte2');
        ajouterRaster(`EXEMPLE_${L.nom}`, (x) => {
          const g = x.createLinearGradient(0, f.y, 0, f.y + f.h); g.addColorStop(0, '#4a4a52'); g.addColorStop(1, '#1c1c22');
          x.fillStyle = g; x.fillRect(f.x, f.y, f.w, f.h);
          silhouettes(x, f, L.foule, rim);
        });
      }
      if (L.k === 'zone' && L.silhouette && !L.cache) {
        // silhouette uniquement sur l'aperçu (indique où va la photo)
        const f = forme; cctx.save(); tracerForme(cctx, f); cctx.clip();
        cctx.fillStyle = 'rgba(255,255,255,0.22)';
        cctx.beginPath(); cctx.arc(f.x + f.w / 2, f.y + f.h * 0.4, f.w * 0.19, 0, Math.PI * 2); cctx.fill();
        cctx.beginPath(); cctx.ellipse(f.x + f.w / 2, f.y + f.h * 0.98, f.w * 0.36, f.h * 0.36, 0, 0, Math.PI * 2); cctx.fill();
        cctx.restore();
      }
    } else if (L.k === 'lueur') {
      const couleur = col(L.role);
      const mc = createCanvas(W, H), mx = mc.getContext('2d');
      mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
      const m = L.masque;
      const g = m.type === 'lineaire' ? mx.createLinearGradient(m.x0, m.y0, m.x1, m.y1) : mx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, '#fff'); if (m.milieu) g.addColorStop(m.milieu, '#fff'); g.addColorStop(1, '#000');
      mx.fillStyle = g; mx.fillRect(0, 0, W, H);
      const md = mx.getImageData(0, 0, W, H).data;
      ajouterRaster(L.nom, (x) => {
        const id = x.createImageData(W, H);
        for (let i = 0; i < md.length; i += 4) { id.data[i] = couleur.r; id.data[i + 1] = couleur.g; id.data[i + 2] = couleur.b; id.data[i + 3] = md[i]; }
        x.putImageData(id, 0, 0);
      }, { opacity: L.opacity ?? 1, blendMode: L.blend ?? 'normal', vectorFill: { type: 'color', color: couleur },
           mask: { top: 0, left: 0, bottom: H, right: W, defaultColor: 0, imageData: (() => { const a = new Uint8ClampedArray(md.length); for (let i = 0; i < md.length; i += 4) { a[i] = a[i + 1] = a[i + 2] = md[i]; a[i + 3] = 255; } return { width: W, height: H, data: a }; })() } });
      // le calque lui-même est un remplissage plein : ses pixels sont pleins, le masque fait le dégradé
      const dernier = calques[calques.length - 1];
      const plein = new Uint8ClampedArray(W * H * 4);
      for (let i = 0; i < plein.length; i += 4) { plein[i] = couleur.r; plein[i + 1] = couleur.g; plein[i + 2] = couleur.b; plein[i + 3] = 255; }
      dernier.imageData = { width: W, height: H, data: plein };
    } else if (L.k === 'decoupe') {
      const f = L.forme;
      calques.push({ name: L.nom, hidden: true, top: 0, left: 0, bottom: H, right: W, vectorFill: { type: 'color', color: { r: 128, g: 128, b: 128 } },
        vectorMask: { paths: [{ open: false, fillRule: 'non-zero', knots: knotsRect(f.x, f.y, f.w, f.h) }] }, imageData: { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) } });
      const rim = col(L.lumiere ?? 'texte2');
      ajouterRaster(`EXEMPLE_${L.nom}`, (x) => silhouettes(x, f, L.personnes ?? 1, rim));
    } else if (L.k === 'fx') {
      seed = L.seed ?? 11;
      ajouterRaster(L.nom, (x) => FX[L.fx](x, L.o || {}), { blendMode: L.blend ?? 'screen', opacity: L.opacity ?? 1 });
    } else if (L.k === 'texte') {
      const t = { ...L };
      const m0 = createCanvas(10, 10).getContext('2d');
      ajusterTaille(m0, t);
      const m = mesure(m0, t);
      const align = t.align ?? 'center';
      const couleur = col(t.role);
      const lead = t.size * (t.lead ?? 1.05);
      ajouterRaster(t.nom, (x) => {
        x.font = police(t.font, t.size); x.letterSpacing = `${t.track || 0}px`; x.textAlign = align; x.textBaseline = 'alphabetic';
        x.fillStyle = `rgb(${couleur.r},${couleur.g},${couleur.b})`;
        if (t.ombre) { x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 30; x.shadowOffsetY = 8; }
        x.translate(t.x, t.y); if (t.italique) x.transform(1, 0, -0.21, 1, 0, 0);
        m.lignes.forEach((l, i) => x.fillText(l, 0, i * lead));
      }, {
        text: {
          text: t.text.replace(/\n/g, '\r'),
          transform: [1, 0, 0, 1, t.x, t.y],
          antiAlias: 'smooth',
          style: { font: { name: FONTS[t.font].ps }, fontSize: t.size, fauxItalic: !!t.italique, fillColor: couleur, tracking: Math.round(((t.track || 0) / t.size) * 1000), autoLeading: false, leading: lead },
          paragraphStyle: { justification: align },
        },
        effects: t.ombre ? { dropShadow: [{ enabled: true, present: true, showInDialog: true, color: { r: 0, g: 0, b: 0 }, opacity: 0.6, angle: 90, distance: { units: 'Pixels', value: 8 }, size: { units: 'Pixels', value: 30 }, blendMode: 'multiply', useGlobalLight: false }] } : undefined,
      });
      // zone (invisible) qui limite le texte : largeur w, hauteur du texte
      if (t.champ !== false) {
        const zw = t.w ?? W - 120;
        const zx = align === 'center' ? t.x - zw / 2 : align === 'right' ? t.x - zw : t.x;
        const hauteur = (m.lignes.length - 1) * lead + m.asc + m.desc;
        const zy = t.y - m.asc - (t.zoneMarge ?? 0);
        calques.push({ name: `${t.nom}_ZONE`, hidden: true, top: 0, left: 0, bottom: H, right: W, vectorFill: { type: 'color', color: { r: 255, g: 0, b: 255 } },
          vectorMask: { paths: [{ open: false, fillRule: 'non-zero', knots: knotsRect(zx, zy, zw, hauteur + 2 * (t.zoneMarge ?? 0)) }] },
          imageData: { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) } });
      }
    }
  }

  // PSD
  const cid = cctx.getImageData(0, 0, W, H);
  const psd = { width: W, height: H, canvas: composite, children: calques };
  const buf = writePsdBuffer(psd, { invalidateTextLayers: true, trimImageData: true, generateThumbnail: true, compress: true, noBackground: true });
  fs.mkdirSync(dossier, { recursive: true });
  fs.writeFileSync(path.join(dossier, 'modele.psd'), buf);

  // Aperçu 600 px
  const ap = createCanvas(600, 750); ap.getContext('2d').drawImage(composite, 0, 0, 600, 750);
  fs.writeFileSync(path.join(dossier, 'apercu.jpg'), ap.toBuffer('image/jpeg', 88));
  fs.writeFileSync(path.join(dossier, 'apercu-grand.png'), composite.toBuffer('image/png'));

  // modele.json
  const textes = tpl.calques.filter((l) => l.k === 'texte');
  const roles = {};
  for (const l of tpl.calques) {
    if (!l.role || !(l.k === 'fond' || l.k === 'forme' || l.k === 'lueur' || l.k === 'texte' || (l.k === 'zone' && !l.cache))) continue;
    (roles[l.role] = roles[l.role] || []).push(l.nom);
  }
  const sections = [{ titre: 'Couleurs', champs: [{ id: 'palette', type: 'palette', libelle: 'Choisissez les couleurs' }] }];
  for (const s of tpl.sections) {
    sections.push({
      titre: s.titre,
      champs: s.champs.map((c) => {
        const L = tpl.calques.find((l) => l.nom === c);
        if (!L) throw new Error(`${tpl.id}: calque ${c} absent`);
        if (L.k === 'decoupe') return { id: c.toLowerCase(), type: 'image', calque: c, libelle: L.libelle, ajustement: 'contenir', ancrage: 'bas', detourer: true, masquerZone: true, masquerToujours: [`EXEMPLE_${c}`], note: 'Photo de la personne : le fond est retiré automatiquement.' };
        if (L.k === 'zone') return { id: c.toLowerCase(), type: 'image', calque: c, libelle: L.libelle, ajustement: L.ajustement ?? 'remplir', masquerSiVide: true, masquerAussi: L.masquerAussi || [], masquerToujours: L.foule ? [`EXEMPLE_${c}`] : [], marge: L.marge };
        return { id: c.toLowerCase(), type: 'texte', calque: c, cadre: `${c}_ZONE`, libelle: L.libelle, exemple: L.text.replace(/\n/g, ' '), majuscules: !!L.maj, multiligne: L.text.includes('\n'), alignement: { center: 'centre', left: 'gauche', right: 'droite' }[L.align ?? 'center'], tailleMin: Math.round(L.size * 0.35) };
      }),
    });
  }
  const json = { id: tpl.id, nom: tpl.nom, auteur: 'Watchman Studio', ajoute: AJOUTE, serie: SERIE, format: '1080 × 1350 px', psd: 'modele.psd', apercu: 'apercu.jpg',
    polices: [...new Set(textes.map((t) => FONTS[t.font].ps))], couleurs: { roles, palettes: tpl.palettes }, sections };
  fs.writeFileSync(path.join(dossier, 'modele.json'), JSON.stringify(json, null, 2));
  return composite;
}

const RACINE = path.join(__dirname, '..');
const sortie = path.join(RACINE, 'modeles');
const ids = new Set();
for (const t of TEMPLATES) {
  if (!/^[a-z0-9-]+$/.test(t.id)) throw new Error(`id invalide : ${t.id}`);
  if (ids.has(t.id)) throw new Error(`id en double dans la série : ${t.id}`);
  ids.add(t.id);
  if (!REMPLACER && fs.existsSync(path.join(sortie, t.id))) throw new Error(`le modèle ${t.id} existe déjà (choisissez un autre id ou --remplacer)`);
}
const parLigne = 5, lignes = Math.ceil(TEMPLATES.length / parLigne);
const planche = createCanvas(300 * Math.min(parLigne, TEMPLATES.length), 375 * lignes), pctx = planche.getContext('2d');
TEMPLATES.forEach((t, i) => {
  const c = construire(t, path.join(sortie, t.id));
  fs.rmSync(path.join(sortie, t.id, 'apercu-grand.png'), { force: true });
  pctx.drawImage(c, (i % parLigne) * 300, Math.floor(i / parLigne) * 375, 300, 375);
  console.log('ok', t.id);
});
fs.mkdirSync(path.join(RACINE, 'apercus'), { recursive: true });
fs.writeFileSync(path.join(RACINE, 'apercus', `${SERIE}.png`), planche.toBuffer('image/png'));
console.log('planche :', `apercus/${SERIE}.png`);
require('./catalogue');
