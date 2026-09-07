import type { Question } from '../../types.js';

export const RED: readonly Question[] = [
  {
    id: 'red-firewall',
    domain: 'red',
    text: '¿Qué protege hoy la conexión a internet de tu empresa?',
    help: 'Un firewall es un equipo o programa que filtra lo que entra y sale de tu red. Si no estás seguro, pregunta a quien administra tu internet.',
    weight: 1.25,
    options: [
      {
        id: 'router-isp',
        weight: 0,
        label: 'Solo el router que instaló el proveedor de internet, tal como vino',
      },
      {
        id: 'abandonado',
        weight: 0.33,
        label: 'Hay un firewall, pero nadie lo revisa ni lo actualiza desde que se instaló',
      },
      {
        id: 'administrado',
        weight: 0.67,
        label: 'Hay un firewall administrado: alguien revisa sus reglas y lo mantiene al día',
      },
      {
        id: 'monitoreado',
        weight: 1,
        label: 'Firewall administrado y además revisamos los reportes de lo que bloquea',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé qué tenemos' },
    ],
    risk: {
      title: 'La red está abierta a lo que llegue',
      impact:
        'El router del proveedor está pensado para dar internet, no para proteger un negocio. Sin filtrado propio, cualquier equipo infectado habla con el exterior sin que nadie lo note.',
    },
  },
  {
    id: 'red-wifi',
    domain: 'red',
    text: '¿Cómo se maneja la clave del wifi de la oficina?',
    help: 'Piensa en quién la conoce hoy: empleados, visitantes, el domiciliario, el técnico que vino el año pasado.',
    options: [
      {
        id: 'eterna',
        weight: 0,
        label: 'Es la misma desde siempre y la conoce cualquiera que haya pasado por la oficina',
      },
      {
        id: 'compartida',
        weight: 0.33,
        label: 'La hemos cambiado alguna vez, pero la misma red la usan empleados y visitantes',
      },
      {
        id: 'separada',
        weight: 0.67,
        label: 'Hay una red aparte para visitantes, separada de la de trabajo',
      },
      {
        id: 'gestionada',
        weight: 1,
        label:
          'Redes de trabajo e invitados separadas, con claves fuertes que se cambian cuando alguien sale',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé cómo está configurado' },
    ],
    risk: {
      title: 'El wifi de trabajo lo conoce medio mundo',
      impact:
        'Quien entra a tu wifi está dentro de tu red, junto a los computadores y al servidor. Una clave que nunca cambia acumula años de gente con acceso.',
    },
  },
  {
    id: 'red-ubicacion',
    domain: 'red',
    text: '¿Desde dónde trabaja habitualmente tu equipo?',
    help: 'Nos sirve para preguntarte solo por los riesgos que aplican a tu forma de trabajar.',
    scored: false,
    options: [
      { id: 'oficina', weight: 0, label: 'Todos en la oficina, siempre' },
      { id: 'ocasional', weight: 0, label: 'En la oficina, con trabajo desde casa ocasional' },
      { id: 'hibrido', weight: 0, label: 'Esquema híbrido estable' },
      { id: 'remoto', weight: 0, label: 'Mayormente remoto o distribuido' },
    ],
  },
  {
    id: 'red-remoto',
    domain: 'red',
    text: 'Cuando alguien trabaja desde fuera, ¿cómo llega a los sistemas de la empresa?',
    help: 'Una VPN es un túnel cifrado que conecta a la persona con la empresa de forma privada. Si no estás seguro, pregunta a quien administra tu red.',
    showIf: [{ questionId: 'red-ubicacion', optionIds: ['ocasional', 'hibrido', 'remoto'] }],
    options: [
      {
        id: 'directo',
        weight: 0,
        label:
          'Se conecta desde cualquier red, incluido el wifi de cafés o aeropuertos, sin nada de por medio',
      },
      {
        id: 'sin-criterio',
        weight: 0.33,
        label: 'Depende de cada quien; no hay una forma definida',
      },
      {
        id: 'vpn',
        weight: 0.67,
        label: 'Usamos VPN o accesos en la nube protegidos con segundo factor',
      },
      {
        id: 'controlado',
        weight: 1,
        label: 'Acceso remoto controlado, con segundo factor y revisión de quién se conecta',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
  },
  {
    id: 'red-escritorio',
    domain: 'red',
    text: '¿Se usa algún programa para entrar a distancia a los computadores de la oficina?',
    help: 'AnyDesk, TeamViewer o el Escritorio Remoto de Windows. Son útiles, y también la puerta de entrada más usada por el ransomware.',
    showIf: [{ questionId: 'red-ubicacion', optionIds: ['ocasional', 'hibrido', 'remoto'] }],
    weight: 1.25,
    options: [
      {
        id: 'permanente',
        weight: 0,
        label: 'Sí, siempre instalado y con la misma clave desde hace tiempo',
      },
      {
        id: 'disperso',
        weight: 0.33,
        label: 'Sí, y no sabemos con certeza en cuántos equipos está',
      },
      {
        id: 'controlado',
        weight: 0.67,
        label: 'Sí, en equipos concretos, con clave propia y segundo factor',
      },
      {
        id: 'bajo-demanda',
        weight: 1,
        label:
          'Solo cuando se necesita, con permiso, segundo factor y desactivado el resto del tiempo',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
    risk: {
      title: 'Una puerta de acceso remoto siempre abierta',
      impact:
        'Los programas de escritorio remoto expuestos son hoy la vía más común de entrada del ransomware a una PYME: se prueban claves en automático hasta que una funciona.',
    },
  },
  {
    id: 'red-segmentacion',
    domain: 'red',
    text: 'Las cámaras, impresoras y equipos parecidos, ¿están en la misma red que los computadores?',
    help: 'Estos aparatos casi nunca reciben actualizaciones, y si comparten red sirven de escalón hacia lo importante.',
    options: [
      {
        id: 'todo-junto',
        weight: 0,
        label: 'Todo está en la misma red, tal como lo dejó cada instalador',
      },
      {
        id: 'claves',
        weight: 0.33,
        label: 'Todo junto, pero al menos les cambiamos las claves de fábrica',
      },
      { id: 'separada', weight: 0.67, label: 'Están en una red separada de los computadores' },
      {
        id: 'gestionada',
        weight: 1,
        label: 'Red separada, claves propias y alguien revisa que sigan actualizados',
      },
      { id: 'no-se', weight: 0.1, unknown: true, label: 'No sé' },
    ],
  },
];
