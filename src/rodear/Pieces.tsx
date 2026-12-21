// Capa de "piezas": países movidos a TAMAÑO REAL (vuelan por la esfera desde su sitio hasta su hueco en el anillo)
// y el "horizonte" (circunferencia alrededor del objetivo que se va tapando).
import React from 'react';
import { geoAzimuthalEqualArea, geoNaturalEarth1, geoRotation } from 'd3-geo';
import { C } from '../engine/theme';
import { H, W } from '../engine/world';
import { LAY } from '../engine/layout';
import type { View } from '../engine/MapLayer';
import ES from './data_es.json';
import CO from './data_co.json';

export type PD = { id: string; c: number[]; dst: number[]; psi: number; arc: number[]; loc: number[][]; finW: number[]; cw: number[]; bb: number[] };
export type RData = { target: string; pieces: Record<string, PD>; results: Record<string, any>; circle: number[][]; tw: number[]; tbb: number[] };
export const RDATA: Record<string, RData> = { es: ES as unknown as RData, co: CO as unknown as RData };

/** Pieza en el vídeo: aparece en su sitio (t0), vuela (fly0→fly1) y desaparece (t1). */
export type RPiece = { src: string; key: string; t0: number; fly0: number; fly1: number; t1: number; color?: string };
export type RArc = { t: number; a0: number; a1: number; color: string; t1?: number };
export type RRing = { src: string; t0: number; t1: number; arcs: RArc[] };
export type RSpec = { pieces: RPiece[]; rings: RRing[] };

const PROJ = geoNaturalEarth1().fitExtent([[20, 20], [W - 20, H - 20]], { type: 'Sphere' });
const K = PROJ.scale(), [TX, TY] = PROJ.translate();
const D2R = Math.PI / 180;
const rawNE = (lon: number, lat: number): [number, number] => {
  const l = lon * D2R, p = lat * D2R, p2 = p * p, p4 = p2 * p2;
  const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  return [TX + K * x, TY - K * y];
};
const LAEA = geoAzimuthalEqualArea().rotate([0, 0]).scale(1).translate([0, 0]).clipAngle(179.999);
const sm = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const vec = (lon: number, lat: number) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
const slerpLL = (a: number[], b: number[], p: number): [number, number] => {
  const A = vec(a[0], a[1]), B = vec(b[0], b[1]);
  const dot = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])), om = Math.acos(dot);
  if (om < 1e-6) return [a[0], a[1]];
  const s0 = Math.sin((1 - p) * om) / Math.sin(om), s1 = Math.sin(p * om) / Math.sin(om);
  const x = A[0] * s0 + B[0] * s1, y = A[1] * s0 + B[1] * s1, z = A[2] * s0 + B[2] * s1;
  return [Math.atan2(y, x) / D2R, Math.atan2(z, Math.hypot(x, y)) / D2R];
};
const unwrap = (lon: number, ref: number) => { while (lon - ref > 180) lon -= 360; while (lon - ref < -180) lon += 360; return lon; };
const toD = (pts: number[][]) => 'M' + pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('L') + 'Z';

const finCache = new Map<string, number[][]>();
const finPts = (src: string, key: string) => {
  const k = src + '|' + key;
  if (!finCache.has(k)) { const f = RDATA[src].pieces[key].finW; const o: number[][] = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); finCache.set(k, o); }
  return finCache.get(k)!;
};
/** Puntos (espacio mapa) de la pieza en el progreso p del vuelo (0 = en su sitio, 1 = colocada). */
export const piecePts = (src: string, key: string, p: number): number[][] => {
  const d = RDATA[src].pieces[key];
  if (p >= 1) return finPts(src, key);
  const ease = p * p * p * (p * (p * 6 - 15) + 10);
  const dc = slerpLL(d.c, d.dst, ease), s = d.psi * ease;
  const rot = geoRotation([-dc[0], -dc[1]]);
  const cs = Math.cos(s), sn = Math.sin(s);
  const fin = finPts(src, key), w = sm((ease - 0.55) / 0.45);
  let prev = dc[0];
  return d.loc.map((q, i) => {
    let ll = q as [number, number];
    if (s !== 0) { const P = LAEA(ll)!; ll = LAEA.invert!([P[0] * cs - P[1] * sn, P[0] * sn + P[1] * cs])!; }
    const g = rot.invert(ll);
    const lon = unwrap(g[0], Math.abs(g[1]) > 80 ? dc[0] : prev); prev = lon;
    const a = rawNE(lon, g[1]);
    return w > 0 ? [a[0] * (1 - w) + fin[i][0] * w, a[1] * (1 - w) + fin[i][1] * w] : a;
  });
};

export const PiecesLayer: React.FC<{ v: View; t: number; r: RSpec; flags: Record<string, string> | null }> = ({ v, t, r, flags }) => {
  const k = v.w / LAY.w;
  const vb = `${v.x - v.w / 2} ${v.y - v.h / 2} ${v.w} ${v.h}`;
  const vis = r.pieces.filter((p) => t >= p.t0 && t <= p.t1 + 0.4);
  const rings = r.rings.filter((x) => t >= x.t0 && t <= x.t1 + 0.4);
  return (
    <svg width={LAY.w} height={LAY.h} viewBox={vb} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        {vis.map((p, i) => {
          const id = RDATA[p.src].pieces[p.key].id;
          return (
            <pattern key={i} id={`pf-${i}`} patternContentUnits="objectBoundingBox" width={1} height={1}>
              {flags?.[id] ? <image href={flags[id]} x={0} y={0} width={1} height={1} preserveAspectRatio="none" /> : <rect width={1} height={1} fill={p.color ?? C.gold} />}
            </pattern>
          );
        })}
      </defs>
      {rings.map((x, i) => {
        const pts = RDATA[x.src].circle, op = Math.min(1, (t - x.t0) / 0.4, (x.t1 + 0.4 - t) / 0.4);
        return (
          <g key={'r' + i} opacity={Math.max(0, op)} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={toD(pts)} stroke="rgba(255,255,255,.95)" strokeWidth={4 * k} strokeDasharray={`${14 * k} ${10 * k}`} />
            {x.arcs.filter((a) => t >= a.t && (a.t1 === undefined || t <= a.t1 + 0.3)).map((a, j) => {
              const grow = sm((t - a.t) / 0.6), fade = a.t1 === undefined ? 1 : 1 - sm((t - a.t1) / 0.3);
              const span = (a.a1 - a.a0) * grow, n = Math.max(2, Math.round(span * 2));
              const seg: number[][] = [];
              for (let q = 0; q <= n; q++) { const ang = a.a0 + (span * q) / n; const idx = ((Math.round(ang * 2) % 720) + 720) % 720; seg.push(pts[idx]); }
              const d = 'M' + seg.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('L');
              return (
                <g key={j} opacity={fade}>
                  <path d={d} stroke={C.ink} strokeWidth={13 * k} />
                  <path d={d} stroke={a.color} strokeWidth={8 * k} />
                </g>
              );
            })}
          </g>
        );
      })}
      {vis.map((p, i) => {
        const prog = (t - p.fly0) / Math.max(0.01, p.fly1 - p.fly0);
        const pts = piecePts(p.src, p.key, Math.max(0, Math.min(1, prog)));
        const d = toD(pts);
        const op = Math.min(1, (t - p.t0) / 0.25, Math.max(0, (p.t1 + 0.4 - t) / 0.4));
        const land = t - p.fly1, bump = land > 0 && land < 0.35 ? Math.sin((land / 0.35) * Math.PI) : 0;
        return (
          <g key={i} opacity={op} strokeLinejoin="round">
            <path d={d} transform={`translate(${4 * k},${8 * k})`} fill="rgba(10,30,60,.35)" />
            <path d={d} fill={`url(#pf-${i})`} stroke={C.ink} strokeWidth={(3.6 + 3 * bump) * k} />
            <path d={d} fill="none" stroke="#fff" strokeWidth={1.4 * k} strokeOpacity={0.55} />
          </g>
        );
      })}
    </svg>
  );
};
