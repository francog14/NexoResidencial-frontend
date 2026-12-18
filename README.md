# NexoResidencial para la web

Aplicación Angular 21 para residentes, conserjería, administración y soporte. Se puede instalar en teléfonos y computadores compatibles. Las operaciones y consultas requieren conexión.

## Abrir la demostración en Windows

Usa dos carpetas hermanas, `NexoResidencial-frontend` y `NexoResidencial-backend`. Se requieren Node.js 24, npm, un JDK compatible con Java 25 y los binarios de MySQL Server 8.0. Desde la carpeta del frontend, ejecuta estos comandos en PowerShell.

```powershell
npm ci
npm run build
Set-Location ..\NexoResidencial-backend
.\mvnw.cmd package
.\demo.ps1 -Action Start
```

Abre [la demo](http://localhost:8080). Consulta el README del backend para las credenciales y la configuración local. Usa exclusivamente datos ficticios en la demo.

Para detenerla ejecuta este comando en la carpeta del backend.

```powershell
.\demo.ps1 -Action Stop
```

Si los servicios ya estaban en ejecución cuando compilaste por primera vez, reinícialos para que Spring detecte el directorio de archivos estáticos.

## Desarrollo y pruebas

Ejecuta los siguientes comandos en el frontend con el backend de demostración iniciado.

| Comando | Resultado |
| --- | --- |
| `npm start` | Abre [Angular en desarrollo](http://localhost:4200). El proxy reenvía las rutas de API al puerto 8080. |
| `npm test` | Comprueba los filtros, las exportaciones y el catálogo con Vitest. |
| `npm run build` | Genera la PWA en `dist/nexoresidencial/browser`. |
| `npm run test:e2e` | Usa Chrome instalado y la demostración en el puerto 8080, con la PWA compilada. Requiere que el espacio V-01 esté disponible. Crea registros de prueba. |

La versión de desarrollo no registra el service worker. Para verificar la instalación, usa la versión compilada en localhost o en un dominio HTTPS. En Chrome, selecciona la opción de instalación del sitio. En Safari para iPhone, usa Compartir y Agregar a inicio.

## Primer recorrido

1. Como residente, abre **Visitas** y selecciona **Nueva visita**. Una autorización normal permite un ingreso durante las próximas 24 horas. Para visitas frecuentes define el rango y los días de la semana.
2. Cierra sesión y entra como conserje. En **Visitas**, busca a la persona, pulsa **Ver** y selecciona **Registrar ingreso**. Si viene en auto, registra la patente y el espacio disponible. Para una visita a pie deja ambos campos vacíos.
3. En **Ingresos y salidas**, abre el detalle y elige **Registrar salida**. Revisa la disponibilidad en **Estacionamientos**.
4. En **Encomiendas**, elige el departamento antes del destinatario. Al entregar el paquete, abre el detalle del registro y guarda quién lo retiró.
5. Como administrador, publica un comunicado, responde una solicitud y comprueba el historial de acciones en **Auditoría**. Los cambios de duración en **Configuración** se aplican a ingresos posteriores.
6. Usa el icono de descarga para obtener un CSV de las filas filtradas de administración. La impresión incluye la página actual. Resguarda los archivos con datos personales.

La campana abre las notificaciones y el avatar permite actualizar el teléfono o la contraseña. Si tienes varios accesos, revisa siempre la comunidad y el rol activos en la parte superior.

## Organización del código

- `src/main.ts` registra el enrutamiento y la PWA. Las rutas usan el fragmento de la URL.
- `src/app/api.ts` gestiona el acceso a `/api/v1`, la cookie de sesión del servidor y los tokens CSRF en memoria.
- `src/app/shell.ts` y `home.ts` presentan las opciones del rol y los indicadores.
- `community.ts`, `visits.ts` y `operations.ts` definen campos, columnas y acciones de los módulos. `resource.ts` permite consultar listas y enviar formularios reactivos.
- `ngsw-config.json` precarga archivos estáticos y excluye los endpoints de la API de la navegación. El backend valida los permisos y el edificio en cada operación.
- `scripts/icons.ps1` vuelve a generar los iconos PNG en Windows. El servidor de producción usa HTTPS y entrega la API y la interfaz en el mismo origen, según la configuración del backend.
