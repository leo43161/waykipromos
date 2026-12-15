'use client';
import { useState } from 'react';
import Ico from './Ico';
import { enviarFeedback } from '@/lib/wayki';
import s from './wayki.module.css';

export default function FeedbackBar({ prompt, respuesta }: { prompt: string | null; respuesta: string | null }) {
  const [elegido, setElegido] = useState<'like' | 'dislike' | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [comentario, setComentario] = useState('');

  const mandar = async (tipo: 'like' | 'dislike', coment: string | null = null) => {
    setEnviando(true);
    setError(null);
    try {
      await enviarFeedback({ prompt, respuesta, tipo, comentario: coment });
      setEnviado(true);
      setElegido(tipo);
      setAbierto(false);
    } catch {
      setError('No se pudo enviar');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className={s.feedback}>
      <div className={s.feedbackBotones}>
        <button type="button" onClick={() => mandar('like')} disabled={enviando || (enviado && elegido === 'like')}
          className={`${s.fbBtn} ${elegido === 'like' ? s.fbSi : ''}`} aria-label="Me sirvió la respuesta">
          <Ico n="thumbs-up" size={14} /> Útil
        </button>
        <button type="button" onClick={() => { setElegido('dislike'); setAbierto(true); }} disabled={enviando || (enviado && elegido === 'dislike')}
          className={`${s.fbBtn} ${elegido === 'dislike' ? s.fbNo : ''}`} aria-label="No me sirvió la respuesta">
          <Ico n="thumbs-down" size={14} /> No útil
        </button>
        <button type="button" onClick={() => setAbierto((v) => !v)} disabled={enviando}
          className={s.fbBtn} aria-label="Dejar un comentario">
          <Ico n="message" size={14} /> Comentar
        </button>
        {enviado && <span className={s.fbGracias}><Ico n="check" size={14} /> ¡Gracias por tu devolución!</span>}
        {error && <span className={s.fbError}>{error}</span>}
      </div>

      {abierto && (
        <div className={s.fbPanel}>
          <p className={s.cardNota}>¿Querés contarnos por qué? (opcional)</p>
          <textarea rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)}
            placeholder="Tu comentario nos ayuda a mejorar…" className={s.fbTexto} />
          <div className={s.fbPanelAcciones}>
            <button type="button" className={s.fbCancelar} onClick={() => { setAbierto(false); setComentario(''); }}>
              <Ico n="x" size={14} /> Cancelar
            </button>
            <button type="button" className={s.fbEnviar} disabled={enviando}
              onClick={() => mandar(elegido || 'dislike', comentario.trim() || null)}>
              <Ico n="send" size={14} /> Enviar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
