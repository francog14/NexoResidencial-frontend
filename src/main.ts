import { Component, inject, isDevMode, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { CanActivateFn, provideRouter, Router, RouterOutlet, withHashLocation } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { Api } from './app/api';
import { pages } from './app/catalog';
import { Login } from './app/login';
import { Shell } from './app/shell';

@Component({selector:'app-root',imports:[RouterOutlet],template:'<router-outlet />'})
class App {}

const authorized:CanActivateFn = route => {
  const user = inject(Api).user();
  const router = inject(Router);
  if (!user?.role) return router.parseUrl('/acceso');
  const key = route.paramMap.get('page');
  return !key || pages.some(p => p.key === key && p.roles.includes(user.role!))
    || router.parseUrl('/');
};
bootstrapApplication(App, {
  providers:[
    provideHttpClient(),
    provideAppInitializer(() => inject(Api).restore()),
    provideRouter([
      {path:'acceso',component:Login},
      {path:'',pathMatch:'full',component:Shell,canActivate:[authorized]},
      {path:':page',component:Shell,canActivate:[authorized]},
      {path:'**',redirectTo:''}
    ],withHashLocation()),
    provideServiceWorker('ngsw-worker.js',{enabled:!isDevMode(),registrationStrategy:'registerWhenStable:5000'})
  ]
}).catch(() => {
  const node = document.querySelector('app-root');
  if (node) node.textContent='No se pudo abrir NexoResidencial. Revisa la conexión y vuelve a cargar la página.';
});
