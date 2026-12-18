import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Api, message } from './api';
import { nav, pageFor, pages } from './catalog';
import { Icon } from './icon';
import { roleNames } from './schema';
import { Home } from './home';
import { Resource } from './resource';

@Component({
  selector:'app-shell',templateUrl:'./shell.html',
  imports:[RouterLink, RouterLinkActive, Icon, Home, Resource],
  host:{'(document:keydown.escape)':'open=false'}
})
export class Shell {
  api=inject(Api);
  user=this.api.user;
  roleNames=roleNames;
  route=inject(ActivatedRoute);
  params=toSignal(this.route.paramMap,{requireSync:true});
  key=computed(()=>this.params().get('page')||'inicio');
  current=computed(()=>pages.filter(p=>p.key===this.key() && p.roles.includes(this.user()?.role!)));
  groups=computed(()=>nav.map(g=>({
    label:g.label,items:g.keys.map(pageFor).filter(p=>p?.roles.includes(this.user()?.role!))
  })).filter(g=>g.items.length));
  unread=signal(0);
  error=signal('');
  busy=signal(false);
  open=false;
  private destroyed=inject(DestroyRef);
  initials=computed(()=>this.user()?.nombre.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());
  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params=>{
      const page=pageFor(params.get('page')||'');
      document.title=(page?.title||'Inicio')+' · NexoResidencial';
      window.scrollTo(0,0);
      this.open=false;
    });
    const timer=setInterval(()=>{ if (!document.hidden) void this.refresh(); },45000);
    this.destroyed.onDestroy(()=>clearInterval(timer));
    void this.refresh();
  }
  async refresh(){
    if (!this.user()?.role || this.user()?.role==='SUPER') return;
    try { this.unread.set((await this.api.list('avisos')).filter(row=>!row.leido).length); }
    catch { this.unread.set(0); }
  }
  async change(id?:string) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      if (id) {
        await this.api.enter({membershipId:Number(id)},true);
        location.reload();
      } else await this.api.logout();
    } catch (e) { this.error.set(message(e)); }
    finally { this.busy.set(false); }
  }
}
