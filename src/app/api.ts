import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Row, User } from './schema';

const base='/api/v1/';
export function message(error:unknown) {
  if (error instanceof HttpErrorResponse) {
    if (!error.status || [502,504].includes(error.status)) return 'No hay conexión con el servidor. Vuelve a intentarlo.';
    if (typeof error.error?.message === 'string') return error.error.message;
    if (error.status === 403) return 'Acceso denegado. Actualiza la página para comprobar tus permisos.';
    if (error.status === 409) return 'Los datos cambiaron. Actualiza la página y vuelve a intentarlo.';
    if (error.status === 400) return 'Revisa los datos ingresados.';
  }
  return 'No se pudo completar la operación. Inténtalo de nuevo.';
}
@Injectable({providedIn:'root'})
export class Api {
  private http=inject(HttpClient);
  private router=inject(Router);
  private token='';
  readonly user=signal<User|null>(null);
  readonly note=signal('');
  readonly online=signal(navigator.onLine);
  reset=new URLSearchParams(location.search).get('token');

  constructor() {
    window.addEventListener('online',()=>this.online.set(true));
    window.addEventListener('offline',()=>this.online.set(false));
    if (this.reset) history.replaceState({},'',location.pathname+'#/acceso');
  }
  private get<T>(key:string) {
    return firstValueFrom(this.http.get<T>(base+key,{timeout:15000}));
  }
  async restore() {
    try {
      if (!this.reset) this.user.set(await this.get<User>('auth/me'));
    } catch (e) {
      if (!(e instanceof HttpErrorResponse && e.status===401)) this.note.set(message(e));
    }
  }
  private check(e:unknown,key:string):never {
    if (e instanceof HttpErrorResponse && e.status===403) this.token='';
    if (e instanceof HttpErrorResponse && e.status===401 && key!=='auth/login') {
      this.clear('La sesión terminó. Ingresa de nuevo para continuar.');
    }
    throw e;
  }
  async list(key:string) {
    try { return await this.get<Row[]>(key); }
    catch (e) { return this.check(e,key); }
  }
  async post<T=unknown>(key:string,body:Row={}) {
    try {
      if (!this.token) this.token=(await this.get<{token:string}>('auth/csrf')).token;
      return await firstValueFrom(this.http.post<T>(base+key,body,{
        headers:{'X-CSRF-TOKEN':this.token},timeout:25000
      }));
    } catch (e) {
      return this.check(e,key);
    } finally {
      if (key.startsWith('auth/')) this.token='';
    }
  }
  clear(note='') {
    this.token='';
    this.user.set(null);
    this.note.set(note);
    void this.router.navigateByUrl('/acceso',{replaceUrl:true});
  }
  async logout() {
    await this.post('auth/logout');
    this.clear();
  }
  async enter(body:Row,context=false) {
    const user=await this.post<User>(context?'auth/contexto':'auth/login',body);
    this.user.set(user);
    this.note.set('');
    if (user.role) await this.router.navigateByUrl('/',{replaceUrl:true});
  }
}
