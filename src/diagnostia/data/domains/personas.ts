import type { Question } from '../../types.js';

export const PERSONAS: readonly Question[] = [
  {
    id: 'per-tamano',
    domain: 'personas',
    text: '¿Cuántas personas trabajan hoy en tu empresa?',
    help: 'Nos sirve para ajustar las preguntas al tamaño de tu operación.',
    scored: false,
    options: [
      { id: 'solo', weight: 0, label: 'Solo yo' },
      { id: 'micro', weight: 0, label: 'Entre 2 y 10' },
      { id: 'pequena', weight: 0, label: 'Entre 11 y 50' },
      { id: 'mediana', weight: 0, label: 'Más de 50' },
    ],
  },
  {
    id: 'per-capacitacion',
    domain: 'personas',
    text: 'En materia de seguridad digital, ¿qué formación ha habido en la empresa?',
    help: 'La mayoría de los ataques buscan a una persona, no a un sistema. Saber reconocerlos es la protección más barata que existe.',
    weight: 1.25,
    options: [
      { id: 'ninguna', weight: 0, label: 'Ninguna' },
      {
        id: 'mensajes',
        weight: 0.33,
        label: 'Se han enviado algunos correos o mensajes con recomendaciones',
      },
      { id: 'charla', weight: 0.67, label: 'Hemos hecho al menos una charla o capacitación' },
      {
        id: 'periodica',
        weight: 1,
        label: 'Formación periódica, adaptada a los roles, con ejercicios prácticos de phishing',
      },
    ],
    risk: {
      title: 'El equipo no reconoce un ataque cuando lo tiene enfrente',
      impact:
        'Casi todos los incidentes empiezan con alguien haciendo clic donde no debía. Sin formación, tu mejor defensa está apagada y ninguna herramienta la reemplaza.',
    },
  },
  {
    id: 'per-induccion',
    domain: 'personas',
    text: 'Cuando entra alguien nuevo, ¿qué se le explica sobre el manejo de la información?',
    help: 'Los primeros días marcan las costumbres: lo que no se dice al inicio se aprende por imitación.',
    showIf: [{ questionId: 'per-tamano', optionIds: ['micro', 'pequena', 'mediana'] }],
    options: [
      { id: 'nada', weight: 0, label: 'Nada; se le entrega el equipo y arranca' },
      {
        id: 'verbal',
        weight: 0.33,
        label: 'Algunas indicaciones verbales, según quién lo reciba',
      },
      { id: 'induccion', weight: 0.67, label: 'Hay una inducción que incluye el tema' },
      {
        id: 'formal',
        weight: 1,
        label:
          'Inducción formal con reglas escritas, entrega de accesos documentada y compromiso firmado',
      },
    ],
  },
  {
    id: 'per-politicas',
    domain: 'personas',
    text: '¿Existen reglas escritas sobre el uso de los equipos y la información?',
    help: 'Sirven menos para castigar que para que nadie tenga que adivinar qué está bien y qué no.',
    showIf: [{ questionId: 'per-tamano', optionIds: ['micro', 'pequena', 'mediana'] }],
    options: [
      { id: 'nada', weight: 0, label: 'No hay nada escrito' },
      { id: 'cajon', weight: 0.33, label: 'Hay algo escrito, pero nadie lo ha leído' },
      { id: 'conocidas', weight: 0.67, label: 'Hay reglas escritas y el equipo las conoce' },
      {
        id: 'vigentes',
        weight: 1,
        label: 'Reglas conocidas, aceptadas por escrito y revisadas cuando cambia la operación',
      },
    ],
  },
  {
    id: 'per-cultura',
    domain: 'personas',
    text: 'Si alguien del equipo hace clic en un enlace falso, ¿qué pasa después?',
    help: 'En seguridad, lo que se castiga se esconde. Enterarse a tiempo vale más que tener culpables.',
    weight: 1.25,
    options: [
      { id: 'oculta', weight: 0, label: 'Preferiría no contarlo para evitar el regaño' },
      { id: 'si-se-nota', weight: 0.33, label: 'Lo contaría si el problema se llegara a notar' },
      { id: 'lo-dice', weight: 0.67, label: 'Lo diría sin mayor problema' },
      {
        id: 'valorado',
        weight: 1,
        label: 'Lo reportaría de inmediato: aquí avisar rápido se valora, no se sanciona',
      },
    ],
    risk: {
      title: 'Los errores se ocultan',
      impact:
        'Casi todo incidente empieza con un clic. Si la persona teme contarlo, pierdes justo las horas que deciden si el ataque se contiene o se propaga.',
    },
  },
  {
    id: 'per-responsable',
    domain: 'personas',
    text: '¿Quién responde hoy por la seguridad digital de la empresa?',
    help: 'No tiene que ser alguien de tecnología ni de dedicación exclusiva: la pregunta es si hay un nombre.',
    options: [
      { id: 'nadie', weight: 0, label: 'Nadie en particular' },
      {
        id: 'el-que-sabe',
        weight: 0.33,
        label: 'El que más sepa de computadores, sin que sea su función',
      },
      {
        id: 'designado',
        weight: 0.67,
        label: 'Hay un responsable designado, interno o externo',
      },
      {
        id: 'con-mandato',
        weight: 1,
        label:
          'Responsable designado, con tiempo y presupuesto asignados, que reporta a la dirección',
      },
    ],
    risk: {
      title: 'La seguridad no es responsabilidad de nadie',
      impact:
        'Lo que no tiene dueño no se hace. Sin un nombre y un mandato, cada mejora depende de que alguien tenga tiempo libre, y nunca lo hay.',
    },
  },
];
