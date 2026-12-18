import { test, expect, Page } from '@playwright/test';

async function entrar(page:Page, nombre:string) {
  await page.goto('/');
  await page.locator('input[type=email]').fill(nombre+'@nexo.test');
  await page.locator('#pass').fill('ParqueDemo!2026');
  await page.getByRole('button',{name:'Ingresar'}).click();
  await expect(page.getByRole('heading',{name:/Hola,/})).toBeVisible();
  await expect(page.locator('.welcome')).toBeVisible();
}

test('Los cuatro perfiles acceden al panel y cierran sesión',async ({page})=>{
  const errors:string[]=[];
  page.on('pageerror', e=>errors.push(e.message));
  for (const name of ['admin','conserje','residente','super']) {
    await entrar(page,name);
    await expect(page.locator('main .panel').first()).toBeVisible();
    await expect(page.locator('.issue')).toHaveCount(0);
    if(name==='residente') await expect(page.locator('nav a[href*="personal"]')).toHaveCount(0);
    if(name==='admin') {
      const links=await page.locator('nav a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')!));
      for(const link of links.filter(l=>l.length>3)) {
        await page.locator('nav a[href="'+link+'"]').click();
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('.loading')).toHaveCount(0);
        await expect(page.locator('.issue')).toHaveCount(0);
      }
    }
    await page.getByRole('button',{name:'Cerrar sesión'}).click();
    await expect(page.locator('input[type=email]')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('Un residente autoriza desde el celular y conserjería registra entrada y salida',async ({page,browser})=>{
  const persona='Visita piloto '+Date.now().toString().slice(-6);
  await page.setViewportSize({width:390,height:844});
  await entrar(page,'residente');
  await expect(page.locator('main .panel').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button',{name:'Abrir menú'}).click();
  await page.locator('nav').getByRole('link',{name:'Visitas',exact:true}).click();
  await page.getByRole('button',{name:'Nueva visita'}).click();
  await page.locator('#input-residenteId').selectOption({label:'Camila Díaz · Torre A · 101'});
  await page.locator('#input-visitante').fill(persona);
  await page.getByRole('button',{name:'Guardar'}).click();
  await expect(page.locator('.notice')).toBeVisible();
  const desk=await browser.newPage({baseURL:'http://127.0.0.1:8080',serviceWorkers:'block'});
  await entrar(desk,'conserje');
  await desk.locator('nav').getByRole('link',{name:'Visitas',exact:true}).click();
  await desk.getByText(persona,{exact:true}).first().click();
  await desk.getByRole('button',{name:'Registrar ingreso'}).click();
  await desk.locator('#input-patente').fill('NX1234');
  await desk.locator('#input-espacioId').selectOption({label:'V-01'});
  await desk.getByRole('button',{name:'Guardar'}).click();
  await expect(desk.locator('.notice')).toBeVisible();
  await desk.locator('nav').getByRole('link',{name:'Ingresos y salidas'}).click();
  await desk.getByText(persona,{exact:true}).first().click();
  await desk.getByRole('button',{name:'Registrar salida'}).click();
  await desk.getByRole('button',{name:'Confirmar'}).click();
  await expect(desk.locator('.notice')).toBeVisible();
  await expect(desk.locator('tr').filter({hasText:persona})).toContainText('Finalizado');
  await desk.close();
});
test('La PWA instala su interfaz y excluye los datos de la API',async ({browser})=>{
  const context=await browser.newContext({serviceWorkers:'allow',baseURL:'http://127.0.0.1:8080'});
  const page=await context.newPage();
  await page.goto('/');
  await expect(page.locator('#pass')).toBeVisible();
  await page.evaluate(async()=>{ await navigator.serviceWorker.ready; });
  const cached=()=>page.evaluate(async()=>{
    const names=await caches.keys();
    const requests=await Promise.all(names.map(async n=>(await caches.open(n)).keys()));
    return requests.flat().map(req=>new URL(req.url).pathname);
  });
  await expect.poll(cached,{timeout:15000}).toContain('/index.html');
  await page.reload();
  await entrar(page,'residente');
  await expect(page.locator('main .panel').first()).toBeVisible();
  expect((await cached()).some(u=>u.startsWith('/api/'))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#pass')).toBeVisible();
  await expect(page.getByRole('button',{name:'Ingresar'})).toBeDisabled();
  await context.close();
});
