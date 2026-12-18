import { Page, Field, Action, Role } from './schema';

const admin: Role[] = ['ADMIN'];
const staff: Role[] = ['ADMIN','CONSERJE'];
const members: Role[] = [...staff,'RESIDENTE'];
const name: Field = { key:'nombre', label:'Nombre', required:true };
const address: Field = { key:'direccion', label:'Dirección', required:true };
const phone: Field = { key:'telefono', label:'Teléfono', type:'tel' };
const email: Field = { key:'correo', label:'Correo electrónico', type:'email', required:true };
const password: Field = {
  key:'clave', label:'Contraseña inicial', type:'password',
  hint:'Para una cuenta nueva usa al menos 10 caracteres. Si el correo ya tiene cuenta, conserva su contraseña.'
};
const active: Field = { key:'activo', label:'Activo', type:'checkbox' };
const authorization: Field = { key:'autoriza', label:'Puede autorizar visitas', type:'checkbox' };
const plan: Field = { key:'plan', label:'Plan', required:true, default:'Piloto' };
const state: Action = { key:'estado', label:'Cambiar estado', roles:admin, prefill:true, fields:[active] };

export const community: Page[] = [
  {
    key:'edificios', title:'Edificios', roles:['SUPER'],
    description:'Administra las comunidades y sus licencias.',
    columns:[['nombre','Comunidad'],['direccion','Dirección'],['plan','Plan'],['unidades','Unidades'],['activo','Activo']],
    create:{ key:'', label:'Nuevo edificio', fields:[name,address,plan,
      { key:'administrador',label:'Nombre de quien administrará el edificio',required:true },email,password] },
    actions:[{ key:'licencia',label:'Editar licencia',prefill:true,fields:[plan,active] }]
  },
  {
    key:'residentes',title:'Residentes',roles:members,
    description:'Consulta quién vive en cada departamento y quién puede autorizar visitas.',
    columns:[['nombre','Residente'],['unidad','Departamento'],['relacion','Relación'],['telefono','Teléfono'],['activo','Activo']],
    details:[['correo','Correo'],['ingreso','Desde'],['termino','Hasta'],['autoriza','Autoriza visitas'],['acceso','Acceso']],
    create:{ key:'', label:'Nuevo residente', roles:admin, fields:[name,
      {key:'unidadId', label:'Departamento',type:'select',source:'unidades',filter:r=>!!r.activo,required:true},
      {key:'relacion', label:'Relación',type:'select',options:['Propietario','Arrendatario','Integrante'],required:true},
      {key:'ingreso',label:'Fecha de ingreso',type:'date',hint:'Si queda vacía, se registrará la fecha de hoy.'},
      phone,{...email,required:false},authorization,
      {key:'cuenta',label:'Habilitar cuenta con el correo indicado',type:'checkbox',default:true},
      {...password,when:v=>!!v.cuenta}] },
    actions:[
      {key:'editar',label:'Editar permisos',roles:admin,prefill:true,when:r=>!!r.activo,fields:[phone,authorization]},
      {key:'terminar',label:'Finalizar residencia',roles:admin,when:r=>!!r.activo,
        confirm:'Se cerrará la residencia y se retirará el acceso asociado a esta unidad. ¿Continuar?'}
    ]
  },
  {
    key:'torres',title:'Torres',roles:staff,description:'Organiza los bloques del edificio.',
    columns:[['nombre','Nombre']],
    create:{key:'',label:'Nueva torre',roles:admin,fields:[name]},
    actions:[{key:'editar',label:'Renombrar',roles:admin,fields:[name],prefill:true}]
  },
  {
    key:'unidades',title:'Departamentos',roles:members,
    description:'Consulta las unidades, sus estacionamientos y bodegas.',
    columns:[['torre','Torre'],['numero','Número'],['piso','Piso'],['estacionamiento','Estacionamiento'],['bodega','Bodega'],['activo','Activo']],
    create:{key:'',label:'Nuevo departamento',roles:admin,fields:[
      {key:'torreId',label:'Torre',type:'select',source:'torres',required:true},
      {key:'numero',label:'Número',required:true},{key:'piso',label:'Piso'},
      {key:'estacionamiento',label:'Estacionamiento privado'},{key:'bodega',label:'Bodega'}]},
    actions:[state]
  },
  {
    key:'personal',title:'Personal',roles:admin,
    description:'Gestiona los accesos de administración y conserjería.',
    columns:[['nombre','Nombre'],['rol','Rol'],['correo','Correo'],['telefono','Teléfono'],['activo','Activo']],
    create:{key:'',label:'Agregar personal',fields:[name,email,phone,
      {key:'rol',label:'Rol',type:'select',options:['CONSERJE','ADMIN'],required:true},password]},
    actions:[state]
  },
  {
    key:'ajustes',title:'Configuración',roles:admin,
    description:'Los cambios de tiempo se aplican al próximo ingreso de cada vehículo.',
    columns:[['nombre','Comunidad'],['limiteMin','Límite (min)'],['avisoMin','Aviso previo (min)'],['extensionMin','Extensión (min)']],
    details:[['direccion','Dirección'],['contacto','Contacto'],['telefonoVisita','Autorización telefónica']],
    actions:[{key:'editar',label:'Editar configuración',prefill:true,fields:[
      name,address,{key:'contacto',label:'Contacto'},
      {key:'limiteMin',label:'Minutos por ingreso',type:'number',min:1,max:10080,required:true,hint:'420 minutos equivalen a 7 horas.'},
      {key:'avisoMin',label:'Minutos de aviso previo',type:'number',min:0,required:true},
      {key:'extensionMin',label:'Extensión máxima en minutos',type:'number',min:0,max:1440,required:true,hint:'Usa 0 para desactivar las extensiones.'},
      {key:'telefonoVisita',label:'Permitir autorización telefónica',type:'checkbox'}]}]
  },
  {
    key:'avisos',title:'Notificaciones',roles:members,description:'Revisa las últimas novedades que requieren tu atención.',
    columns:[['titulo','Asunto'],['mensaje','Mensaje'],['fecha','Fecha'],['leido','Leído']],
    actions:[{key:'leer',label:'Marcar como leído',when:r=>!r.leido}]
  },
  {
    key:'auditoria',title:'Auditoría',roles:admin,description:'Las últimas 1.000 acciones registradas en tu comunidad.',
    columns:[['fecha','Fecha'],['responsable','Responsable'],['accion','Acción'],['entidad','Registro'],['registro','N.º']],
    details:[['detalle','Detalle']]
  },
  {
    key:'perfil',title:'Mi perfil',roles:[...members,'SUPER'],description:'Mantén tus datos de contacto y tu contraseña al día.',
    columns:[['nombre','Nombre'],['correo','Correo electrónico'],['telefono','Teléfono']],
    actions:[
      {key:'telefono',label:'Editar teléfono',prefill:true,fields:[phone]},
      {key:'clave',label:'Cambiar contraseña',fields:[
        {key:'actual',label:'Contraseña actual',type:'password',required:true},
        {key:'nueva',label:'Nueva contraseña',type:'password',required:true,hint:'Mínimo 10 caracteres. Al guardar deberás iniciar sesión de nuevo.'}
      ]}
    ]
  }
];
