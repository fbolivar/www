import type { Question } from '../../types.js';

export const CONTINUIDAD: readonly Question[] = [
  {
    id: 'con-incidente',
    domain: 'continuidad',
    text: '¿Han tenido ya algún problema de seguridad?',
    help: 'Cuenta un virus que obligó a formatear, una cuenta robada, una estafa por correo o una suplantación en redes sociales.',
    scored: false,
    options: [
      { id: 'nunca', weight: 0, label: 'Que sepamos, nunca' },
      { id: 'menor', weight: 0, label: 'Algo menor que se resolvió rápido' },
      { id: 'si', weight: 0, label: 'Sí, y afectó la operación durante varios días' },
      { id: 'varias', weight: 0, label: 'Sí, más de una vez' },
    ],
  },
  {
    id: 'con-aprendizaje',
    domain: 'continuidad',
    text: 'Después de eso, ¿qué cambió en la empresa?',
    help: 'Un incidente ya salió caro; no aprovecharlo lo vuelve más caro todavía.',
    showIf: [{ questionId: 'con-incidente', optionIds: ['menor', 'si', 'varias'] }],
    options: [
      { id: 'nada', weight: 0, label: 'Nada; volvimos a trabajar como antes' },
      { id: 'puntual', weight: 0.33, label: 'Se resolvió el problema puntual y ahí quedó' },
      {
        id: 'practicas',
        weight: 0.67,
        label: 'Cambiamos algunas prácticas a raíz de lo ocurrido',
      },
      {
        id: 'verificado',
        weight: 1,
        label: 'Revisamos qué falló, cambiamos lo necesario y verificamos que el cambio se sostuviera',
      },
    ],
    risk: {
      title: 'El incidente se pagó y no se aprendió nada',
      impact:
        'Si nada cambió después del primer golpe, la misma puerta sigue abierta. Las empresas que repiten incidente casi siempre lo repiten por la misma vía.',
    },
  },
  {
    id: 'con-legal',
    domain: 'continuidad',
    text: 'Cuando ocurrió, ¿avisaron a alguien fuera de la empresa?',
    help: 'Si se afectaron datos personales, la Ley 1581 obliga a reportar el incidente a la SIC. También puede haber que avisar a clientes o a la aseguradora.',
    showIf: [{ questionId: 'con-incidente', optionIds: ['si', 'varias'] }],
    options: [
      { id: 'puertas-adentro', weight: 0, label: 'No; lo manejamos puertas adentro' },
      {
        id: 'algunos',
        weight: 0.33,
        label: 'Le contamos a algunos clientes afectados, sin más',
      },
      {
        id: 'evaluado',
        weight: 0.67,
        label: 'Evaluamos si había que reportar y actuamos en consecuencia',
      },
      {
        id: 'procedimiento',
        weight: 1,
        label: 'Seguimos un procedimiento definido de notificación, con registro de lo actuado',
      },
    ],
  },
  {
    id: 'con-plan',
    domain: 'continuidad',
    text: 'Si mañana no pudieras encender ningún computador, ¿qué harían?',
    help: 'No hace falta un manual de cien páginas: basta con saber quién hace qué, a quién se llama y cómo se sigue atendiendo a los clientes mientras tanto.',
    weight: 1.5,
    options: [
      { id: 'improvisar', weight: 0, label: 'Improvisaríamos; nunca lo hemos pensado' },
      {
        id: 'idea',
        weight: 0.33,
        label: 'Cada quien tiene una idea, pero no está escrito ni hablado',
      },
      { id: 'escrito', weight: 0.67, label: 'Hay un plan escrito con responsables y contactos' },
      {
        id: 'probado',
        weight: 1,
        label: 'Plan escrito, conocido por el equipo y probado al menos una vez',
      },
    ],
    risk: {
      title: 'No hay plan para el peor día',
      impact:
        'El costo de un incidente lo define la improvisación: sin saber quién decide, a quién se llama y cómo se sigue operando, un problema de horas se convierte en una parálisis de días.',
    },
  },
  {
    id: 'con-contacto',
    domain: 'continuidad',
    text: 'Si esto pasara un sábado a las ocho de la noche, ¿a quién llamarías?',
    help: 'Piensa si tienes el número a la mano y si esa persona tiene el compromiso de responder fuera de horario.',
    options: [
      { id: 'nadie', weight: 0, label: 'No sabría a quién llamar' },
      { id: 'tecnico', weight: 0.33, label: 'Al técnico que nos ayuda a veces, si contesta' },
      {
        id: 'proveedor',
        weight: 0.67,
        label: 'Tenemos un proveedor de soporte con horario definido',
      },
      {
        id: 'acuerdo',
        weight: 1,
        label:
          'Contacto definido, con acuerdo de respuesta y datos a la mano fuera de los sistemas de la empresa',
      },
    ],
    risk: {
      title: 'Nadie sabe a quién llamar',
      impact:
        'Las primeras horas deciden si el ataque se contiene o se propaga. Buscar proveedor en plena crisis cuesta días de operación y capacidad de negociación.',
    },
  },
  {
    id: 'con-tolerancia',
    domain: 'continuidad',
    text: '¿Cuánto tiempo puede estar tu empresa sin operar antes de que duela de verdad?',
    help: 'No hay respuesta correcta: sirve para dimensionar cuánto vale la pena invertir en poder recuperarse rápido.',
    options: [
      { id: 'sin-pensar', weight: 0, label: 'Nunca lo hemos pensado en esos términos' },
      { id: 'dias', weight: 0.33, label: 'Aguantaríamos unos días, aunque sería duro' },
      {
        id: 'consciente',
        weight: 0.67,
        label: 'Sabemos que más de un día nos hace daño serio y lo tenemos presente al decidir',
      },
      {
        id: 'dimensionado',
        weight: 1,
        label: 'Tenemos claro el tiempo máximo tolerable y las medidas están dimensionadas para cumplirlo',
      },
    ],
  },
];
