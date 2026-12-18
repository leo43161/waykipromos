import type { Metadata } from 'next';
import Link from 'next/link';
import { CAPITULOS_TYC, type BloqueTyc } from './contenido';
import s from '../legal.module.css';

// La pide Google para publicar el ingreso con Google (pantalla de consentimiento) y la enlaza el check de T&C del login.
// El texto es el Anexo I del área legal del Ente ("Promo Wayki — Verano 2027"): está en ./contenido.ts, generado del .docx.
// Marco legal: Ley 24.240 (consumidor) y Ley 25.326 (datos). La constancia de aceptación es la fecha de la cuenta (turistas.tyc).
export const metadata: Metadata = {
  title: 'Términos y Condiciones',
  description: 'Términos y Condiciones de Promo Wayki (Verano 2027), el programa de beneficios turísticos del Ente Autárquico Tucumán Turismo.',
  alternates: { canonical: '/terminos/' },
};

function Bloque({ b }: { b: BloqueTyc }) {
  if (typeof b !== 'string') {
    return <ul>{b.lista.map((x) => <li key={x}>{x}</li>)}</ul>;
  }
  const m = b.match(/^(Artículo \d+\.)\s*([\s\S]*)$/);
  return <p>{m ? <><strong>{m[1]}</strong> {m[2]}</> : b}</p>;
}

export default function Terminos() {
  return (
    <main id="contenido" className={`${s.legal} content-width`}>
      <article className={s.texto}>
        <h1><span className="display">Términos y Condiciones</span></h1>
        <p className={s.vigencia}>Promo Wayki (Verano 2027) · Ente Autárquico Tucumán Turismo</p>
        {CAPITULOS_TYC.map((cap) => (
          <section key={cap.titulo}>
            <h2>{cap.titulo}</h2>
            {cap.bloques.map((b, i) => <Bloque key={i} b={b} />)}
          </section>
        ))}
        <p className={s.vigencia}>Cómo tratamos tus datos y tus derechos: <Link href="/privacidad/">política de privacidad</Link>.</p>
      </article>
    </main>
  );
}
