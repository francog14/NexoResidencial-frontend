import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { Api, message } from './api';
import { Icon } from './icon';
import { roleNames } from './schema';
import { Router } from '@angular/router';

@Component({selector:'app-login',templateUrl:'./login.html',imports:[ReactiveFormsModule,Icon]})
export class Login {
  api=inject(Api);
  roleNames=roleNames;
  mode: 'login'|'recover'|'reset'=this.api.reset?'reset':'login';
  busy=signal(false);
  error=signal('');
  reveal=false;
  form=new FormGroup({
    correo:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.email]}),
    password:new FormControl('',{nonNullable:true,validators:[Validators.required]})
  });
  constructor() {
    const router=inject(Router);
    if (this.api.user()?.role) void router.navigateByUrl('/',{replaceUrl:true});
    this.change(this.mode,false);
  }
  change(mode:typeof this.mode,clear=true) {
    if (mode!=='reset') this.api.reset=null;
    this.mode=mode;
    this.reveal=false;
    if(clear) this.api.note.set('');
    this.error.set('');
    this.form.controls.password.reset();
    const {correo,password}=this.form.controls;
    mode==='reset'?correo.disable():correo.enable();
    mode==='recover'?password.disable():password.enable();
    password.setValidators(mode==='reset'?[Validators.required,Validators.minLength(10)]:[Validators.required]);
    password.updateValueAndValidity();
  }
  async run(fn:()=>Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);this.error.set('');this.api.note.set('');
    try {await fn();}
    catch (e) {this.error.set(message(e));}
    finally {this.busy.set(false);}
  }
  select(id:number) {void this.run(()=>this.api.enter({membershipId:id},true));}
  leave() {void this.run(()=>this.api.logout());}
  submit() {
    if(this.form.invalid) { this.form.markAllAsTouched(); return; }
    void this.run(async()=>{
      const {correo,password}=this.form.getRawValue();
      if(this.mode==='login') {
        await this.api.enter({correo:correo.trim(),password});
        this.form.controls.password.reset();
      } else if(this.mode==='recover') {
        await this.api.post('auth/recuperar',{correo:correo.trim()});
        this.change('login');
        this.api.note.set('Si tu correo está registrado, recibirás instrucciones para crear una contraseña.');
      } else {
        await this.api.post('auth/restablecer',{token:this.api.reset,password});
        this.change('login');
        this.api.note.set('Contraseña actualizada. Ya puedes ingresar.');
      }
    });
  }
}
