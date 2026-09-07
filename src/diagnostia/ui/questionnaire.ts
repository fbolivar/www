import { buildPages, isPageComplete, totalVisibleQuestions, type Page } from './pages.js';
import { clear, el, mustFind, setWidthPercent } from './dom.js';
import { questionCard } from './question-card.js';
import { createStore, type Store } from './store.js';

/** A dónde va el usuario cuando termina de responder. */
const CAPTURE_URL = '/diagnostia/reporte';

function progressBar(page: Page, pageIndex: number, pages: readonly Page[], total: number) {
  const last = page.firstQuestionNumber + page.questions.length - 1;
  const percent = Math.round((last / Math.max(total, 1)) * 100);

  const fill = el('span', { class: 'q-progress-fill' });
  setWidthPercent(fill, percent);

  return el('div', { class: 'q-progress' }, [
    el('div', { class: 'q-progress-head' }, [
      el('span', { class: 'q-progress-domain' }, [page.domain.name]),
      el('span', { class: 'q-progress-count' }, [
        total > 0 && page.questions.length > 1
          ? `Preguntas ${page.firstQuestionNumber}–${last} de ${total}`
          : `Pregunta ${page.firstQuestionNumber} de ${total}`,
      ]),
    ]),
    el('div', {
      class: 'q-progress-track',
      role: 'progressbar',
      'aria-valuenow': percent,
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-label': `Paso ${pageIndex + 1} de ${pages.length}`,
    }, [fill]),
  ]);
}

function render(store: Store, root: HTMLElement): void {
  const { answers, pageIndex } = store.get();
  const pages = buildPages(answers);
  if (pages.length === 0) return;

  // La ramificación pudo acortar el cuestionario por debajo del cursor.
  const index = Math.min(pageIndex, pages.length - 1);
  const page = pages[index]!;
  const total = totalVisibleQuestions(answers);
  const complete = isPageComplete(page, answers);

  clear(root);

  const cards = page.questions.map((question) =>
    questionCard(question, answers, (questionId, optionId) => {
      store.answer(questionId, optionId);
    }),
  );

  const back = el('button', {
    type: 'button',
    class: 'btn btn-ghost',
    disabled: index === 0,
  }, ['Anterior']);
  back.addEventListener('click', () => store.goTo(index - 1));

  const isLast = index === pages.length - 1;
  const next = el('button', {
    type: 'button',
    class: 'btn btn-primary',
    disabled: !complete,
  }, [isLast ? 'Ver mi diagnóstico' : 'Siguiente']);
  next.addEventListener('click', () => {
    if (!complete) return;
    if (isLast) window.location.assign(CAPTURE_URL);
    else store.goTo(index + 1);
  });

  root.append(
    progressBar(page, index, pages, total),
    el('p', { class: 'q-domain-intro' }, [page.domain.intro]),
    el('form', { class: 'q-form', novalidate: true }, cards),
    el('div', { class: 'q-nav' }, [back, next]),
  );

  // Llevar la vista a la primera pregunta es una comodidad, no un requisito:
  // si el entorno no lo soporta, el cuestionario debe seguir funcionando.
  const heading = root.querySelector('.q-text');
  if (heading !== null && typeof heading.scrollIntoView === 'function') {
    heading.scrollIntoView({ block: 'nearest' });
  }
}

export function mountQuestionnaire(): void {
  const root = mustFind('#cuestionario');
  const store = createStore();

  // Una recarga a mitad del cuestionario debe caer donde estaba, no al final
  // de una rama que ya no existe.
  const pages = buildPages(store.get().answers);
  if (store.get().pageIndex >= pages.length) store.goTo(Math.max(0, pages.length - 1));

  store.subscribe(() => render(store, root));
  render(store, root);

  // Importación dinámica dentro de una condición que esbuild resuelve en
  // compilación: en el bundle de producción esta rama desaparece entera y
  // los perfiles de prueba no llegan al navegador del usuario.
  if (process.env.NODE_ENV !== 'production') {
    void import('./dev-profiles').then((module) => module.mountDevProfiles(store));
  }
}
