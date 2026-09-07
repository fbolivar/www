import type { Question } from '../../types.js';

export const DISPOSITIVOS: readonly Question[] = [
  {
    id: 'dis-antivirus',
    domain: 'dispositivos',
    text: '¿Qué protege hoy los computadores de tu empresa?',
    help: 'Un antivirus moderno vigila comportamientos, no solo archivos conocidos. Si no estás seguro, mira el ícono junto al reloj en un computador del equipo.',
    weight: 1.25,
    options: [
      {
        id: 'default',
        weight: 0,
        label: 'Solo lo que trae Windows de fábrica, sin que nadie lo revise',
      },
      { id: 'gratuito', weight: 0.33, label: 'Un antivirus gratuito instalado equipo por equipo' },
      { id: 'pago', weight: 0.67, label: 'Un antivirus pago instalado en todos los equipos' },
      {
        id: 'administrado',
        weight: 1,
        label:
          'Una solución administrada: alguien ve el estado de todos los equipos y actúa cuando algo salta',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé qué tienen instalado' },
    ],
    risk: {
      title: 'Los equipos están prácticamente solos',
      impact:
        'El ransomware entra por un computador cualquiera y se propaga en minutos. Sin una protección que alguien vigile, te enteras cuando ya no puedes abrir tus archivos.',
    },
  },
  {
    id: 'dis-actualizaciones',
    domain: 'dispositivos',
    text: '¿Cada cuánto se actualizan los programas y el sistema de los equipos?',
    help: 'Las actualizaciones cierran fallas que los atacantes ya conocen y aprovechan. Si no estás seguro, mira si algún equipo lleva meses pidiendo reiniciar.',
    options: [
      { id: 'nunca', weight: 0, label: 'Se posponen siempre; hay equipos con años de atraso' },
      {
        id: 'cada-quien',
        weight: 0.33,
        label: 'Cada quien actualiza cuando puede o cuando el equipo lo obliga',
      },
      {
        id: 'automatico',
        weight: 0.67,
        label: 'Las actualizaciones automáticas están activas en la mayoría de equipos',
      },
      {
        id: 'verificado',
        weight: 1,
        label: 'Actualización automática y alguien verifica que ningún equipo se quede atrás',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'Fallas ya conocidas siguen abiertas',
      impact:
        'Los ataques masivos no buscan empresas concretas: buscan equipos sin actualizar. Un computador atrasado es un blanco que se encuentra solo.',
    },
  },
  {
    id: 'dis-servidores',
    domain: 'dispositivos',
    text: '¿Dónde viven los sistemas y archivos con los que trabaja tu empresa?',
    help: 'Nos sirve para saltarnos las preguntas que no apliquen a tu caso.',
    scored: false,
    options: [
      {
        id: 'nube',
        weight: 0,
        label: 'Todo en la nube: correo, archivos y sistemas de proveedores externos',
      },
      {
        id: 'equipo-servidor',
        weight: 0,
        label: 'Un computador de la oficina hace las veces de servidor',
      },
      { id: 'servidor', weight: 0, label: 'Tenemos uno o varios servidores propios en la oficina' },
      { id: 'mixto', weight: 0, label: 'Servidores propios y además servicios en la nube' },
    ],
  },
  {
    id: 'dis-servidor-mantenimiento',
    domain: 'dispositivos',
    text: '¿Quién mantiene al día ese servidor?',
    help: 'Mantener al día significa instalar las actualizaciones de seguridad y revisar que siga sano, no solo que encienda.',
    showIf: [{ questionId: 'dis-servidores', optionIds: ['equipo-servidor', 'servidor', 'mixto'] }],
    options: [
      { id: 'nadie', weight: 0, label: 'Nadie desde que se instaló; funciona y no lo tocamos' },
      { id: 'reactivo', weight: 0.33, label: 'Un técnico lo revisa cuando hay un problema' },
      { id: 'periodico', weight: 0.67, label: 'Un responsable lo actualiza cada cierto tiempo' },
      {
        id: 'programado',
        weight: 1,
        label: 'Mantenimiento programado, con registro de qué se actualiza y cuándo',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'El servidor lleva años sin mantenimiento',
      impact:
        'Ese equipo suele guardar la contabilidad y los archivos de todos. Es el objetivo preferido del ransomware justamente porque nadie lo mira hasta que falla.',
    },
  },
  {
    id: 'dis-personales',
    domain: 'dispositivos',
    text: '¿Se usan computadores o celulares personales para trabajar?',
    help: 'Cuenta también revisar el correo de la empresa desde el celular propio o llevarse archivos a un portátil personal.',
    options: [
      { id: 'libre', weight: 0, label: 'Sí, es lo habitual y no hay ninguna regla al respecto' },
      { id: 'parcial', weight: 0.33, label: 'Sí, en algunos casos, con recomendaciones verbales' },
      {
        id: 'reglas',
        weight: 0.67,
        label: 'Sí, pero solo para funciones puntuales y con reglas conocidas',
      },
      { id: 'no-aplica', weight: 1, label: 'No: todo el trabajo se hace en equipos de la empresa' },
    ],
    risk: {
      title: 'Información de la empresa en equipos que no controlas',
      impact:
        'En un equipo personal conviven el trabajo, la familia y las descargas. Si ese equipo se infecta o se vende, la información de tu empresa se va con él.',
    },
  },
  {
    id: 'dis-celular',
    domain: 'dispositivos',
    text: 'Si se pierde o roban un celular con el correo de la empresa, ¿qué pueden hacer?',
    help: 'Muchas plataformas permiten cerrar la sesión y borrar los datos de la empresa a distancia. Si no estás seguro, pregunta a quien administra el correo.',
    showIf: [{ questionId: 'dis-personales', optionIds: ['libre', 'parcial', 'reglas'] }],
    options: [
      { id: 'nada', weight: 0, label: 'Nada; el correo seguiría abierto en ese teléfono' },
      {
        id: 'clave',
        weight: 0.33,
        label: 'Cambiaríamos la contraseña y esperaríamos que fuera suficiente',
      },
      {
        id: 'cerrar',
        weight: 0.67,
        label: 'Podemos cerrar la sesión de ese dispositivo a distancia',
      },
      {
        id: 'borrado',
        weight: 1,
        label:
          'Podemos cerrar sesión y borrar los datos de la empresa a distancia, y ya lo hemos probado',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
  },
  {
    id: 'dis-cifrado',
    domain: 'dispositivos',
    text: 'Si roban un portátil de la empresa, ¿qué tan fácil es leer lo que tiene adentro?',
    help: 'El cifrado de disco (BitLocker en Windows, FileVault en Mac) hace que el contenido sea ilegible sin la clave, aunque saquen el disco del equipo.',
    options: [
      { id: 'abierto', weight: 0, label: 'Sacando el disco se lee todo sin problema' },
      { id: 'password', weight: 0.33, label: 'Tiene contraseña de inicio de sesión, nada más' },
      { id: 'cifrado', weight: 0.67, label: 'Los portátiles tienen el disco cifrado' },
      {
        id: 'gestionado',
        weight: 1,
        label:
          'Disco cifrado en todos los equipos y las claves de recuperación están resguardadas',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'Un portátil robado entrega la información completa',
      impact:
        'Sin cifrado, el robo de un equipo deja de ser una pérdida de hardware y pasa a ser una fuga de datos de clientes, con las obligaciones legales que eso implica.',
    },
  },
];
