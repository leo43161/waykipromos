// Chequeo del parser del stream de Wayki y del mapeo de estados de la mascota.
// Uso, desde projects/turista:   node pruebas/wayki.mjs      (Node 22.18+ o 24: importa los .ts directo)

const { decodificar, accionDesdeEvento } = await import('../lib/wayki.ts');

const r = [];
const ok = (n, c) => r.push([n, !!c]);

// --- accionDesdeEvento ---
ok('status → THINKING', accionDesdeEvento('status') === 'THINKING');
ok('*-data → SEARCHING', accionDesdeEvento('hotels-data') === 'SEARCHING');
ok('text-delta → SPEAKING', accionDesdeEvento('text-delta') === 'SPEAKING');
ok('finish → IDLE', accionDesdeEvento('finish') === 'IDLE');
ok('desconocido → null', accionDesdeEvento('loquesea') === null);

// --- decodificar: evento completo en un chunk ---
const a = decodificar('data: {"type":"text-delta","delta":"Ho"}\n\n');
ok('un evento completo', a.eventos.length === 1 && a.eventos[0].delta === 'Ho' && a.buffer === '');

// --- decodificar: dos eventos en un chunk ---
const b = decodificar('data: {"type":"start"}\n\ndata: {"type":"text-delta","delta":"la"}\n\n');
ok('dos eventos', b.eventos.length === 2 && b.eventos[1].delta === 'la');

// --- decodificar: JSON partido entre dos chunks (buffer) ---
const c1 = decodificar('data: {"type":"text-de');
ok('parcial: nada aún', c1.eventos.length === 0 && c1.buffer.includes('text-de'));
const c2 = decodificar('lta","delta":"!"}\n\n', c1.buffer);
ok('parcial: se completa', c2.eventos.length === 1 && c2.eventos[0].delta === '!');

// --- decodificar: tool-data con resultados ---
const d = decodificar('data: {"type":"events-data","data":{"resultados":[{"id":1}]}}\n\n');
ok('tool-data', d.eventos[0].type === 'events-data' && d.eventos[0].data.resultados.length === 1);

const fallan = r.filter(([, v]) => !v);
for (const [n, v] of r) console.log(`${v ? 'OK ' : 'XX '} ${n}`);
console.log(`\n${r.length - fallan.length}/${r.length} ok`);
if (fallan.length) throw new Error(`${fallan.length} chequeo(s) fallaron`);
