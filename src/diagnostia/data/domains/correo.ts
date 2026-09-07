import type { Question } from '../../types.js';

export const CORREO: readonly Question[] = [
  {
    id: 'cor-plataforma',
    domain: 'correo',
    text: '¿Con qué manejan hoy el correo de la empresa?',
    help: 'Nos sirve para preguntarte solo por lo que aplica a tu correo.',
    scored: false,
    options: [
      {
        id: 'propio',
        weight: 0,
        label: 'Correo con el dominio de la empresa en Google Workspace o Microsoft 365',
      },
      {
        id: 'hosting',
        weight: 0,
        label: 'Correo con el dominio de la empresa, en el mismo proveedor de la página web',
      },
      {
        id: 'personales',
        weight: 0,
        label: 'Cuentas gratuitas personales (Gmail, Hotmail, Outlook) para el trabajo',
      },
      {
        id: 'mixto',
        weight: 0,
        label: 'Una mezcla: algunos con dominio propio y otros con cuentas personales',
      },
    ],
  },
  {
    id: 'cor-suplantacion',
    domain: 'correo',
    text: '¿Alguien podría enviar correos haciéndose pasar por tu empresa?',
    help: 'Existen tres candados (SPF, DKIM y DMARC) que le dicen al mundo qué servidores pueden enviar en tu nombre. Si no estás seguro, pregunta a quien administra tu dominio.',
    showIf: [{ questionId: 'cor-plataforma', optionIds: ['propio', 'hosting', 'mixto'] }],
    options: [
      { id: 'nunca', weight: 0, label: 'Nunca lo hemos revisado' },
      {
        id: 'antiguo',
        weight: 0.33,
        label: 'Alguien configuró algo cuando montamos el correo; no sabemos si sigue bien',
      },
      { id: 'basico', weight: 0.67, label: 'Están configurados los candados básicos del dominio' },
      {
        id: 'rechazo',
        weight: 1,
        label:
          'Configurados en modo de rechazo, y alguien revisa los reportes de intentos de suplantación',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'Cualquiera puede escribir como si fuera tu empresa',
      impact:
        'Un atacante puede enviarle a tus clientes una factura con otra cuenta bancaria usando tu nombre. El daño lo pagas tú: en dinero devuelto y en confianza perdida.',
    },
  },
  {
    id: 'cor-personales',
    domain: 'correo',
    text: 'Las cuentas personales que se usan para trabajar, ¿a nombre de quién están?',
    help: 'Si la cuenta está a nombre de un empleado, la empresa no controla ni recupera esa información el día que la persona se va.',
    showIf: [{ questionId: 'cor-plataforma', optionIds: ['personales', 'mixto'] }],
    options: [
      {
        id: 'personal',
        weight: 0,
        label: 'A nombre de cada persona, y nadie más tiene acceso',
      },
      {
        id: 'claves',
        weight: 0.33,
        label: 'A nombre de personas, pero la empresa conoce las claves',
      },
      {
        id: 'migrando',
        weight: 0.67,
        label: 'Estamos migrando a cuentas corporativas con dominio propio',
      },
      {
        id: 'corporativo',
        weight: 1,
        label: 'Ya no dependemos de cuentas personales para nada del negocio',
      },
    ],
    risk: {
      title: 'El correo del negocio no le pertenece a la empresa',
      impact:
        'Los clientes, las cotizaciones y el historial viven en una cuenta que la empresa no controla. Si esa persona se va o pierde el acceso, se va con todo.',
    },
  },
  {
    id: 'cor-filtro',
    domain: 'correo',
    text: '¿Qué revisa los correos antes de que lleguen a la bandeja de tu equipo?',
    help: 'Los filtros modernos bloquean enlaces y archivos peligrosos antes de que alguien pueda hacer clic. Si no estás seguro, pregunta a quien administra el correo.',
    options: [
      { id: 'nada', weight: 0, label: 'Nada más allá de lo que trae el correo por defecto' },
      { id: 'spam', weight: 0.33, label: 'El filtro de spam básico del proveedor' },
      {
        id: 'antiphishing',
        weight: 0.67,
        label: 'Protección adicional contra phishing y archivos maliciosos',
      },
      {
        id: 'revisado',
        weight: 1,
        label: 'Protección avanzada y alguien revisa qué se está bloqueando y qué se cuela',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
  },
  {
    id: 'cor-pagos',
    domain: 'correo',
    text: 'Si llega un correo del gerente pidiendo pagar una factura urgente a una cuenta nueva, ¿qué pasa?',
    help: 'Es el fraude que más dinero le cuesta a las PYMES colombianas. No requiere hackear nada: basta con un correo convincente y algo de prisa.',
    weight: 1.5,
    options: [
      { id: 'se-paga', weight: 0, label: 'Se pagaría: viene del jefe y es urgente' },
      {
        id: 'quizas',
        weight: 0.33,
        label: 'Probablemente alguien preguntaría, pero no hay una regla',
      },
      {
        id: 'indicacion',
        weight: 0.67,
        label: 'Hay indicación de confirmar por otro medio antes de pagar',
      },
      {
        id: 'regla',
        weight: 1,
        label:
          'Regla conocida y practicada: todo cambio de cuenta se confirma por teléfono con un contacto ya conocido, sin excepciones',
      },
    ],
    risk: {
      title: 'Un correo bien escrito puede sacarte el dinero',
      impact:
        'El fraude por suplantación del jefe o del proveedor no rompe ningún sistema: usa la confianza y la urgencia. Sin una regla de confirmación, la transferencia sale y rara vez se recupera.',
    },
  },
  {
    id: 'cor-reporte',
    domain: 'correo',
    text: 'Cuando alguien de tu equipo recibe un correo sospechoso, ¿qué hace?',
    help: 'Piensa en qué pasó la última vez. Lo importante es si hay a quién avisarle y si avisar resulta cómodo.',
    options: [
      { id: 'borra', weight: 0, label: 'Lo borra y sigue; no hay a quién avisar' },
      { id: 'companero', weight: 0.33, label: 'Le pregunta a un compañero' },
      { id: 'encargado', weight: 0.67, label: 'Le avisa a la persona encargada de tecnología' },
      {
        id: 'canal',
        weight: 1,
        label:
          'Hay un canal conocido para reportar, se agradece el reporte y se avisa al resto si hace falta',
      },
    ],
  },
];
