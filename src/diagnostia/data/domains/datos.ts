import type { Question } from '../../types.js';

export const DATOS: readonly Question[] = [
  {
    id: 'dat-respaldos',
    domain: 'datos',
    text: 'Si mañana desaparecieran todos los archivos de la empresa, ¿de dónde los sacarías?',
    help: 'Un respaldo es una copia desde la que puedes recuperar la información. Que los archivos estén en la nube no siempre significa que haya copia: si se borran, se borran en todas partes.',
    weight: 2,
    options: [
      { id: 'ninguno', weight: 0, label: 'No tendríamos de dónde: se perdería todo' },
      {
        id: 'manual',
        weight: 0.33,
        label: 'Alguien copia cosas a un disco externo de vez en cuando',
      },
      {
        id: 'automatico',
        weight: 0.67,
        label: 'Hay copias automáticas, aunque no revisamos que estén completas',
      },
      {
        id: 'gestionado',
        weight: 1,
        label:
          'Copias automáticas, con al menos una fuera de la oficina y verificación periódica',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé si tenemos copias' },
    ],
    risk: {
      title: 'Un ataque o un disco dañado borraría la empresa',
      impact:
        'Sin respaldo verificado, un ransomware o un disco quemado significa empezar de cero: contabilidad, clientes, contratos e historia. Es la causa más frecuente de cierre después de un incidente.',
    },
  },
  {
    id: 'dat-restauracion',
    domain: 'datos',
    text: '¿Alguna vez han recuperado archivos desde esas copias?',
    help: 'Un respaldo que nunca se ha probado es una promesa, no una garantía. Muchas copias fallan justo el día que se necesitan.',
    showIf: [{ questionId: 'dat-respaldos', optionIds: ['manual', 'automatico', 'gestionado'] }],
    weight: 1.25,
    options: [
      { id: 'nunca', weight: 0, label: 'Nunca lo hemos intentado' },
      { id: 'costo', weight: 0.33, label: 'Una vez, y costó más de lo esperado' },
      { id: 'sueltos', weight: 0.67, label: 'Sí, hemos recuperado archivos sueltos sin problema' },
      {
        id: 'periodico',
        weight: 1,
        label: 'Probamos la restauración de forma periódica y sabemos cuánto tarda',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'Nadie ha comprobado que las copias sirvan',
      impact:
        'Descubrir que el respaldo estaba incompleto o corrupto en plena emergencia es el peor momento posible. Una copia sin prueba es una copia sin valor.',
    },
  },
  {
    id: 'dat-fuera',
    domain: 'datos',
    text: '¿Dónde están guardadas esas copias?',
    help: 'Si la copia está conectada al mismo equipo o a la misma red, el ransomware también la cifra. Una copia útil está fuera de su alcance.',
    showIf: [{ questionId: 'dat-respaldos', optionIds: ['manual', 'automatico', 'gestionado'] }],
    options: [
      {
        id: 'conectado',
        weight: 0,
        label: 'En un disco conectado permanentemente al mismo computador',
      },
      {
        id: 'misma-oficina',
        weight: 0.33,
        label: 'En un disco externo que se guarda en la misma oficina',
      },
      { id: 'fuera', weight: 0.67, label: 'En la nube o fuera de la oficina' },
      {
        id: 'inmutable',
        weight: 1,
        label: 'Copia fuera de la oficina y además una copia que no se puede borrar ni modificar',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'La copia se perdería junto con el original',
      impact:
        'Un disco siempre conectado se cifra en el mismo ataque, y uno guardado en la oficina se pierde en el mismo incendio o robo. La copia solo protege si está separada.',
    },
  },
  {
    id: 'dat-personales',
    domain: 'datos',
    text: '¿Qué información de personas guarda tu empresa y bajo qué reglas?',
    help: 'Datos de clientes, empleados o proveedores: cédulas, direcciones, datos de salud o financieros. En Colombia su manejo está regulado por la Ley 1581 de 2012.',
    weight: 1.25,
    options: [
      {
        id: 'sin-mirar',
        weight: 0,
        label: 'Guardamos bastante y nunca lo hemos mirado desde el punto de vista legal',
      },
      {
        id: 'informal',
        weight: 0.33,
        label: 'Sabemos qué guardamos, pero no hay nada formalizado',
      },
      {
        id: 'politica',
        weight: 0.67,
        label: 'Tenemos política de tratamiento de datos y autorización de los titulares',
      },
      {
        id: 'completo',
        weight: 1,
        label: 'Política vigente, autorizaciones, bases registradas ante la SIC y responsable designado',
      },
    ],
    risk: {
      title: 'Datos personales sin respaldo legal',
      impact:
        'Más allá del daño reputacional de una fuga, la SIC puede sancionar a la empresa por tratar datos personales sin autorización ni política. Es un riesgo económico directo, no solo técnico.',
    },
  },
  {
    id: 'dat-acceso',
    domain: 'datos',
    text: 'Dentro de la empresa, ¿quién puede ver la información más sensible?',
    help: 'Nómina, contratos, datos de clientes, información financiera. La pregunta es quién puede abrirla hoy, no quién debería.',
    options: [
      {
        id: 'todos',
        weight: 0,
        label: 'Todo está en carpetas que cualquiera del equipo puede abrir',
      },
      {
        id: 'sin-revisar',
        weight: 0.33,
        label: 'Hay carpetas separadas, pero los permisos nunca se revisaron',
      },
      { id: 'por-area', weight: 0.67, label: 'Cada área ve lo suyo, con permisos definidos' },
      {
        id: 'por-rol',
        weight: 1,
        label:
          'Permisos por rol, revisados periódicamente y ajustados cuando alguien cambia de función',
      },
    ],
    risk: {
      title: 'Todo el equipo puede ver todo',
      impact:
        'Cuando cualquiera abre la nómina o la base de clientes, una sola cuenta comprometida expone el negocio completo, y una salida conflictiva puede llevarse todo lo que quiera.',
    },
  },
  {
    id: 'dat-compartir',
    domain: 'datos',
    text: '¿Cómo envían archivos con información sensible a clientes o proveedores?',
    help: 'Piensa en cómo salió el último contrato, la última nómina o la última base de datos de la empresa.',
    options: [
      { id: 'whatsapp', weight: 0, label: 'Por WhatsApp o correo, como sea más rápido' },
      { id: 'correo', weight: 0.33, label: 'Por correo, sin protección adicional' },
      { id: 'nube', weight: 0.67, label: 'Por enlaces de nube con acceso restringido' },
      {
        id: 'controlado',
        weight: 1,
        label: 'Enlaces con permiso por persona, vencimiento y registro de quién descargó',
      },
    ],
  },
  {
    id: 'dat-retencion',
    domain: 'datos',
    text: '¿Qué pasa con la información y los equipos que ya no se necesitan?',
    help: 'Guardar de más también es riesgo: lo que no existe no se puede filtrar. Incluye qué pasa con los computadores viejos cuando se venden, se donan o se dan de baja.',
    options: [
      { id: 'todo-siempre', weight: 0, label: 'Nada: se guarda todo para siempre, por si acaso' },
      { id: 'espacio', weight: 0.33, label: 'Se borra cuando hace falta espacio' },
      {
        id: 'criterios',
        weight: 0.67,
        label: 'Hay criterios sobre qué se conserva y por cuánto tiempo',
      },
      {
        id: 'borrado-seguro',
        weight: 1,
        label: 'Criterios definidos y borrado seguro de lo que se descarta, equipos incluidos',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
  },
];
