import { Field, Page, Role } from './schema';

const building: Role[] = ['ADMIN', 'CONSERJE', 'RESIDENTE'];
const desk: Role[] = ['ADMIN', 'CONSERJE'];
const owners: Role[] = ['ADMIN', 'RESIDENTE'];
const host: Field = {
  key: 'residenteId', label: 'Residente y unidad', type: 'select',
  source: 'residentes', filter: r => r.activo, required: true
};
const plate: Field = { key: 'patente', label: 'Patente', hint: 'Ejemplo: ABCD12' };

export const visits: Page[] = [
  {
    key: 'visitas', title: 'Visitas', roles: building,
    description: 'Autoriza una visita o verifica su horario de ingreso. Se usa la hora de Chile continental.',
    columns: [['visitante','Visitante'], ['unidad','Unidad'], ['tipo','Tipo'], ['desde','Desde'], ['hasta','Hasta'], ['estado','Estado']],
    details: [['responsable','Residente'], ['semana','Días autorizados'], ['nota','Observaciones'], ['creador','Registró'], ['aprobacion','Aprobación telefónica'], ['motivo','Motivo de cierre']],
    create: {
      key: '', label: 'Nueva visita',
      fields: [
        { ...host, filter: r => r.activo && r.autoriza, hint: 'Solo residentes habilitados para autorizar visitas.' },
        { key: 'visitante', label: 'Nombre de la visita', required: true },
        { key: 'tipo', label: 'Tipo de visita', type: 'select', required: true, options: ['Normal','Programada','Frecuente'], default: 'Normal',
          hint: 'Normal permite un ingreso durante las próximas 24 horas. Solo residentes pueden autorizar visitas programadas o frecuentes.' },
        { key: 'desde', label: 'Inicio', type: 'datetime-local', required: true, when: v => v.tipo !== 'Normal' },
        { key: 'hasta', label: 'Término', type: 'datetime-local', required: true, when: v => v.tipo !== 'Normal' },
        { key: 'dias', label: 'Días de la semana', required: true, when: v => v.tipo === 'Frecuente',
          hint: 'Usa números del 1 (lunes) al 7 (domingo). Por ejemplo, 1,3,5. El horario indicado se repite cada día seleccionado.' },
        { key: 'aprobacion', label: 'Aprobación telefónica', when: v => v.tipo === 'Normal',
          hint: 'Solo para conserjería o administración. Indica quién aprobó y la hora de confirmación.' },
        { key: 'nota', label: 'Observaciones', type: 'textarea' }
      ]
    },
    actions: [
      { key: 'ingresar', label: 'Registrar ingreso', roles: desk, when: r => r.puedeIngresar,
        fields: [
          { ...plate, label: 'Patente de visita', hint: 'Si llega a pie, deja ambos campos en blanco.' },
          { key: 'espacioId', label: 'Estacionamiento de visita', type: 'select', source: 'espacios', filter: r => r.estado === 'Disponible' }
        ] },
      { key: 'revocar', label: 'Revocar', roles: owners, when: r => r.puedeRevocar,
        confirm: 'Se impedirán nuevos ingresos. Si la visita ya está dentro, conserjería deberá registrar su salida.' },
      { key: 'rechazar', label: 'Rechazar', roles: desk, when: r => r.puedeIngresar,
        fields: [{ key: 'motivo', label: 'Motivo del rechazo', type: 'textarea', required: true, hint: 'Se anulará la autorización, incluidos los ingresos futuros.' }] }
    ]
  },
  {
    key: 'ingresos', title: 'Ingresos y salidas', roles: building,
    description: 'Consulta quién está dentro, las alertas de permanencia y las salidas registradas.',
    columns: [['visitante','Visitante'], ['unidad','Unidad'], ['fecha','Ingreso'], ['patente','Patente'], ['espacio','Espacio'], ['limite','Límite'], ['alerta','Alerta'], ['estado','Estado']],
    details: [['salida','Salida'], ['responsable','Residente'], ['recibio','Registró el ingreso'], ['despidio','Registró la salida'],
      ['tiempo','Permanencia'], ['regla','Regla aplicada'], ['extension','Extensión'], ['exceso','Exceso de tiempo']],
    actions: [
      { key: 'salir', label: 'Registrar salida', roles: desk, when: r => r.estado === 'Dentro', confirm: '¿Confirmas la salida de esta visita?' },
      { key: 'ampliar', label: 'Extender plazo', roles: ['ADMIN'], when: r => r.extensible, fields: [
        { key: 'minutos', label: 'Minutos adicionales', type: 'number', required: true, min: 1, hint: 'Una extensión antes de vencer. Consulta el máximo en la regla aplicada.' },
        { key: 'motivo', label: 'Justificación', type: 'textarea', required: true }
      ] }
    ]
  },
  {
    key: 'espacios', title: 'Estacionamientos', roles: desk,
    description: 'Asigna un espacio al registrar el ingreso desde Visitas.',
    columns: [['codigo','Espacio'], ['estado','Estado'], ['patente','Patente'], ['unidad','Unidad'], ['limite','Límite'], ['alerta','Alerta']],
    create: { key: '', label: 'Nuevo espacio', roles: ['ADMIN'], fields: [{ key: 'codigo', label: 'Código del espacio', required: true, hint: 'Ejemplo: V-01' }] },
    actions: [
      { key: 'desactivar', label: 'Desactivar', roles: ['ADMIN'], when: r => r.estado === 'Disponible', confirm: '¿Retirar este espacio de la lista de disponibles?' },
      { key: 'activar', label: 'Activar', roles: ['ADMIN'], when: r => r.estado === 'Inactivo', confirm: '¿Volver a habilitar este espacio?' }
    ]
  },
  {
    key: 'vehiculos', title: 'Vehículos', roles: building,
    description: 'Vehículos de residentes asociados a cada unidad.',
    columns: [['patente','Patente'], ['unidad','Unidad'], ['responsable','Residente'], ['marca','Marca'], ['modelo','Modelo'], ['color','Color'], ['estado','Estado']],
    create: { key: '', label: 'Registrar vehículo', roles: owners, fields: [
      host, { ...plate, required: true }, { key: 'marca', label: 'Marca' }, { key: 'modelo', label: 'Modelo' }, { key: 'color', label: 'Color' }
    ] },
    actions: [{ key: 'retirar', label: 'Dar de baja', roles: owners, when: r => r.estado === 'Activo', confirm: '¿Desvincular este vehículo de la unidad? Se conservará el historial.' }]
  }
];
