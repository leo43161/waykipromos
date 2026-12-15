// Cliente del asistente Wayki IA (del EATT). Todo del lado del cliente (export estático).
// - Bot: POST {API}/auth/login {username:'dev_tester'} → token; POST {API}/wayki {messages} → stream SSE.
// - Analítica (opcional, mismo backend del sitio): session, ia_mensaje, ia_mensaje_feedback.
// Nada de esto es secreto (el usuario del bot es público, igual que en tucumanturismo.gob.ar).

const API = process.env.NEXT_PUBLIC_WAYKI_API || 'https://waykyapi.redeatt.duckdns.org/api';
const ANALITICA = process.env.NEXT_PUBLIC_WAYKI_ANALYTICS || 'https://www.tucumanturismo.gob.ar/api/v1/api/';
export const WAYKI_IMG = process.env.NEXT_PUBLIC_WAYKI_IMG || 'https://www.tucumanturismo.gob.ar/public/img/';
export const WAYKI_ASSETS = process.env.NEXT_PUBLIC_WAYKI_ASSETS || 'https://www.tucumanturismo.gob.ar';

// ---- Tipos del stream ------------------------------------------------------
export type Mensaje = { role: 'user' | 'assistant'; content: string };
export type Evento = { type: string; delta?: string; data?: unknown };

// Qué estado de la mascota corresponde a cada evento (null = sin cambio).
export type AccionWayki = 'IDLE' | 'THINKING' | 'SEARCHING' | 'SPEAKING';
export function accionDesdeEvento(type = ''): AccionWayki | null {
  if (['status', 'start', 'start-step'].includes(type)) return 'THINKING';
  if (type.includes('-data') || type === 'search') return 'SEARCHING';
  if (['text-start', 'text-delta'].includes(type)) return 'SPEAKING';
  if (['finish', 'text-end'].includes(type)) return 'IDLE';
  return null;
}

// ---- Parser del stream SSE -------------------------------------------------
// Acumula fragmentos incompletos entre chunks. Devuelve los eventos JSON completos.
function esJson(str: string) {
  try { JSON.parse(str); return true; } catch { return false; }
}
export function decodificar(chunk = '', buffer = ''): { eventos: Evento[]; buffer: string } {
  const crudo = buffer + chunk;
  const partes = crudo.split(/(?=data: )/);
  const eventos: Evento[] = [];
  let resto = '';
  for (const parte of partes) {
    const limpio = parte.trim();
    if (!limpio) continue;
    const json = limpio.startsWith('data: ') ? limpio.slice(6).trim() : limpio;
    if (!json) continue;
    if (esJson(json)) eventos.push(JSON.parse(json));
    else resto = parte; // incompleto: para el próximo chunk
  }
  return { eventos, buffer: resto };
}

// ---- Autenticación del bot (token cacheado) --------------------------------
let token: string | null = null;
let enCurso: Promise<string | null> | null = null;

async function pedirToken(): Promise<string | null> {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'dev_tester' }),
  });
  if (!res.ok) throw new Error(`Auth ${res.status}`);
  const d = await res.json();
  return d.token || d.access_token || d.jwt || d?.data?.token || d?.data?.access_token || null;
}

export async function autenticar(forzar = false): Promise<string | null> {
  if (token && !forzar) return token;
  if (!enCurso) enCurso = pedirToken().then((t) => { token = t; enCurso = null; return t; }).catch((e) => { enCurso = null; throw e; });
  return enCurso;
}

// ---- Enviar mensaje y consumir el stream -----------------------------------
// onLote(eventos) se llama una vez por chunk con los eventos nuevos de ese chunk.
export async function enviar(
  messages: Mensaje[],
  onLote: (eventos: Evento[]) => void,
  signal?: AbortSignal,
): Promise<void> {
  let t = await autenticar();
  const pedir = () => fetch(`${API}/wayki`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
    body: JSON.stringify({ messages }),
    signal,
  });

  let res = await pedir();
  if (res.status === 401 || res.status === 403) { // token vencido: reintentar una vez
    t = await autenticar(true);
    res = await pedir();
  }
  if (!res.ok || !res.body) throw new Error(`Wayki ${res.status}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const { eventos, buffer: resto } = decodificar(decoder.decode(value, { stream: true }), buffer);
    buffer = resto;
    if (eventos.length) onLote(eventos);
  }
}

// ---- Sesión anónima + analítica (opcional, tolerante a fallos) -------------
const CLAVE_SESION = 'wayki-ia-sesion';
let sesion: string | null = null;

export async function asegurarSesion(): Promise<string | null> {
  if (sesion) return sesion;
  try {
    const guardada = localStorage.getItem(CLAVE_SESION);
    if (guardada) { sesion = guardada; return sesion; }
  } catch { /* localStorage no disponible */ }
  try {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const res = await fetch(`${ANALITICA}session?direccion=${encodeURIComponent(url)}`);
    const d = await res.json();
    const id = d?.result?.[0]?.id ?? null;
    if (id) { sesion = String(id); try { localStorage.setItem(CLAVE_SESION, sesion); } catch { /* */ } }
    return sesion;
  } catch {
    return null;
  }
}

export async function registrarMensaje(prompt: string): Promise<void> {
  const userId = await asegurarSesion();
  if (!userId) return;
  try {
    await fetch(`${ANALITICA}ia_mensaje`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, prompt }),
    });
  } catch { /* la analítica no debe romper el chat */ }
}

export async function enviarFeedback(datos: {
  prompt: string | null;
  respuesta: string | null;
  tipo: 'like' | 'dislike';
  comentario?: string | null;
}): Promise<void> {
  const userId = await asegurarSesion();
  if (!userId) throw new Error('sin-sesion');
  const res = await fetch(`${ANALITICA}ia_mensaje_feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      modo: 'upsert',
      id_ia_mensaje: null,
      user_id: userId,
      prompt: datos.prompt,
      respuesta: datos.respuesta,
      tipo_feedback: datos.tipo,
      comentario: datos.comentario ?? null,
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
