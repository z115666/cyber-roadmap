// Sincronización con un repositorio PRIVADO de GitHub mediante un token fine-grained.
// El token se guarda solo en este navegador. Recomendado: permiso "Contents: Read and write"
// únicamente sobre el repo de datos, con caducidad. Nunca se envía a ningún otro host.
const API = 'https://api.github.com';
const TK = 'cyberRoadmap.token', RP = 'cyberRoadmap.repo';
export const DEFAULT_REPO = 'z115666/cyber-roadmap-data';
const FILE = 'data.json';

export const getToken = () => { try { return localStorage.getItem(TK) || ''; } catch { return ''; } };
export const getRepo = () => { try { return localStorage.getItem(RP) || DEFAULT_REPO; } catch { return DEFAULT_REPO; } };
export function setToken(t, repo) {
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,255}$/.test(t)) throw new Error('El token no tiene formato de token de GitHub');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Repositorio no válido');
  localStorage.setItem(TK, t); localStorage.setItem(RP, repo);
}
export function clearToken() { try { localStorage.removeItem(TK); } catch {} }

const b64enc = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(x); };
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

async function gh(path, opts = {}) {
  const t = getToken(); if (!t) throw new Error('Sin token');
  const r = await fetch(API + path, { ...opts, cache: 'no-store', headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (r.status === 401) throw new Error('Token inválido o caducado');
  return r;
}

// Devuelve { data, sha } o { data: null, sha: null } si el archivo aún no existe
export async function pull() {
  const r = await gh(`/repos/${getRepo()}/contents/${FILE}`);
  if (r.status === 404) return { data: null, sha: null };
  if (!r.ok) throw new Error('GitHub respondió ' + r.status);
  const j = await r.json();
  if (j.size > 2_000_000) throw new Error('Archivo de datos demasiado grande');
  return { data: JSON.parse(b64dec(j.content)), sha: j.sha };
}

// Tarjetas de repaso (solo lectura): van aparte para que cada guardado siga siendo pequeño
export async function pullTarjetas() {
  const r = await gh(`/repos/${getRepo()}/contents/tarjetas.json`);
  if (!r.ok) throw new Error('GitHub respondió ' + r.status);
  return JSON.parse(b64dec((await r.json()).content));
}

// Devuelve el nuevo sha; lanza {conflict:true} si alguien escribió antes (otro dispositivo)
export async function push(data, sha) {
  const body = { message: `sync ${new Date().toISOString()}`, content: b64enc(JSON.stringify(data, null, 1)), ...(sha ? { sha } : {}) };
  const r = await gh(`/repos/${getRepo()}/contents/${FILE}`, { method: 'PUT', body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) { const e = new Error('Conflicto'); e.conflict = true; throw e; }
  if (!r.ok) throw new Error('GitHub respondió ' + r.status);
  return (await r.json()).content.sha;
}

// Lee (sin modificar) el progreso de TAI Campus: mismo origen z115666.github.io → mismo localStorage
export function readTaiCampus() {
  const g = k => { try { return JSON.parse(localStorage.getItem('tai_' + k)); } catch { return null; } };
  const check = g('temario_check'), hist = g('hist'), streak = g('streak'), cfg = g('cfg');
  if (!check && !hist) return null;
  return {
    check: Object.fromEntries(Object.entries(check || {}).filter(([k]) => /^(I|II|III|IV)-\d{1,2}$/.test(k)).map(([k, v]) => [k, typeof v === 'number' ? new Date(v).toISOString().slice(0, 10) : '¿?'])),
    hist: (Array.isArray(hist) ? hist : []).filter(h => h && Number.isFinite(h.nota) && Number.isFinite(h.fecha)).slice(-60)
      .map(h => ({ f: new Date(h.fecha).toISOString().slice(0, 10), n: Math.round(h.nota) / 10, tit: String(h.tit || h.tipo || '').slice(0, 80) })),
    streak: Number.isFinite(streak?.days) ? streak.days : 0,
    examDate: /^\d{4}-\d{2}-\d{2}$/.test(cfg?.examDate || '') ? cfg.examDate : null,
    at: new Date().toISOString(),
  };
}
