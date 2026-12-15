'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import ToolsChat, { type Item } from './ToolsChat';
import FeedbackBar from './FeedbackBar';
import Ico from './Ico';
import { enviar, accionDesdeEvento, registrarMensaje, type AccionWayki, type Evento, type Mensaje } from '@/lib/wayki';
import { asset } from '@/lib/asset';
import s from './wayki.module.css';

const MASCOTA_FALLBACK = asset('/wayki-promo/mascota/wayki-busto.png');
const TEXTURA = asset('/wayki-promo/wayki/textura-tucuman.webp');

type ChatItem = { role: 'user'; content: string } | Item;

const BIENVENIDA =
  '¡Hola! Soy **Wayki**, el tapir que guía tu viaje por Tucumán 🌿\n\nPuedo ayudarte con información sobre **destinos turísticos**, gastronomía, eventos, alojamientos y todo lo que necesitás saber para descubrir el **Jardín de la República**.\n\n¿Qué querés explorar hoy?';

const SUGERENCIAS = [
  '¿Qué eventos hay en El Cadillal?',
  'Atractivos turísticos El Mollar',
  'Turismo Tafí del Valle',
  'Hoteles pet-friendly San Miguel de Tucumán',
];

// Mascota: assets locales (webp), portados del sitio del EATT. Ver public/wayki-promo/wayki/.
const MASCOTA: Record<AccionWayki, { src: string; alt: string }> = {
  IDLE: { src: asset('/wayki-promo/wayki/idle.webp'), alt: 'Wayki esperando' },
  THINKING: { src: asset('/wayki-promo/wayki/pensando.webp'), alt: 'Wayki pensando' },
  SEARCHING: { src: asset('/wayki-promo/wayki/explorando.webp'), alt: 'Wayki buscando' },
  SPEAKING: { src: asset('/wayki-promo/wayki/hablando.webp'), alt: 'Wayki respondiendo' },
};

const DATOS = ['events-data', 'articles-data', 'destinations-data', 'products-data', 'search-data', 'guides-data', 'adventure-data', 'transport-data', 'hotels-data', 'list-search-data'];

export default function WaykiChat() {
  const [chat, setChat] = useState<ChatItem[]>([{ role: 'assistant', type: 'welcome', content: BIENVENIDA }]);
  const [input, setInput] = useState('');
  const [cargando, setCargando] = useState(false);
  const [accion, setAccion] = useState<AccionWayki>('IDLE');
  const [ultimoPrompt, setUltimoPrompt] = useState<string | null>(null);
  const [ultimaRespuesta, setUltimaRespuesta] = useState<string | null>(null);
  const [lejos, setLejos] = useState(false);

  const contexto = useRef<Mensaje[]>([{ role: 'assistant', content: BIENVENIDA }]);
  const respuesta = useRef('');
  const finRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const seguirRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Autoscroll mientras el usuario esté cerca del final.
  useEffect(() => {
    if (seguirRef.current) finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chat, cargando]);

  // Al salir de la pestaña (desmontar), cortar el stream que siga en curso.
  useEffect(() => () => abortRef.current?.abort(), []);

  const alScrollear = () => {
    const el = areaRef.current;
    if (!el) return;
    const cerca = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    seguirRef.current = cerca;
    setLejos(el.scrollTop > 240);
  };

  const volverArriba = () => {
    areaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Aplica un lote de eventos del stream al chat (reducer puro) + mascota + texto acumulado.
  const aplicar = useCallback((eventos: Evento[]) => {
    for (const ev of eventos) {
      if (ev.type === 'text-delta') respuesta.current += ev.delta || '';
      const a = accionDesdeEvento(ev.type);
      if (a) setAccion(a);
    }
    setChat((prev) => {
      let next = prev;
      for (const ev of eventos) {
        if (ev.type === 'text-delta') {
          const last = next[next.length - 1];
          if (last && 'type' in last && last.type === 'text-delta') {
            next = [...next.slice(0, -1), { ...last, content: (last.content || '') + (ev.delta || '') }];
          } else {
            next = [...next, { role: 'assistant', type: 'text-delta', content: ev.delta || '' }];
          }
        } else if (ev.type === 'status') {
          const txt = typeof ev.data === 'string' ? ev.data : String(ev.data ?? '');
          if (txt) next = [...next, { role: 'assistant', type: 'status', content: txt }];
        } else if (DATOS.includes(ev.type)) {
          next = [...next, { role: 'assistant', type: ev.type, data: (ev.data || {}) as Record<string, unknown> }];
        }
      }
      return next;
    });
  }, []);

  const enviarMensaje = useCallback(async (texto: string) => {
    const t = texto.trim();
    if (!t || cargando) return;
    seguirRef.current = true;
    setChat((prev) => [...prev, { role: 'user', content: t }]);
    const ctx = [...contexto.current, { role: 'user', content: t } as Mensaje];
    contexto.current = ctx;
    setUltimoPrompt(t);
    setUltimaRespuesta(null);
    setInput('');
    setCargando(true);
    respuesta.current = '';
    registrarMensaje(t);

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await enviar(ctx, aplicar, ctrl.signal);
      contexto.current = [...contexto.current, { role: 'assistant', content: respuesta.current }];
      setUltimaRespuesta(respuesta.current);
    } catch (e) {
      if ((e as Error)?.name === 'AbortError' || ctrl.signal.aborted) return; // salida de la pestaña: sin aviso
      setChat((prev) => [...prev, { role: 'assistant', type: 'text-delta', content: 'Ups, tuve un inconveniente 🌿 Probá de nuevo en un momento.' }]);
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null;
      setCargando(false);
      setAccion('IDLE');
      inputRef.current?.focus();
    }
  }, [cargando, aplicar]);

  const enviarForm = () => { if (input.trim() && !cargando) enviarMensaje(input); };
  const alTeclear = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarForm(); }
  };

  const primera = chat.length === 1 && !cargando;
  const ultimo = chat[chat.length - 1];
  const mostrarFeedback = !cargando && !!ultimoPrompt && !!ultimaRespuesta && ultimo && ultimo.role === 'assistant';

  return (
    <main id="contenido" className={s.pantalla}>
      <img className={s.textura} src={TEXTURA} alt="" aria-hidden="true" />
      <h1 className="sr-only">Wayki IA, asistente turístico de Tucumán</h1>

      <header className={s.barra}>
        <span className={s.barraAvatar}><Ico n="sparkles" size={18} /></span>
        <div className={s.min}>
          <p className={s.barraTitulo}>Wayki</p>
          <p className={s.barraEstado}>{cargando ? 'Escribiendo…' : 'Guía turístico virtual · Tucumán'}</p>
        </div>
      </header>

      <div ref={areaRef} className={s.area} onScroll={alScrollear}>
        <div className={s.hilo}>
          {chat.map((m, i) => (
            m.role === 'user'
              ? <div key={i} className={s.burbujaUser}><p>{m.content}</p></div>
              : <ToolsChat key={i} item={m} ultimo={i === chat.length - 1} />
          ))}

          {cargando && (
            <div className={s.escribiendo} aria-label="Wayki está escribiendo">
              <span /><span /><span />
            </div>
          )}

          {primera && (
            <div className={s.sugerencias}>
              <p className={s.sugerenciasTitulo}>Podés preguntarme sobre…</p>
              <div className={s.sugerenciasLista}>
                {SUGERENCIAS.map((q) => (
                  <button key={q} type="button" className={s.sugerencia} onClick={() => enviarMensaje(q)}>{q}</button>
                ))}
              </div>
            </div>
          )}

          {mostrarFeedback && <FeedbackBar prompt={ultimoPrompt} respuesta={ultimaRespuesta} />}
          <div ref={finRef} />
        </div>
      </div>

      <div className={s.pie}>
        {lejos && (
          <button type="button" className={s.volverArriba} onClick={volverArriba} aria-label="Volver arriba">
            <Ico n="arrow-up" size={20} />
          </button>
        )}
        <img key={accion} className={s.mascota} src={MASCOTA[accion].src} alt={MASCOTA[accion].alt} width={210} height={210}
          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = MASCOTA_FALLBACK; }} />
        <div className={s.caja}>
          <img className={s.cajaTextura} src={TEXTURA} alt="" aria-hidden="true" />
          <div className={s.campoInput}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={alTeclear}
              placeholder="Preguntale algo a Wayki…"
              rows={1}
              disabled={cargando}
              aria-label="Mensaje para Wayki"
            />
            <button type="button" className={s.enviarBtn} onClick={enviarForm} disabled={!input.trim() || cargando} aria-label="Enviar mensaje">
              <Ico n="send" size={20} />
            </button>
          </div>
          <p className={s.aviso}>Potenciado por inteligencia artificial · Los resultados pueden variar</p>
        </div>
      </div>
    </main>
  );
}
