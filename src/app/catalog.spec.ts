import {describe, expect, it} from 'vitest';
import {pages, csv, filterRows, show} from './catalog';

describe('Catálogo de NexoResidencial',()=>{
  it('asigna una sola ruta por módulo y resuelve los selectores',()=>{
    const keys=pages.map(p=>p.key);
    expect(new Set(keys).size).toBe(keys.length);
    for(const p of pages) for(const a of [p.create,...(p.actions||[])]) {
      for(const f of a?.fields||[]) if(f.source) expect(keys).toContain(f.source);
    }
  });
  it('filtra por fecha, estado y nombre sin distinción de tildes',()=>{
    const rows=[{nombre:'Díaz',estado:'Dentro',fecha:'2026-01-31T12:30:00'}];
    expect(filterRows(rows,['nombre'],'diaz','Dentro','2026-01-31','2026-01-31')).toHaveLength(1);
    expect(filterRows(rows,['nombre'],'diaz','Dentro','2026-02-01','')).toHaveLength(0);
  });
  it('muestra la fecha de ingreso según el calendario de Chile',()=>{
    expect(show('2026-10-18T03:00:00.000Z')).toEqual(show('2026-10-18'));
  });
  it('conserva la hora local y trata las fórmulas como texto',()=>{
    expect(show('2026-01-31T21:41:00')).toContain('21:41');
    expect(csv([{v:'=1+1'}],[['v','Origen']])).toContain("'=1+1");
  });
});
