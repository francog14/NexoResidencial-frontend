import { Component, DestroyRef, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormRecord, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, message } from './api';
import { Icon } from './icon';
import { show, statusClass, filterRows, csv } from './catalog';
import { Action, Field, Page, Row } from './schema';

@Component({selector:'app-resource',templateUrl:'./resource.html',imports:[ReactiveFormsModule, Icon, RouterLink]})
export class Resource {
  api=inject(Api);
  page=input.required<Page>();
  changed=output<void>();
  role=this.api.user()!.role!;
  rows=signal<Row[]>([]);
  fields=computed(()=>[...this.page().columns,...(this.page().details||[])]);
  create=computed(()=>this.allowed(this.page().create)?this.page().create:undefined);
  single=computed(()=>['ajustes','perfil'].includes(this.page().key));
  term=signal('');
  status=signal('');
  from=signal('');
  to=signal('');
  number=signal(1);
  limit=20;
  loading=signal(false);
  issue=signal('');
  success=signal('');
  statuses=computed(()=>[...new Set(this.rows().map(r=>r.estado).filter(Boolean))]);
  dated=computed(()=>this.page().columns.some(c=>c[0]==='fecha'));
  results=computed(()=>filterRows(this.rows(),this.fields().map(c=>c[0]),this.term(),this.status(),this.from(),this.to()));
  filtered=computed(()=>!!(this.term()||this.status()||this.from()||this.to()));
  total=computed(()=>Math.max(1,Math.ceil(this.results().length/this.limit)));
  index=computed(()=>Math.min(this.number(),this.total()));
  shown=computed(()=>this.results().slice((this.index()-1)*this.limit,this.index()*this.limit));
  selected=signal<Row|null>(null);
  action=signal<Action|null>(null);
  dialog=viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  saving=signal(false);
  preparing=signal(false);
  error=signal('');
  sources=signal<Record<string,Row[]>>({});
  form=new FormRecord<FormControl<any>>({});
  show=show;
  statusClass=statusClass;
  private destroy=inject(DestroyRef);
  private version=0;
  private batch=0;

  ngOnInit() {
    void this.load();
    if(['ingresos','espacios','avisos','visitas'].includes(this.page().key)){
      const clock=setInterval(()=>{
        if(!document.hidden && !this.dialog().nativeElement.open && this.api.online()) void this.load();
      },45000);
      this.destroy.onDestroy(()=>clearInterval(clock));
    }
  }
  async load(){
    const batch=++this.batch;
    this.issue.set('');this.loading.set(true);
    try {
      const rows=await this.api.list(this.page().key);
      if (batch===this.batch) this.rows.set(rows);
    } catch (e) { if(batch===this.batch) this.issue.set(message(e)); }
    finally { if(batch===this.batch) this.loading.set(false); }
  }
  clear(){
    this.term.set('');this.status.set('');this.from.set('');this.to.set('');this.number.set(1);
  }
  allowed(action?:Action,row:Row={}){
    return !!action && (!action.roles || action.roles.includes(this.role)) && (!action.when || action.when(row));
  }
  actions(row:Row){return (this.page().actions||[]).filter(a=>this.allowed(a,row));}
  tag(key:string,value:unknown){
    return (key==='estado'||key==='alerta'||key==='prioridad'||typeof value==='boolean') && value!=='';
  }
  print(){window.print();}
  download(){
    const blob=new Blob([csv(this.results(),this.fields())],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='nexo-'+this.page().key+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  open(row:Row|null,action:Action|null=null){
    this.selected.set(row);this.success.set('');
    if(!this.dialog().nativeElement.open) this.dialog().nativeElement.showModal();
    this.dialog().nativeElement.scrollTop=0;
    void this.prepare(action);
  }
  close(){
    if (this.saving()) return;
    this.version++;
    this.dialog().nativeElement.close();
    this.action.set(null);this.selected.set(null);
    this.form=new FormRecord<FormControl<any>>({});
  }
  private async prepare(action:Action|null){
    const v=++this.version;
    this.action.set(action);this.error.set('');this.sources.set({});
    this.preparing.set(false);
    this.form=new FormRecord<FormControl<any>>({});
    if (!action) return;
    const keys=new Set<string>();
    for (const f of action.fields||[]) {
      if(f.source) keys.add(f.source);
      const initial=action.prefill?this.selected()?.[f.key]:undefined;
      const value=initial??f.default??(f.type==='checkbox'?false:f.type==='multiselect'?[]:f.type==='select'?null:'');
      const validators=[];
      if(f.required) validators.push(f.type==='checkbox'?Validators.requiredTrue:Validators.required);
      if(f.type==='email') validators.push(Validators.email);
      if(f.min!==undefined) validators.push(Validators.min(f.min));
      if(f.max!==undefined) validators.push(Validators.max(f.max));
      this.form.addControl(f.key,new FormControl(value,validators));
    }
    if(!keys.size) return;
    this.preparing.set(true);
    try {
      const choices=await Promise.all([...keys].map(async key=>[key,await this.api.list(key)] as const));
      if(v===this.version) this.sources.set(Object.fromEntries(choices));
    } catch(e){ if(v===this.version) this.error.set(message(e)); }
    finally { if(v===this.version) this.preparing.set(false); }
  }
  visible(f:Field){
    if(this.page().key==='visitas' && f.key==='aprobacion' && this.role==='RESIDENTE') return false;
    return !f.when || f.when(this.form.getRawValue());
  }
  options(f:Field):Row[] {
    if(f.source) return (this.sources()[f.source]||[]).filter(r=>!f.filter||f.filter(r,this.form.getRawValue()));
    const opts=this.page().key==='visitas'&&f.key==='tipo'&&this.role!=='RESIDENTE'?['Normal']:f.options;
    return (opts||[]).map(label=>({label,id:label}));
  }
  toggle(f:Field,id:unknown){
    const c=this.form.controls[f.key];
    c.setValue(c.value.includes(id)?c.value.filter((x:unknown)=>x!==id):[...c.value,id]);
    c.markAsTouched();
  }
  syncChoices(){
    for (const f of this.action()?.fields||[]) {
      if (!f.filter) continue;
      const c=this.form.controls[f.key],ids=this.options(f).map(o=>o.id);
      if(f.type==='multiselect') c.setValue(c.value.filter((v:unknown)=>ids.includes(v)));
      else if(!ids.includes(c.value)) c.setValue(null);
    }
  }
  async save() {
    const action=this.action(),page=this.page().key;
    if(!action||this.saving()||this.preparing()) return;
    this.error.set('');
    const body:Row={};
    this.syncChoices();
    this.form.markAllAsTouched();
    for (const f of action.fields||[]) {
      if(!this.visible(f)) continue;
      const ctrl=this.form.controls[f.key];
      let value=ctrl.value;
      if(typeof value==='string'&&f.type!=='password') value=value.trim();
      if(ctrl.invalid || (f.required && value==='')) {
        this.error.set('Revisa el campo «'+f.label+'».');
        document.getElementById('input-'+f.key)?.focus();
        return;
      }
      body[f.key]=value===''?null:f.type==='number'?Number(value):value;
    }
    const path=action.key?page+'/'+this.selected()!.id+'/'+action.key:page;
    this.saving.set(true);
    try {
      await this.api.post(path,body);
      this.saving.set(false);this.close();
      if(page==='perfil' && action.key==='clave') {
        this.api.clear('Contraseña actualizada. Inicia sesión de nuevo.');
        return;
      }
      this.success.set('Cambios guardados.');
      this.clear();this.changed.emit();
      if(page==='ajustes') await this.api.restore();
      await this.load();
    } catch(e){this.error.set(message(e));}
    finally {this.saving.set(false);}
  }
}
