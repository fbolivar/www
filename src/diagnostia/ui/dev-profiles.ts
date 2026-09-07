import { TEST_PROFILES } from '../data/profiles.js';
import { el } from './dom.js';
import type { Store } from './store.js';

/**
 * Selector de perfiles de prueba, solo en desarrollo.
 *
 * Este módulo solo se importa desde una rama que esbuild elimina al compilar
 * para producción, así que ni este código ni los perfiles llegan al navegador
 * del usuario. No es una comprobación en caliente que se pueda burlar desde
 * la consola: el código no viaja.
 */
export function mountDevProfiles(store: Store): void {
  const buttons = TEST_PROFILES.map((profile) => {
    const button = el('button', { type: 'button', class: 'dev-profile', title: profile.description }, [
      profile.company,
    ]);
    button.addEventListener('click', () => {
      store.reset();
      for (const [questionId, optionId] of Object.entries(profile.answers)) {
        store.answer(questionId, optionId);
      }
      window.location.assign('/diagnostia/reporte');
    });
    return button;
  });

  const reset = el('button', { type: 'button', class: 'dev-profile' }, ['Vaciar respuestas']);
  reset.addEventListener('click', () => store.reset());

  document.body.append(
    el('aside', { class: 'dev-bar', 'aria-label': 'Perfiles de prueba (solo desarrollo)' }, [
      el('span', { class: 'dev-bar-label' }, ['Perfiles de prueba']),
      ...buttons,
      reset,
    ]),
  );
}
