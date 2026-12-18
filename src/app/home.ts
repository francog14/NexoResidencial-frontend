import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api,message } from './api';
import { Icon } from './icon';
import { Row } from './schema';
import { pageFor,show,statusClass } from './catalog';

@Component({selector:'app-home',imports:[RouterLink,Icon],templateUrl:'./home.html'})
export class Home {
  api=inject(Api);
  user=this.api.user()!;
  super=this.user.role==='SUPER';
  data=signal<Record<string,Row[]>>({});
  loading=signal(false);
  error=signal('');
  today=signal('');
  pageFor=pageFor;
  show=show;
  statusClass=statusClass;
  dateFmt=new Intl.DateTimeFormat('es-CL',{
    weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'America/Santiago'
  });
  keys=['edificios','ingresos','visitas','espacios','encomiendas','solicitudes','incidentes','comunicados']
    .filter(key=>pageFor(key)?.roles.includes(this.user.role!));
  heading=this.user.role==='CONSERJE'?'Resumen de conserjería':this.super?'Mis comunidades':'Resumen de hoy';
  actions=this.super?['edificios']:this.user.role==='RESIDENTE'?['visitas','solicitudes']:['ingresos','encomiendas'];
  inside=computed(()=>this.list('ingresos').filter(r=>r.estado==='Dentro'));
  alerts=computed(()=>this.inside().filter(r=>!!r.alerta).sort((a,b)=>String(a.limite).localeCompare(String(b.limite))));
  notices=computed(()=>this.list('comunicados').filter(r=>r.estado==='Publicado').sort((a,b)=>Number(b.importante)-Number(a.importante)));
  recent=computed(()=>this.keys.filter(k=>['ingresos','encomiendas','solicitudes','incidentes'].includes(k)).flatMap(
    key=>this.list(key).slice(0,10).map(row=>({row,key,title:row.titulo||row.visitante||row.empresa||pageFor(key).title}))
  ).sort((a,b)=>String(b.row.fecha).localeCompare(String(a.row.fecha))).slice(0,6));
  metrics=computed(()=>{
    const data=[
      ['ingresos','Visitas dentro',this.inside().length,'mint'],
      ['ingresos','Vehículos de visita',this.inside().filter(r=>!!r.patente).length,'blue'],
      ['espacios','Espacios libres',this.list('espacios').filter(r=>r.estado==='Disponible').length,'violet'],
      ['encomiendas','Por retirar',this.list('encomiendas').filter(r=>r.estado==='Recibida').length,'amber'],
      ['solicitudes','Casos abiertos',this.list('solicitudes').filter(r=>!['Cerrado','Resuelto','Rechazado'].includes(r.estado)).length,'coral'],
      ['incidentes','Incidentes',this.list('incidentes').length,'slate']
    ] as const;
    return data.filter(m=>this.keys.includes(m[0]));
  });
  list(key:string) {return this.data()[key]||[];}
  constructor(){
    void this.load();
    const timer=setInterval(()=>{if(!document.hidden && this.api.online()) void this.load();},45000);
    inject(DestroyRef).onDestroy(()=>clearInterval(timer));
  }
  async load(){
    if (this.loading()) return;
    this.loading.set(true);this.error.set('');
    this.today.set(this.dateFmt.format(new Date()));
    try {
      const results=await Promise.all(this.keys.map(async k=>[k,await this.api.list(k)] as const));
      this.data.set(Object.fromEntries(results));
    } catch (e) { this.error.set(message(e)); }
    finally {this.loading.set(false);}
  }
}
