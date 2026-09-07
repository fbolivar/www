import type { Question } from '../../types.js';

export const IDENTIDAD: readonly Question[] = [
  {
    id: 'id-contrasenas',
    domain: 'identidad',
    text: '¿Cómo guardan hoy las contraseñas de los sistemas de la empresa?',
    help: 'Hablamos de las claves del correo, la contabilidad, el banco y las plataformas de trabajo. Piensa en dónde están escritas realmente, no en dónde deberían estar.',
    weight: 1.25,
    options: [
      {
        id: 'papel',
        weight: 0,
        label: 'En cuadernos, notas pegadas al monitor o un archivo de Excel que varios pueden abrir',
      },
      {
        id: 'memoria',
        weight: 0.33,
        label: 'Cada quien las recuerda o las guarda en su navegador, sin una regla común',
      },
      {
        id: 'gestor-parcial',
        weight: 0.67,
        label: 'Usamos un gestor de contraseñas, aunque no todos lo usan siempre',
      },
      {
        id: 'gestor-total',
        weight: 1,
        label: 'Gestor de contraseñas para todo el equipo, con claves distintas por sistema y revisión de las críticas',
      },
    ],
    risk: {
      title: 'Las contraseñas del negocio están al alcance de cualquiera',
      impact:
        'Una clave anotada o compartida en un archivo convierte cualquier visita, empleado saliente o robo de un equipo en acceso directo al dinero y a la información de tus clientes.',
    },
  },
  {
    id: 'id-mfa',
    domain: 'identidad',
    text: 'Si alguien consiguiera hoy la contraseña del correo de la empresa, ¿qué lo detendría?',
    help: 'El segundo factor es un código o una confirmación en el celular que se pide además de la contraseña. Si no estás seguro, revisa la configuración de seguridad de tu correo.',
    weight: 1.5,
    options: [
      { id: 'nada', weight: 0, label: 'Nada: con la contraseña se entra' },
      {
        id: 'algunas',
        weight: 0.33,
        label: 'Está en algunas cuentas, activado sin un criterio claro',
      },
      {
        id: 'criticas',
        weight: 0.67,
        label: 'Está activo en el correo y en las cuentas más importantes',
      },
      {
        id: 'obligatorio',
        weight: 1,
        label: 'Segundo factor obligatorio en todas las cuentas de trabajo, y revisamos que nadie lo desactive',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé si está activo' },
    ],
    risk: {
      threshold: 0.33,
      title: 'Una sola contraseña filtrada abre todo el negocio',
      impact:
        'El correo es la llave del resto: desde ahí se recuperan las claves del banco, de la contabilidad y de las plataformas. Sin segundo factor, basta una filtración para perder el control.',
    },
  },
  {
    id: 'id-compartidas',
    domain: 'identidad',
    text: '¿Hay cuentas que varias personas usan con el mismo usuario y contraseña?',
    help: 'Es común en la cuenta del contador, la del punto de venta o el correo de info@. Si dos personas entran con el mismo usuario, después nadie puede saber quién hizo qué.',
    options: [
      {
        id: 'normal',
        weight: 0,
        label: 'Sí, es lo normal aquí: varias personas comparten las mismas cuentas',
      },
      {
        id: 'algunas',
        weight: 0.33,
        label: 'Hay dos o tres cuentas compartidas por comodidad',
      },
      {
        id: 'excepciones',
        weight: 0.67,
        label: 'Cada quien tiene su usuario, salvo alguna excepción heredada',
      },
      {
        id: 'individuales',
        weight: 1,
        label: 'Cada persona tiene su propio usuario y las excepciones están identificadas y controladas',
      },
    ],
    risk: {
      title: 'No hay forma de saber quién hizo qué',
      impact:
        'Con cuentas compartidas pierdes la trazabilidad: ante un fraude o una fuga no puedes establecer responsabilidades, ni frente a tu equipo ni frente a un juez.',
    },
  },
  {
    id: 'id-personal',
    domain: 'identidad',
    text: '¿Quiénes usan hoy equipos o cuentas de la empresa?',
    help: 'Nos sirve para no hacerte preguntas que no apliquen a tu operación.',
    scored: false,
    options: [
      { id: 'solo-yo', weight: 0, label: 'Solo yo' },
      { id: 'pocos', weight: 0, label: 'Yo y una o dos personas de confianza' },
      { id: 'equipo', weight: 0, label: 'Un equipo de empleados' },
      {
        id: 'equipo-terceros',
        weight: 0,
        label: 'Empleados y además proveedores externos con acceso a nuestros sistemas',
      },
    ],
  },
  {
    id: 'id-salida',
    domain: 'identidad',
    text: 'Cuando alguien deja de trabajar contigo, ¿qué pasa con sus accesos?',
    help: 'Incluye el correo, el WhatsApp del negocio, las carpetas compartidas y las plataformas de trabajo. Piensa en la última persona que se fue.',
    showIf: [{ questionId: 'id-personal', optionIds: ['pocos', 'equipo', 'equipo-terceros'] }],
    options: [
      {
        id: 'abiertos',
        weight: 0,
        label: 'No lo tenemos claro; es probable que algunos accesos sigan activos',
      },
      {
        id: 'tarde',
        weight: 0.33,
        label: 'Se cierran cuando alguien se acuerda, días o semanas después',
      },
      {
        id: 'mismo-dia',
        weight: 0.67,
        label: 'Se cierran el mismo día, aunque sin una lista formal',
      },
      {
        id: 'formal',
        weight: 1,
        label: 'Hay una lista de accesos por persona y se cierran todos el último día, con verificación posterior',
      },
    ],
    risk: {
      title: 'Ex empleados con accesos todavía vivos',
      impact:
        'Un acceso que nadie cerró es la vía más silenciosa de fuga de información, y la más difícil de detectar porque nunca parece un ataque.',
    },
  },
  {
    id: 'id-terceros',
    domain: 'identidad',
    text: 'Los proveedores externos que entran a tus sistemas, ¿con qué permisos entran?',
    help: 'Contadores, desarrolladores, soporte técnico o agencias. La pregunta es qué pueden ver y hacer, no si confías en ellos.',
    showIf: [{ questionId: 'id-personal', optionIds: ['equipo-terceros'] }],
    options: [
      {
        id: 'total',
        weight: 0,
        label: 'Con acceso total y con la misma cuenta desde hace años',
      },
      {
        id: 'de-mas',
        weight: 0.33,
        label: 'Con cuentas propias, pero con más permisos de los que necesitan',
      },
      {
        id: 'limitados',
        weight: 0.67,
        label: 'Con cuentas propias y permisos limitados a lo que hacen',
      },
      {
        id: 'minimos',
        weight: 1,
        label: 'Cuentas propias, permisos mínimos, acceso temporal y acuerdo de confidencialidad firmado',
      },
    ],
    risk: {
      title: 'Proveedores con más acceso del que necesitan',
      impact:
        'Si atacan a tu proveedor, entran a tu empresa con sus credenciales. Es hoy una de las formas más frecuentes de comprometer a una PYME.',
    },
  },
];
