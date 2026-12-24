/* global TapeLand */
/* Load land.js first. TapeAtlas.draw returns normalized positions for HTML pins. */
(function () {
  'use strict';
  const ink = '#322e29', paper = '#faf5e8', sea = '#e7e3d8';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const wrap = x => (x % 360 + 360) % 360;

  // Decode Natural Earth once. Skip geographically distant features at draw time.
  let geography;
  function decode(paths) {
    return paths.map(row => {
      let x = 0, y = 0, left = 180, top = -90, right = -180, bottom = 90;
      const points = new Float32Array(row.length);
      for (let i = 0; i < row.length; i += 2) {
        x += row[i]; y += row[i + 1];
        const u = points[i] = x / TapeLand.units;
        const v = points[i + 1] = y / TapeLand.units;
        left = Math.min(left, u); right = Math.max(right, u);
        top = Math.max(top, v); bottom = Math.min(bottom, v);
      }
      return { points, left, right, top, bottom };
    });
  }

  // 最大的经度空隙留在图外。东京和旧金山之间不会隔着整张地图。
  function frame(points, w, h) {
    const lons = points.map(p => wrap(p.lon)).sort((a, b) => a - b);
    let start = 0, gap = -1;
    for (let i = 0; i < lons.length; i++) {
      const next = i + 1 < lons.length ? lons[i + 1] : lons[0] + 360;
      if (next - lons[i] > gap) {
        start = wrap(next);
        gap = next - lons[i];
      }
    }
    const latitudes = points.map(p => p.lat);
    const min = points.length ? Math.min(...latitudes) : -90;
    const max = points.length ? Math.max(...latitudes) : 90;
    const mid = (min + max) / 2, span = 360 - gap;
    const lon = points.length ? wrap(start + span / 2 + 180) - 180 : 0;
    const cos = Math.max(.32, Math.cos(mid * Math.PI / 180));
    const single = span < .0001 && max - min < .0001;
    const sx = Math.max(w / 360, Math.min(
      w / (single ? 27 : 5), w * .72 / span, h * .68 * cos / (max - min)
    ));
    const sy = Math.max(h / 180, sx / cos);
    const dx = w / (2 * sx), dy = h / (2 * sy);
    const lat = clamp(mid, -90 + dy, 90 - dy);
    return {
      sx, sy, west: lon - dx, east: lon + dx, north: lat + dy, south: lat - dy,
      x: a => w / 2 + (a - lon) * sx, y: b => h / 2 - (b - lat) * sy,
      pin: p => ({
        x: clamp(w / 2 + (wrap(p.lon - lon + 180) - 180) * sx, 32, w - 32),
        y: clamp(h / 2 - (p.lat - lat) * sy, 32, h - 32)
      })
    };
  }

  // Separate ink and fill so the ±180° data cut never becomes a false coastline.
  function project(paths, view, closed) {
    const fill = new Path2D(), outline = new Path2D();
    for (const { points, left, right, top, bottom } of paths) {
      if (bottom > view.north || top < view.south) continue;
      if ((right - left) * view.sx < 1.1 && (top - bottom) * view.sy < 1.1) continue;
      const lo = Math.ceil((view.west - right) / 360);
      const hi = Math.floor((view.east - left) / 360);
      for (let copy = lo; copy <= hi; copy++) {
        let previous = 0, px = -Infinity, py = -Infinity;
        for (let i = 0; i < points.length; i += 2) {
          const lon = points[i], x = view.x(lon + 360 * copy), y = view.y(points[i + 1]);
          if (i + 2 < points.length && Math.abs(x - px) + Math.abs(y - py) < .68) continue;
          const seam = Math.abs(lon) > 179.99 && Math.abs(previous) > 179.99;
          if (!i || seam) outline.moveTo(x, y);
          else outline.lineTo(x, y);
          if (closed) {
            if (!i) fill.moveTo(x, y);
            else fill.lineTo(x, y);
          }
          previous = lon; px = x; py = y;
        }
        if (closed) fill.closePath();
      }
    }
    return { fill, outline };
  }

  function line(c, coords, color, width) {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    c.moveTo(coords[0], coords[1]);
    for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.stroke();
  }
  function stroke(c, path, color, width) {
    c.strokeStyle = color; c.lineWidth = width; c.stroke(path);
  }

  function coast(c, view, wide) {
    const land = project(geography.land, view, true);
    const lakes = project(geography.lakes, view, true);
    const rivers = project(geography.rivers, view, false);
    const s = wide ? .73 : 1;
    // 两道海岸套印和湖泊里的浅墨，放大时保留钢笔轮廓。
    stroke(c, land.outline, '#a1988739', 11 * s);
    stroke(c, land.outline, sea, 9 * s);
    stroke(c, land.outline, '#746b5b50', 6.4 * s);
    stroke(c, land.outline, sea, 4.6 * s);
    c.fillStyle = paper; c.fill(land.fill, 'evenodd');
    c.save();
    c.clip(land.fill, 'evenodd');
    stroke(c, rivers.outline, '#777467a0', 1.05 * s);
    c.fillStyle = sea; c.fill(lakes.fill, 'evenodd');
    stroke(c, lakes.outline, '#5c584d', 1.25 * s);
    c.restore();
    c.save(); c.translate(.65, .9);
    stroke(c, land.outline, '#36302667', 1.7 * s);
    c.restore();
    stroke(c, land.outline, ink, 1.95 * s);
    return land.fill;
  }

  // 小插画只落在远离图钉和红线的留白处。云朵在岸上，帆船在海里。
  function sketches(c, w, h, land, pins) {
    const candidates = [[.80,.80], [.17,.78], [.67,.25], [.33,.71], [.22,.22], [.66,.75], [.36,.30]];
    const scale = c.getTransform().a;
    const clear = (x, y) => pins.every((p, i) => {
      const next = pins[i + 1] || p, dx = next.x - p.x, dy = next.y - p.y;
      const t = clamp(((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(p.x + t * dx - x, p.y + t * dy - y) > 88;
    });
    for (const onLand of [false, true]) {
      for (const [u, v] of candidates) {
        const x = u * w, y = v * h;
        if (!clear(x, y)) continue;
        const sample = [[0,0], [-54,0], [54,0], [0,-45], [0,45], [-45,36], [45,36], [-45,-36], [45,-36]];
        if (!sample.every(([a,b]) => c.isPointInPath(land,(x+a)*scale,(y+b)*scale,'evenodd') === onLand)) continue;
        c.save(); c.translate(x,y); c.globalAlpha = .84;
        if (onLand) {
          const cloud = new Path2D('M-40 5L-30 5Q-29 -8 -17 -6C-13 -28 16 -25 14 -7Q28 -10 30 3H38M-29 5L20 4M-18 11L37 10 M-41 10L-26 10M-9 16H15');
          stroke(c, cloud, ink, 2.2);
          stroke(c, new Path2D('M22 -24Q30 -27 32 -20Q34 -26 43 -27M35 -11Q39 -13 42 -9Q45 -14 49 -14'), ink, 2);
        } else {
          const sails = new Path2D('M-4 -28 Q-10 -4 -27 9 L-4 9 Z M2 -20L23 9L2 9Z');
          c.fillStyle = paper; c.fill(sails); stroke(c, sails, ink, 2);
          c.fillStyle = ink;
          c.fill(new Path2D('M-34 13Q0 17 36 11L23 23L-18 24Z M-2 -37L12 -33L-2 -30Z'));
          stroke(c, new Path2D('M-2 -38V16 M-32 29L18 28 M-9 33L29 32 M-42 25L-26 25'), ink, 2);
          stroke(c, new Path2D('M3 -11L16 8 M4 -4L12 8 M4 2L8 8 M-8 -7L-8 7 M-12 -1L-12 7 M-16 3L-16 7'), ink, 1.3);
        }
        c.restore();
        break;
      }
    }
  }

  function grid(c, v, w, h) {
    const choose = scale => [.1, .25, .5, 1, 2, 5, 10, 15, 20, 30, 45, 60, 90].find(n => n * scale >= 86) || 90;
    const dx = choose(v.sx), dy = choose(v.sy);
    const faint = '#443c3036', strong = '#443c309f';
    for (let a = Math.ceil(v.west / dx) * dx; a < v.east; a += dx) {
      const x = v.x(a);
      line(c, [x, 14, x, h - 14], faint, .72);
      for (const y of [14, h - 14]) line(c, [x, y - 4, x, y + 4], strong, 1.2);
    }
    for (let b = Math.ceil(v.south / dy) * dy; b < v.north; b += dy) {
      const y = v.y(b);
      line(c, [14, y, w - 14, y], faint, .72);
      for (const x of [14, w - 14]) line(c, [x - 4, y, x + 4, y], strong, 1.2);
    }
  }

  // Tiny clusters of waves. They are painted underneath the continents.
  function waves(c, w, h, random) {
    const symbol = new Path2D('M-9 0q4 5 9 0q4 5 9 0M-3 6q4 5 9 0q4 5 9 0');
    for (let i = 0; i < w * h / 4900; i++) {
      const s = .52 + random() * .58;
      c.save(); c.translate(random() * w, random() * h); c.scale(s, s);
      stroke(c, symbol, '#50473872', 1.2);
      c.restore();
    }
  }

  // Deterministic offsets keep distinct nearby cities selectable on a small case.
  function separate(pins, w, h) {
    const placed = [];
    for (const p of pins) {
      let x = p.x, y = p.y;
      for (let k = 1; k <= 200; k++) {
        if (!placed.some(q => (x - q.x) ** 2 + (y - q.y) ** 2 < 36 ** 2)) break;
        const r = 33 + 9 * Math.sqrt(k);
        x = clamp(p.x + Math.cos(k * 2.4) * r, 30, w - 30);
        y = clamp(p.y + Math.sin(k * 2.4) * r, 30, h - 30);
      }
      placed.push({ x, y });
    }
    return placed;
  }

  function compass(c, w, h, pins) {
    const corners = [[w - 88, 93], [88, 93], [w - 88, h - 86], [88, h - 86]];
    const at = corners.find(([x, y]) => pins.every(p => Math.hypot(p.x - x, p.y - y) > 87));
    if (!at) return;
    c.save(); c.translate(...at);
    c.beginPath(); c.arc(0, 0, 61, 0, 2 * Math.PI);
    c.fillStyle = '#faf6ece3'; c.fill();
    c.strokeStyle = '#50473d'; c.lineWidth = .9;
    for (const r of [36, 39]) {
      c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.stroke();
    }
    for (let i = 0; i < 32; i++) {
      line(c, [0, -36, 0, i % 4 ? -33 : -29], ink, 1.1);
      c.rotate(Math.PI / 16);
    }
    for (let i = 0; i < 8; i++) {
      const len = i % 2 ? 29 : 48, side = i % 2 ? 4 : 7;
      for (const sign of [-1, 1]) {
        c.beginPath(); c.moveTo(0, 0); c.lineTo(sign * side, -side); c.lineTo(0, -len);
        c.closePath(); c.fillStyle = sign < 0 ? ink : paper; c.fill(); c.stroke();
      }
      c.rotate(Math.PI / 4);
    }
    c.fillStyle = ink; c.font = 'bold 16px Georgia,serif'; c.textAlign = 'center';
    c.fillText('N', 0, -53);
    c.restore();
  }

  function thread(c, pins) {
    if (pins.length < 2) return;
    const route = new Path2D();
    route.moveTo(pins[0].x, pins[0].y);
    for (let i = 1; i < pins.length; i++) {
      const a = pins[i - 1], b = pins[i];
      const slack = Math.min(15, Math.hypot(b.x - a.x, b.y - a.y) * .045);
      route.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + slack, b.x, b.y);
    }
    c.save(); c.translate(1, 2);
    stroke(c, route, '#3d2b2159', 4.5); c.restore();
    stroke(c, route, '#8e1e18', 4);
    c.save(); c.translate(0, -.6); stroke(c, route, '#d2392e', 2.2); c.restore();
  }

  let grain;
  function texture(c, w, h, random) {
    if (!grain) {
      const n = 161;
      grain = document.createElement('canvas'); grain.width = grain.height = n;
      const g = grain.getContext('2d'), img = g.createImageData(n, n);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = img.data[i + 1] = img.data[i + 2] = random() < .58 ? 31 : 255;
        img.data[i + 3] = random() * 16;
      }
      g.putImageData(img, 0, 0);
    }
    c.fillStyle = c.createPattern(grain, 'repeat'); c.fillRect(0, 0, w, h);
    const fold = c.createLinearGradient(w * .5 - 25, 0, w * .5 + 25, 0);
    fold.addColorStop(0, '#80694400'); fold.addColorStop(.49, '#80694418');
    fold.addColorStop(.5, '#fff6'); fold.addColorStop(1, '#fff0');
    c.fillStyle = fold; c.fillRect(0, 0, w, h);
  }

  function draw(canvas, places = []) {
    if (!geography) geography = {
      land: decode(TapeLand.land), lakes: decode(TapeLand.lakes), rivers: decode(TapeLand.rivers)
    };
    const w = 1000, h = w * canvas.height / canvas.width;
    const c = canvas.getContext('2d');
    let seed = 12751;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const points = places.map(p => ({ lon: Number(p.lon), lat: clamp(Number(p.lat), -90, 90) }));
    if (!points.every(p => Number.isFinite(p.lon) && Number.isFinite(p.lat))) {
      throw new TypeError('Each place needs numeric lon and lat coordinates.');
    }
    const v = frame(points, w, h);
    const pins = separate(points.map(v.pin), w, h);
    c.save();
    c.setTransform(canvas.width / w, 0, 0, canvas.width / w, 0, 0);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = paper; c.fillRect(0, 0, w, h);
    c.save(); c.beginPath(); c.rect(14, 14, w - 28, h - 28); c.clip();
    c.fillStyle = sea; c.fillRect(0, 0, w, h);
    waves(c, w, h, random);
    const land = coast(c, v, v.sx < 6);
    if (v.sx > 5 && h > 440) sketches(c, w, h, land, pins);
    c.restore();
    grid(c, v, w, h);
    compass(c, w, h, pins);
    texture(c, w, h, random);
    c.strokeStyle = '#71695a'; c.lineWidth = 1.5; c.strokeRect(14, 14, w - 28, h - 28);
    c.lineWidth = .8; c.strokeRect(10, 10, w - 20, h - 20);
    thread(c, pins);
    c.restore();
    return pins.map(p => ({ x: p.x / w, y: p.y / h }));
  }

  window.TapeAtlas = Object.freeze({ draw });
}());
