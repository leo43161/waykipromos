// Renderiza cada pieza del stream de Wayki: texto, estado y las tarjetas de datos
// (eventos, destinos/artículos/productos/búsqueda, guías, aventura, transporte, hoteles, listados).
import { memo, type ReactNode } from 'react';
import Ico from './Ico';
import Texto from './Texto';
import { WAYKI_IMG } from '@/lib/wayki';
import s from './wayki.module.css';

type Rec = Record<string, any>;
export type Item = { role: 'assistant'; type: string; content?: string; data?: Rec };

const TURISMO = 'https://www.tucumanturismo.gob.ar';

// ---- helpers ----
const fmtFecha = (str?: string) => {
  if (!str) return null;
  return new Date(str + 'T00:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });
};
const fmtHora = (str?: string) => (!str || str === '00:00:00' ? null : str.slice(0, 5));
const img = (f?: string) => (f ? `${WAYKI_IMG}${f}` : null);
const csv = (str?: string, max = 99) => (str ? str.split(',').map((x) => x.trim()).filter(Boolean).slice(0, max) : []);
const slug = (t = '') => t.toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const ocultar = (e: { currentTarget: HTMLImageElement }) => { const p = e.currentTarget.parentElement; if (p) p.style.display = 'none'; };

// ---- contenedor de una sección de tarjetas ----
function Seccion({ icono, label, children }: { icono: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className={s.seccion}>
      <div className={s.seccionIcono}>{icono}</div>
      <div className={s.seccionCuerpo}>
        <p className={s.seccionLabel}>{label}</p>
        <div className={s.fila}>{children}</div>
      </div>
    </div>
  );
}

// ---- tarjetas ----
function TarjetaEvento({ ev }: { ev: Rec }) {
  const fecha = fmtFecha(ev.fechaInicio);
  const hora = fmtHora(ev.horaInicio);
  const portada = img(ev.imagen);
  return (
    <a className={s.card} href={`${TURISMO}/eventos/evento?id=${ev.id}`} target="_blank" rel="noopener noreferrer">
      {portada
        ? <div className={s.cardFoto}><img src={portada} alt={ev.nombre} onError={ocultar} /></div>
        : <div className={s.cardFotoVacia}><Ico n="calendar" size={22} /></div>}
      <div className={s.cardCuerpo}>
        <p className={s.cardTitulo}>{ev.nombre}</p>
        {ev.descripcion && <p className={s.cardTexto}>{ev.descripcion}</p>}
        <div className={s.cardMeta}>
          {fecha && <span className={s.metaDestacada}><Ico n="calendar" size={13} />{fecha}{hora ? ` · ${hora}` : ''}</span>}
          {(ev.direccion || ev.nombreLocalidad) && <span className={s.meta}><Ico n="map-pin" size={13} />{ev.direccion || ev.nombreLocalidad}</span>}
        </div>
      </div>
    </a>
  );
}

function TarjetaContenido({ it }: { it: Rec }) {
  const portada = img(it.imagen || it.imagenMovil);
  const tags = csv(it.tags, 3);
  return (
    <a className={s.card} href={`${TURISMO}/articulos/articulo/${it.idArticulo}/${slug(it.nombre)}`} target="_blank" rel="noopener noreferrer">
      {portada
        ? <div className={s.cardFoto}><img src={portada} alt={it.nombre} onError={ocultar} /></div>
        : <div className={s.cardFotoVacia}><Ico n="map" size={20} /></div>}
      <div className={s.cardCuerpo}>
        <p className={s.cardTitulo}>{it.nombre}</p>
        {it.copete && <p className={s.cardTexto}>{it.copete}</p>}
        {tags.length > 0 && <div className={s.tags}>{tags.map((t, i) => <span key={i} className={s.tag}>{t}</span>)}</div>}
      </div>
    </a>
  );
}

function TarjetaGuia({ g }: { g: Rec }) {
  const zonas = csv(g.zona_operacion, 4);
  const extra = csv(g.zona_operacion).length - 4;
  const idioma = (g.tipo_registro || '').match(/\(([^)]+)\)/)?.[1] || null;
  const tel = g.telefonos ? g.telefonos.split(',')[0].trim() : null;
  const nombre = (g.nombre || '').toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase());
  return (
    <div className={`${s.card} ${s.cardPad}`}>
      <div className={s.perfil}>
        <span className={s.avatar}><Ico n="user" size={16} /></span>
        <div className={s.min}>
          <p className={s.cardTitulo}>{nombre}</p>
          {g.numero_registro && <p className={s.cardNota}>{g.numero_registro.trim()}</p>}
        </div>
      </div>
      <div className={s.tags}>
        <span className={s.tag}>{(g.tipo_registro || '').replace(/GUIA PROVINCIAL/i, '').trim().split('(')[0].trim()}</span>
        {idioma && <span className={`${s.tag} ${s.tagAmbar}`}>🌐 {idioma}</span>}
      </div>
      {g.localidad_nombre && <span className={s.metaDestacada}><Ico n="map-pin" size={14} />{g.localidad_nombre}</span>}
      {zonas.length > 0 && (
        <div className={s.tags}>
          {zonas.map((z, i) => <span key={i} className={s.tagSuave}>{z}</span>)}
          {extra > 0 && <span className={s.cardNota}>+{extra} más</span>}
        </div>
      )}
      {tel && <a className={s.enlace} href={`tel:${tel}`}><Ico n="phone" size={14} />{tel}</a>}
    </div>
  );
}

const ACT_ICONS: Record<string, string> = { Trekking: '🥾', Kayak: '🛶', 'Escalada en roca': '🧗', 'Alta Montaña': '⛰️', 'Mountain Bike': '🚵', 'Avistaje de Aves': '🦅', 'Safari Fotográfico': '📸' };
function TarjetaAventura({ it }: { it: Rec }) {
  const actividades = csv(it.nombres_actividades || it.actividades_texto_original);
  const partes = (it.titulo || '').split(' - ');
  const titulo = partes[0] || it.titulo;
  const codigo = partes.length > 1 ? partes[partes.length - 1] : null;
  const tel = it.telefono_final ? it.telefono_final.split(/[,/]/)[0].trim() : null;
  return (
    <div className={`${s.card} ${s.cardPad}`}>
      <div className={s.perfil}>
        <span className={`${s.avatar} ${s.avatarNaranja}`}><Ico n="mountain" size={18} /></span>
        <div className={s.min}>
          <p className={s.cardTitulo}>{titulo}</p>
          {codigo && <p className={s.cardNota}>{codigo}</p>}
        </div>
      </div>
      {it.responsable && <p className={s.cardTexto}>Resp: <strong>{it.responsable}</strong></p>}
      {it.localidad_nombre && <span className={s.meta}><Ico n="map-pin" size={13} />{it.localidad_nombre}</span>}
      {actividades.length > 0 && (
        <div className={s.tags}>{actividades.map((a, i) => <span key={i} className={`${s.tag} ${s.tagNaranja}`}>{ACT_ICONS[a] || '🏔️'} {a}</span>)}</div>
      )}
      {(tel || it.instagram || it.web) && (
        <div className={s.acciones}>
          {tel && <a className={s.enlace} href={`tel:${tel.replace(/\s/g, '')}`}><Ico n="phone" size={13} />Llamar</a>}
          {it.instagram && it.instagram !== 'null' && <a className={s.enlaceRosa} href={it.instagram} target="_blank" rel="noopener noreferrer"><Ico n="instagram" size={13} />Instagram</a>}
          {it.web && it.web !== 'null' && <a className={s.enlace} href={it.web} target="_blank" rel="noopener noreferrer"><Ico n="globe" size={13} />Web</a>}
        </div>
      )}
    </div>
  );
}

function TarjetaTransporte({ it }: { it: Rec }) {
  const ida = csv(it.ida);
  const vuelta = csv(it.vuelta);
  return (
    <div className={`${s.card} ${s.cardAncha}`}>
      <div className={s.transporteHead}>
        <span><Ico n="bus" size={15} /> {it.Empresa}</span>
        {it.dia && <span className={s.pill}>{it.dia}</span>}
      </div>
      <div className={s.cardPad}>
        <div className={s.filaEntre}>
          <span className={s.metaDestacada}><Ico n="map-pin" size={14} />{it.nombre_localidad}</span>
          {it.Precio && <span className={`${s.tag} ${s.tagNaranja}`}>{it.Precio}</span>}
        </div>
        <div>
          <p className={s.subcaption}><Ico n="arrow-right" size={12} /> Ida</p>
          <div className={s.horarios}>{ida.map((h, i) => <span key={i} className={s.hora}>{h}</span>)}</div>
        </div>
        <div>
          <p className={s.subcaption}><Ico n="arrow-left" size={12} /> Vuelta</p>
          <div className={s.horarios}>{vuelta.map((h, i) => <span key={i} className={`${s.hora} ${s.horaAzul}`}>{h}</span>)}</div>
        </div>
        {it.Plataforma && (
          <div className={s.plataforma}>
            <p className={s.cardNota}>Dónde tomarlo:</p>
            <span className={s.meta}><Ico n="map-pin" size={13} />{it.Plataforma}</span>
          </div>
        )}
      </div>
    </div>
  );
}

const SERVICIOS: Record<string, string> = {
  'Wi-Fi': 'Wi-Fi', 'Estacionamiento al aire libre': 'Estacionamiento', Cochera: 'Cochera', Desayuno: 'Desayuno',
  Piscina: 'Piscina', 'TV en habitaciones': 'TV', 'Aire acondicionado en habitaciones': 'Aire acond.',
  'Calefacción en habitaciones': 'Calefacción', 'Quincho con parrilla': 'Parrilla', 'Juegos para niños': 'Área niños', 'Equipamiento de cocina': 'Cocina',
};
function TarjetaHotel({ h }: { h: Rec }) {
  const estrellas = parseInt(h.estrellas) || 0;
  const checkin = fmtHora(h.checkin);
  const checkout = fmtHora(h.checkout);
  const servicios = csv(h.servicios, 4);
  const extra = csv(h.servicios).length - 4;
  const tel = h.telefono_final ? h.telefono_final.split(/[,/]/)[0].trim() : null;
  const portada = h.logo ? `${TURISMO}/public/img/alojamientos/${h.logo}` : null;
  return (
    <div className={`${s.card} ${s.cardMedia}`}>
      <div className={s.cardFoto}>
        {portada && <img src={portada} alt={h.nombre} onError={ocultar} />}
        {h.categoria && <span className={s.badgeFoto}>{h.categoria}</span>}
      </div>
      <div className={s.cardCuerpo}>
        <div className={s.filaTitulo}>
          <p className={s.cardTitulo}>{h.nombre}</p>
          {estrellas > 0 && <span className={s.estrellas}>{Array.from({ length: estrellas }).map((_, i) => <Ico key={i} n="star" size={11} />)}</span>}
        </div>
        <span className={s.meta}><Ico n="map-pin" size={13} />{h.domicilio ? `${h.domicilio}${h.localidad ? `, ${h.localidad}` : ''}` : h.localidad}</span>
        {(checkin || checkout) && (
          <div className={s.check}>
            {checkin && <span><Ico n="arrow-right" size={11} /> {checkin} in</span>}
            {checkin && checkout && <span className={s.sep}>|</span>}
            {checkout && <span><Ico n="arrow-left" size={11} /> {checkout} out</span>}
          </div>
        )}
        {servicios.length > 0 && (
          <div className={s.tags}>
            {servicios.map((srv, i) => <span key={i} className={s.tag}>{SERVICIOS[srv] || srv}</span>)}
            {extra > 0 && <span className={s.cardNota}>+{extra} más</span>}
          </div>
        )}
        {h.descripcion && <p className={s.cardTexto}>{h.descripcion}</p>}
        <div className={s.acciones}>
          {tel && <a className={s.enlace} href={`tel:${tel.replace(/\s/g, '')}`}><Ico n="phone" size={13} />{tel}</a>}
          {h.email && <a className={s.enlaceSuave} href={`mailto:${h.email.trim()}`}><Ico n="mail" size={13} />{h.email.trim()}</a>}
          {h.web && <a className={s.enlace} href={h.web} target="_blank" rel="noopener noreferrer"><Ico n="globe" size={13} />{h.web.replace(/^https?:\/\//, '')}</a>}
          {((h.instagram && h.instagram !== 'null') || (h.facebook && h.facebook !== 'null')) && (
            <div className={s.redes}>
              {h.instagram && h.instagram !== 'null' && <a className={s.redInsta} href={h.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
              {h.facebook && h.facebook !== 'null' && <a className={s.redFb} href={h.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// listado genérico (list-search-data)
const CAMPO_ICONOS: Record<string, any> = {
  'phone.svg': 'phone', 'mail.svg': 'mail', 'clock.svg': 'clock', 'location-dot.svg': 'map-pin',
  'campo-1.svg': 'map-pin', 'diamond-minus.svg': 'map-pin', 'instagram.svg': 'instagram', 'facebook.svg': 'facebook',
  'globe.svg': 'globe', 'web.svg': 'globe', 'link.svg': 'link', 'info.svg': 'info', 'message.svg': 'message',
};
function limpiarUrl(url?: string) {
  if (!url) return '';
  const md = url.match(/\(([^)]+)\)\s*$/);
  return md?.[1] || url;
}
function href(url?: string) {
  if (!url) return null;
  const c = limpiarUrl(url.trim());
  if (c.startsWith('tel:') || c.startsWith('mailto:') || c.startsWith('http')) return c;
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(c)) return `mailto:${c}`;
  if (/^[\d+()\-\s]{6,}$/.test(c)) return `tel:${c.replace(/\s+/g, '')}`;
  if (c.startsWith('@')) return null;
  return c;
}
function Campo({ campo }: { campo: Rec }) {
  const icono = CAMPO_ICONOS[campo.Archivo] || 'info';
  const destino = href(campo.Url);
  const texto = (campo.Texto || '').replace(/^mailto:/, '').trim();
  const cuerpo = (
    <div className={s.campo}>
      <span className={s.campoIcono}><Ico n={icono} size={14} /></span>
      <div className={s.min}>
        {campo.Titulo && campo.Titulo !== campo.Texto && <p className={s.campoTitulo}>{campo.Titulo}</p>}
        <p className={s.campoTexto}>{texto}</p>
      </div>
    </div>
  );
  return destino
    ? <a href={destino} target={destino.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{cuerpo}</a>
    : cuerpo;
}
function TarjetaListado({ card }: { card: Rec }) {
  const portada = card.Img ? `${TURISMO}/public/img/listas/${card.Img}` : null;
  const campos: Rec[] = Array.isArray(card.campos) ? card.campos : [];
  return (
    <div className={`${s.card} ${s.cardMedia}`}>
      {portada
        ? <div className={s.cardFoto}><img src={portada} alt={card.Titulo} loading="lazy" onError={ocultar} /></div>
        : <div className={s.cardFotoVacia}><Ico n="info" size={22} /></div>}
      <div className={s.cardCuerpo}>
        <p className={s.cardTitulo}>{card.Titulo}</p>
        {campos.length > 0 && <div className={s.campos}>{campos.map((c, i) => <Campo key={c.id_LCAM ?? i} campo={c} />)}</div>}
      </div>
    </div>
  );
}

// ---- despacho por tipo ----
function ToolsChat({ item, ultimo }: { item: Item; ultimo: boolean }) {
  const { type, content, data } = item;
  const d = (data || {}) as Rec;
  const res: Rec[] = d.resultados || d.results || [];

  switch (type) {
    case 'welcome':
    case 'text-delta':
      return content ? <div className={s.burbujaBot}><Texto>{content}</Texto></div> : null;
    case 'status':
      return ultimo && content ? <p className={s.estado}>{content}</p> : null;
    case 'events-data':
      return res.length ? <Seccion icono={<Ico n="calendar" size={14} />} label="Eventos">{res.map((x) => <TarjetaEvento key={x.id} ev={x} />)}</Seccion> : null;
    case 'articles-data':
      return res.length ? <Seccion icono={<Ico n="book" size={14} />} label="Sobre el destino">{res.map((x) => <TarjetaContenido key={x.idArticulo} it={x} />)}</Seccion> : null;
    case 'destinations-data':
      return res.length ? <Seccion icono={<Ico n="map" size={14} />} label="Qué visitar">{res.map((x) => <TarjetaContenido key={x.idArticulo} it={x} />)}</Seccion> : null;
    case 'products-data':
      return res.length ? <Seccion icono={<Ico n="package" size={14} />} label="Experiencias">{res.map((x) => <TarjetaContenido key={x.idArticulo} it={x} />)}</Seccion> : null;
    case 'search-data':
      return res.length ? <Seccion icono={<Ico n="search" size={14} />} label="Resultados relacionados">{res.map((x) => <TarjetaContenido key={x.idArticulo || x.id} it={x} />)}</Seccion> : null;
    case 'guides-data':
      return res.length ? <Seccion icono={<Ico n="user" size={14} />} label="Guías disponibles">{res.map((x) => <TarjetaGuia key={x.id} g={x} />)}</Seccion> : null;
    case 'adventure-data':
      return res.length ? <Seccion icono={<Ico n="mountain" size={14} />} label="Turismo de aventura">{res.map((x) => <TarjetaAventura key={x.id} it={x} />)}</Seccion> : null;
    case 'transport-data':
      return res.length ? <Seccion icono={<Ico n="bus" size={14} />} label="Cómo llegar">{res.map((x) => <TarjetaTransporte key={x.Idtiene} it={x} />)}</Seccion> : null;
    case 'hotels-data':
      return res.length ? <Seccion icono={<Ico n="hotel" size={14} />} label="Alojamientos">{res.map((x) => <TarjetaHotel key={x.id} h={x} />)}</Seccion> : null;
    case 'list-search-data': {
      const cards: Rec[] = d.result?.cards || d.cards || d.resultados || [];
      const termino = d.result?.search_term || d.search_term;
      if (!cards.length) return null;
      return <Seccion icono={<Ico n="list" size={14} />} label={termino ? `Resultados para "${termino}"` : 'Información'}>{cards.map((c, i) => <TarjetaListado key={c.id_LC ?? i} card={c} />)}</Seccion>;
    }
    default:
      return content ? <div className={s.burbujaBot}><Texto>{content}</Texto></div> : null;
  }
}

export default memo(ToolsChat);
