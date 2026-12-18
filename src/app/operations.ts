import { Action, Field, Page, Role, Row } from './schema';

const personal: Role[] = ['ADMIN', 'CONSERJE'];
const comunidad: Role[] = [...personal, 'RESIDENTE'];
const unidad: Field = {
  key: 'unidadId', label: 'Departamento', type: 'select', source: 'unidades', required: true,
  filter: u => !!u.activo
};
const prioridad: Field = {
  key: 'prioridad', label: 'Prioridad', type: 'select', required: true,
  options: ['Baja', 'Normal', 'Alta', 'Urgente'], default: 'Normal'
};
const titulo: Field = { key: 'titulo', label: 'Asunto', required: true };
const descripcion: Field = { key: 'descripcion', label: 'Descripción', type: 'textarea', required: true };
const comentario: Field = { key: 'comentario', label: 'Comentario', type: 'textarea', required: true };
const motivo: Field = { key: 'motivo', label: 'Motivo', type: 'textarea', required: true };
const pendiente = (r: Row) => r.estado === 'Recibida';
const terminado = (r: Row) => ['Resuelto', 'Rechazado', 'Cerrado'].includes(r.estado);
const reabrir: Action = {
  key: 'reabrir', label: 'Reabrir caso', when: terminado, fields: [{ ...comentario, label: 'Motivo de reapertura' }]
};

export const operations: Page[] = [
  {
    key: 'encomiendas', title: 'Encomiendas', roles: comunidad,
    description: 'Encomiendas pendientes de retiro e historial de entregas.',
    columns: [
      ['empresa', 'Transportista'], ['destinatario', 'Destinatario'], ['unidad', 'Departamento'],
      ['fecha', 'Recepción'], ['estado', 'Estado']
    ],
    details: [
      ['observaciones', 'Observaciones'], ['recibidoPor', 'Recibió en conserjería'],
      ['retiradoPor', 'Retiró'], ['finalizadoPor', 'Registró el cierre'],
      ['finalizadoEn', 'Fecha de cierre'], ['motivo', 'Motivo']
    ],
    create: {
      key: '', label: 'Recibir encomienda', roles: personal, fields: [
        unidad,
        { key: 'residenteId', label: 'Destinatario', type: 'select', source: 'residentes', required: true,
          filter: (r, values) => !!r.activo && Number(r.unidadId) === Number(values.unidadId),
          hint: 'Primero selecciona el departamento.' },
        { key: 'empresa', label: 'Empresa de transporte', required: true },
        { key: 'observaciones', label: 'Observaciones', type: 'textarea' }
      ]
    },
    actions: [
      { key: 'retirar', label: 'Registrar retiro', roles: personal, when: pendiente,
        fields: [{ key: 'retiradoPor', label: 'Nombre de quien retira', required: true }] },
      { key: 'devolver', label: 'Registrar devolución', roles: personal, when: pendiente, fields: [motivo] },
      { key: 'cancelar', label: 'Anular registro', roles: personal, when: pendiente, fields: [motivo] }
    ]
  },
  {
    key: 'solicitudes', title: 'Solicitudes', roles: ['ADMIN', 'RESIDENTE'],
    description: 'Reclamos y solicitudes con las respuestas de administración.',
    columns: [
      ['titulo', 'Asunto'], ['unidad', 'Departamento'], ['categoria', 'Categoría'],
      ['prioridad', 'Prioridad'], ['estado', 'Estado'], ['actualizadoEn', 'Actualización']
    ],
    details: [
      ['tipo', 'Tipo'], ['autor', 'Solicitante'], ['fecha', 'Creación'],
      ['descripcion', 'Descripción'], ['historial', 'Seguimiento']
    ],
    create: {
      key: '', label: 'Nueva solicitud', roles: ['RESIDENTE'], fields: [
        unidad,
        { key: 'tipo', label: 'Tipo', type: 'select', required: true, options: ['Solicitud', 'Reclamo'], default: 'Solicitud' },
        { key: 'categoria', label: 'Categoría', type: 'select', required: true,
          options: ['Ruido', 'Limpieza', 'Ascensor', 'Seguridad', 'Estacionamiento', 'Espacios comunes', 'Mantención', 'Otro'] },
        titulo, descripcion
      ]
    },
    actions: [
      { key: 'responder', label: 'Responder', roles: ['ADMIN'], prefill: true, when: r => !terminado(r),
        fields: [
          { key: 'estado', label: 'Estado', type: 'select', required: true,
            options: ['Pendiente', 'En revisión', 'En proceso', 'Resuelto', 'Rechazado', 'Cerrado'] },
          prioridad, { ...comentario, label: 'Respuesta al residente' }
        ] },
      { key: 'comentar', label: 'Agregar comentario', roles: ['RESIDENTE'], when: r => !terminado(r), fields: [comentario] },
      reabrir
    ]
  },
  {
    key: 'comunicados', title: 'Comunicados', roles: comunidad,
    description: 'Información de administración para la comunidad.',
    columns: [
      ['titulo', 'Asunto'], ['fecha', 'Publicación'], ['destino', 'Destinatarios'],
      ['importante', 'Importante'], ['estado', 'Estado']
    ],
    details: [
      ['mensaje', 'Mensaje'], ['autor', 'Autor'], ['torre', 'Torre'], ['departamentos', 'Departamentos'],
      ['vence', 'Vencimiento'], ['retiradoEn', 'Retiro'], ['motivo', 'Motivo']
    ],
    create: {
      key: '', label: 'Nuevo comunicado', roles: ['ADMIN'], fields: [
        titulo, { key: 'mensaje', label: 'Mensaje', type: 'textarea', required: true },
        { key: 'destino', label: 'Destinatarios', type: 'select', required: true,
          options: ['Todo el edificio', 'Torre', 'Departamentos'], default: 'Todo el edificio' },
        { key: 'torreId', label: 'Torre', type: 'select', required: true, source: 'torres', when: v => v.destino === 'Torre' },
        { key: 'unidades', label: 'Departamentos', type: 'multiselect', required: true, source: 'unidades',
          filter: u => !!u.activo, when: v => v.destino === 'Departamentos' },
        { key: 'fecha', label: 'Publicación', type: 'datetime-local', hint: 'Deja en blanco para publicar ahora.' },
        { key: 'vence', label: 'Vencimiento', type: 'datetime-local', hint: 'Deja en blanco para mantenerlo vigente.' },
        { key: 'importante', label: 'Marcar como importante', type: 'checkbox', default: false }
      ]
    },
    actions: [
      { key: 'retirar', label: 'Retirar comunicado', roles: ['ADMIN'],
        when: r => ['Publicado', 'Programado'].includes(r.estado), fields: [motivo] }
    ]
  },
  {
    key: 'incidentes', title: 'Incidentes', roles: personal,
    description: 'Bitácora de turnos y seguimiento interno de conserjería.',
    columns: [
      ['titulo', 'Incidente'], ['fecha', 'Fecha'], ['turno', 'Turno'],
      ['categoria', 'Categoría'], ['prioridad', 'Prioridad'], ['estado', 'Estado']
    ],
    details: [
      ['autor', 'Registrado por'], ['unidad', 'Lugar'], ['creadoEn', 'Registro'],
      ['descripcion', 'Descripción'], ['historial', 'Seguimiento']
    ],
    create: {
      key: '', label: 'Registrar incidente', fields: [
        titulo, descripcion,
        { key: 'categoria', label: 'Categoría', type: 'select', required: true,
          options: ['Seguridad', 'Daños', 'Ruido', 'Vehículos', 'Objetos perdidos', 'Otro'] },
        prioridad, { ...unidad, required: false, hint: 'Deja en blanco para un área común.' },
        { key: 'turno', label: 'Turno', type: 'select', required: true, options: ['Mañana', 'Tarde', 'Noche'] },
        { key: 'fecha', label: 'Fecha del incidente', type: 'datetime-local', hint: 'Si lo omites, se usará la hora actual.' }
      ]
    },
    actions: [
      { key: 'seguimiento', label: 'Agregar seguimiento', prefill: true, when: r => !terminado(r),
        fields: [
          { key: 'estado', label: 'Estado', type: 'select', required: true, options: ['Abierto', 'En seguimiento', 'Cerrado'] },
          prioridad, comentario
        ] },
      reabrir
    ]
  }
];
