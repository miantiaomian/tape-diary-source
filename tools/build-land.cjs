#!/usr/bin/env node
'use strict';

/*
 * Rebuild the browser's offline atlas from Natural Earth GeoJSON.
 * 日常使用无须执行。修改底图时，用 Node.js 运行该脚本，无第三方依赖。
 * node tools/build-land.cjs --help
 */
const fs = require('node:fs');
const path = require('node:path');

const usage = [
  'Rebuild the offline atlas / 重新生成离线底图',
  '',
  '  node tools/build-land.cjs <geojson-directory> [--check | --out <file>]',
  '  node tools/build-land.cjs ./natural-earth/geojson --check',
  '  node tools/build-land.cjs ./natural-earth/geojson',
  '',
  'Place the following Natural Earth files together in the input directory.',
  '请将下列三个 Natural Earth 文件放在同一目录，传入该目录的路径。',
  '  https://github.com/nvkelso/natural-earth-vector/tree/master/geojson',
  '  ne_50m_land.geojson',
  '  ne_50m_lakes.geojson',
  '  ne_50m_rivers_lake_centerlines.geojson',
  '',
  'The default output is src/land.js relative to this project.',
  '默认覆盖本项目的 src/land.js。可用 --out 指定其他文件。',
  'Use --check to compare without writing. Newer source releases may differ.',
  '--check 只比较文件，不写入。上游数据更新后，比较结果可能不同。'
].join('\n');

// Douglas–Peucker simplification before quantizing to 1/250°.
function simplify(points, epsilon) {
  const result = [];
  function step(a, b) {
    const [x, y] = points[a], dx = points[b][0] - x, dy = points[b][1] - y;
    let worst = epsilon * epsilon, mid = a;
    for (let i = a + 1; i < b; ++i) {
      const u = points[i][0] - x, v = points[i][1] - y;
      const t = Math.min(1, Math.max(0, (u * dx + v * dy) / (dx * dx + dy * dy || 1)));
      const d = (u - t * dx) ** 2 + (v - t * dy) ** 2;
      if (d > worst) { mid = i; worst = d; }
    }
    if (mid > a) { step(a, mid); step(mid, b); }
    else result.push(points[a]);
  }
  step(0, points.length - 1);
  result.push(points[points.length - 1]);
  return result;
}

function read(dir, layer) {
  const file = path.join(dir, 'ne_50m_' + layer + '.geojson');
  const collection = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const out = [];
  const watercourse = layer === 'rivers_lake_centerlines';
  const allowed = watercourse ? ['LineString', 'MultiLineString'] : ['Polygon', 'MultiPolygon'];
  if (!Array.isArray(collection.features)) throw Error('Expected a FeatureCollection in ' + file);
  for (const feature of collection.features) {
    const { type, coordinates } = feature.geometry || {};
    if (!allowed.includes(type)) throw Error('Unexpected geometry in ' + file);
    const lines = type === 'MultiPolygon' ? coordinates.flat()
      : type === 'LineString' ? [coordinates] : coordinates;
    for (const line of lines) {
      const minimum = watercourse ? 2 : 4;
      if (line.length < minimum) continue;
      if (!line.every(([lon, lat]) => Number.isFinite(lon) && Number.isFinite(lat))) {
        throw Error('Invalid coordinate in ' + file);
      }
      const reduced = simplify(line, layer === 'land' ? 0.012 : 0.02);
      if (reduced.length < minimum) continue;
      let x = 0, y = 0;
      const row = [];
      for (const [lon, lat] of reduced) {
        const a = Math.round(lon * 250), b = Math.round(lat * 250);
        row.push(a - x, b - y);
        x = a; y = b;
      }
      out.push(row);
    }
  }
  if (!out.length) throw Error('No usable features in ' + file);
  return '[\n' + out.map(row => '  ' + JSON.stringify(row)).join(',\n') + '\n]';
}

function main([input, flag, file, ...extra]) {
  if (input === '--help' || input === '-h') return console.log(usage);
  if (!input || input.startsWith('-') || extra.length ||
      (flag === '--out' ? !file : file || (flag && flag !== '--check'))) {
    throw Error(usage);
  }
  const dir = path.resolve(input);
  const dest = file ? path.resolve(file) : path.resolve(__dirname, '..', 'src', 'land.js');
  const contents = [
    '// Made with Natural Earth · public domain · 1:50m physical vectors',
    '// https://www.naturalearthdata.com/downloads/50m-physical-vectors/',
    '// https://www.naturalearthdata.com/about/terms-of-use/',
    '// Each line is a delta-coded [longitude,latitude,...] path, in 1/250° units.',
    '// Sources ne_50m_land, ne_50m_lakes, ne_50m_rivers_lake_centerlines.',
    'window.TapeLand = {',
    '  units: 250,',
    '  land: ' + read(dir, 'land') + ',',
    '  lakes: ' + read(dir, 'lakes') + ',',
    '  rivers: ' + read(dir, 'rivers_lake_centerlines'),
    '};', ''
  ].join('\n');
  if (flag === '--check') {
    if (fs.readFileSync(dest, 'utf8').replace(/\r\n/g, '\n') !== contents) {
      throw Error('Atlas differs from source data. No files changed.');
    }
    console.log('Atlas checked. No files changed.');
  } else {
    fs.writeFileSync(dest, contents);
    console.log('Generated', dest, Buffer.byteLength(contents), 'bytes');
  }
}

try { main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
