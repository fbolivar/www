import { createStore } from './store.js';
import { pendingQuestions } from './pages.js';
import { el, mustFind } from './dom.js';

/**
 * Captura del correo antes de mostrar el reporte.
 *
 * Aquí solo viajan las respuestas: el puntaje lo calcula el servidor con el
 * mismo motor. Tampoco se adelanta el resultado en esta pantalla, ni siquiera
 * el nivel: el reporte es lo que se entrega a cambio del correo.
 */

/** Formato mínimo y honesto: el resto lo valida el servidor. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function setStatus(node: HTMLElement, message: string, kind: 'error' | 'info'): void {
  node.textContent = message;
  node.className = kind === 'error' ? 'cap-status cap-status--error' : 'cap-status';
  node.hidden = message === '';
}

export function mountCapture(): void {
  const root = mustFind('#captura');
  const store = createStore();
  const { answers } = store.get();

  // Llegar aquí sin haber terminado el cuestionario no puede producir un
  // diagnóstico a medias guardado en la base.
  if (pendingQuestions(answers).length > 0 || Object.keys(answers).length === 0) {
    window.location.replace('/diagnostia/cuestionario');
    return;
  }

  const email = el('input', {
    type: 'email',
    id: 'cap-email',
    name: 'email',
    class: 'cap-input',
    required: true,
    autocomplete: 'email',
    inputmode: 'email',
    placeholder: 'tucorreo@tuempresa.com',
  });

  const consent = el('input', { type: 'checkbox', id: 'cap-consent', class: 'cap-check', required: true });

  const status = el('p', { class: 'cap-status', role: 'status', 'aria-live': 'polite', hidden: true });

  const submit = el('button', { type: 'submit', class: 'btn btn-primary' }, ['Ver mi diagnóstico']);

  const form = el('form', { class: 'cap-form', novalidate: true }, [
    el('label', { class: 'cap-label', for: 'cap-email' }, ['Tu correo']),
    email,
    // El texto va dentro de un único span: el label es flex, así que cada hijo
    // suelto se convertiría en una columna y la frase se partiría en tres.
    el('label', { class: 'cap-consent', for: 'cap-consent' }, [
      consent,
      el('span', { class: 'cap-consent-text' }, [
        'Autorizo el tratamiento de mis datos personales conforme a la ',
        el('a', { href: '/diagnostia/privacidad', target: '_blank', rel: 'noopener' }, [
          'política de tratamiento de datos',
        ]),
        ' (Ley 1581 de 2012).',
      ]),
    ]),
    status,
    submit,
  ]);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setStatus(status, '', 'info');

    if (!EMAIL_PATTERN.test(email.value.trim())) {
      setStatus(status, 'Revisa el correo: parece que le falta algo.', 'error');
      email.focus();
      return;
    }
    if (!consent.checked) {
      setStatus(status, 'Necesitamos tu autorización para tratar tus datos.', 'error');
      consent.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Preparando tu diagnóstico…';
    setStatus(status, '', 'info');

    void send(email.value.trim(), answers)
      .then((id) => {
        window.location.assign(`/diagnostia/resultado/${id}`);
      })
      .catch((error: unknown) => {
        submit.disabled = false;
        submit.textContent = 'Ver mi diagnóstico';
        setStatus(status, error instanceof Error ? error.message : 'Algo falló. Inténtalo de nuevo.', 'error');
      });
  });

  root.append(
    el('h1', { class: 'cap-title' }, ['Tu diagnóstico está listo']),
    el('p', { class: 'cap-lead' }, [
      'Terminaste las preguntas. ¿A dónde te lo enviamos?',
    ]),
    form,
    el('p', { class: 'cap-note' }, [
      'Usamos tu correo para entregarte este reporte y, si lo pides, para hablar del resultado. No lo compartimos con terceros ni lo usamos para enviarte publicidad.',
    ]),
  );
}

/** Lo lee el reporte para decir, sin mentir, si el correo salio. */
export const EMAIL_FLAG_KEY = 'diagnostia:correo-enviado';

async function send(email: string, answers: Record<string, string>): Promise<string> {
  const response = await fetch('/api/diagnostia/diagnostico', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, consent: true, answers }),
  });

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : 'No pudimos guardar tu diagnóstico. Inténtalo de nuevo.';
    throw new Error(message);
  }

  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error('Respuesta inesperada del servidor');
  }

  const enviado = (payload as { emailSent?: unknown }).emailSent === true;
  try {
    sessionStorage.setItem(EMAIL_FLAG_KEY, enviado ? 'si' : 'no');
  } catch {
    // Sin almacenamiento el reporte simplemente no menciona el correo.
  }

  return String((payload as { id: unknown }).id);
}
