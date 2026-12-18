import { community } from './community';
import { visits } from './visits';
import { operations } from './operations';
import { Role, Row, roleNames } from './schema';

export const pages=[...community,...visits,...operations];
export const nav=[
  {label:'Operación',keys:['visitas','ingresos','espacios','vehiculos','encomiendas']},
  {label:'Comunidad',keys:['solicitudes','comunicados','incidentes','residentes','unidades','torres']},
  {label:'Administración',keys:['edificios','personal','auditoria','ajustes']}
];
export const pageFor=(key:string)=>pages.find(p=>p.key===key)!;

export const statusClass=(value:unknown)=>{
  if (['Vencido','Vencida','Rechazado','Rechazada','Alta','Urgente','Excedido'].includes(String(value))) return 'red';
  if (['Por vencer','Pendiente','Recibida','En revisión','Programada','Media'].includes(String(value))) return 'amber';
  if (['Ingresada','Dentro','Ocupado','En proceso','Abierto','Activa'].includes(String(value))) return 'blue';
  if ([true,'Publicado','Disponible','Autorizada','Activo','Resuelto','Retirada'].includes(value as boolean|string)) return 'green';
  return '';
};
const shortDate = new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export function show(value:unknown):string {
  if (value===undefined || value===null || value==='') return '—';
  if (typeof value==='boolean') return value?'Sí':'No';
  if (Array.isArray(value)) return value.map(show).join(', ') || '—';
  const raw=String(value);
  // Las fechas SQL sin hora pueden llegar como medianoche local serializada en UTC.
  const text=/^\d{4}-\d\d-\d\dT\d\d:\d\d:[\d.]+Z$/.test(raw) && Number.isFinite(Date.parse(raw))
    ? new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date(raw)) : raw;
  if (Object.hasOwn(roleNames,text)) return roleNames[text as Role];
  // El servidor ya entrega hora de Chile, incluso cuando se viaja.
  if (/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d[\d:.]*)?$/.test(text)) {
    const d=new Date(text.slice(0,10)+'T00:00:00Z');
    if (Number.isFinite(+d)) return shortDate.format(d)+(text.length>10?' · '+text.slice(11,16):'');
  }
  return text;
}
export function fold(value:string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}
export function filterRows(rows:Row[],keys:string[],term:string,status:string,from:string,to:string) {
  const query=fold(term.trim());
  return rows.filter(row=>{
    if (status && row.estado!==status) return false;
    const date=String(row.fecha||'').slice(0,10);
    if ((from && date<from)||(to && date>to)) return false;
    return !query||keys.some(k=>fold(show(row[k])).includes(query));
  });
}
export function csv(rows:Row[],columns:[string,string][]) {
  const cell=(v:unknown)=>{
    let s=show(v);
    if (/^[\s=+@\-]/.test(s)) s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  return '\uFEFF'+[columns.map(c=>c[1]),...rows.map(row=>columns.map(c=>row[c[0]]))]
    .map(row=>row.map(cell).join(';')).join('\r\n');
}
