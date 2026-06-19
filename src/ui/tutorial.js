// Interactive in-game tutorial.
// It runs on top of the prep screen, points at real UI areas, and asks
// small strategy questions so the player learns what each decision means.

import { createModal, el } from './components.js';

const STORAGE_KEY = 'coliseo:tutorialSeen:v2';

const TOUR_STEPS = [
  {
    selector: '[data-tour="coach"]',
    title: '1 · Lee el combate',
    kicker: 'Tu primer hábito',
    body: [
      'Antes de comprar, mira el bloque AHORA. Resume tu mejor jugada contra el rival actual.',
      'La confianza no es una nota absoluta: sube si tienes cobertura, buena formación, sinergias y suficientes piezas activas.',
    ],
    quiz: {
      question: 'Si la confianza sale baja, ¿qué miras primero?',
      options: [
        { label: 'Cobertura y formación', feedback: 'Exacto. Primero arregla daño útil y quién recibe golpes.' },
        { label: 'Solo comprar raro', feedback: 'Puede ayudar, pero una pieza rara sin rol ni cobertura suele ser una trampa cara.' },
        { label: 'Reroll sin plan', feedback: 'Reroll es bueno cuando sabes qué estás buscando; si no, quema economía.' },
      ],
    },
  },
  {
    selector: '[data-tour="shop"]',
    title: '2 · Compra con intención',
    kicker: 'Tienda',
    body: [
      'Cada carta intenta decirte por qué importa: COUNTER, EVO, SINERGIA, RARO, FRONT, TEMPO...',
      'No compres por llenar huecos. Compra si mejora una de tres cosas: daño contra el rival, evolución, o una sinergia/rol que tu equipo necesita.',
    ],
    quiz: {
      question: 'Ves una carta EVO y una carta neutral. ¿Cuál pesa más normalmente?',
      options: [
        { label: 'EVO', feedback: 'Sí. Evolucionar suele ser el salto de poder más limpio porque mejora stats sin ocupar otro slot.' },
        { label: 'Neutral barata', feedback: 'Solo si estás vacío o necesitas cuerpo. Si ya tienes línea EVO, priorízala.' },
        { label: 'Reroll siempre', feedback: 'Reroll antes de comprar una EVO suele perder valor salvo que falte oro para algo clave.' },
      ],
    },
  },
  {
    selector: '[data-tour="counter"]',
    title: '3 · Usa COUNTER como lupa',
    kicker: 'Botón táctico',
    body: [
      'COUNTER cuesta oro, pero fuerza la tienda hacia ataques eficaces contra el rival actual.',
      'Es ideal si perdiste una ronda, si el rival resiste tu daño, o si tu mejor ataque es neutral y necesitas romper el duelo.',
    ],
    quiz: {
      question: '¿Cuándo tiene más sentido pagar COUNTER?',
      options: [
        { label: 'Tras perder o ir justo', feedback: 'Bien. Es una inversión para corregir el matchup, no un botón decorativo.' },
        { label: 'Cada ronda siempre', feedback: 'Demasiado caro. A veces conviene guardar oro para interés o EVO.' },
        { label: 'Nunca', feedback: 'Te perderías una herramienta muy buena para enseñar qué tipos castigan al líder.' },
      ],
    },
  },
  {
    selector: '[data-tour="formation"]',
    title: '4 · Ordena la formación',
    kicker: 'Frontline',
    body: [
      'Los slots de la izquierda reciben más presión antes. FRONT/GUARD deberían aguantar; CORE/FLEX/ANCHOR pueden ser carries o piezas frágiles.',
      'Puedes arrastrar cartas o usar AUTO. Si un atacante rápido con poca vida está delante, probablemente estás regalando daño.',
    ],
    quiz: {
      question: '¿Dónde pondrías un Pokémon rápido pero frágil?',
      options: [
        { label: 'Atrás, como carry', feedback: 'Correcto. Que pegue antes de caer, pero sin comerse el primer golpe.' },
        { label: 'Siempre slot 1', feedback: 'Solo si quieres sacrificarlo. Normalmente slot 1 es para HP/aguante.' },
        { label: 'En reserva siempre', feedback: 'La reserva sirve, pero si es tu mejor daño quizá debe entrar atrás.' },
      ],
    },
    action: {
      label: 'Probar AUTO',
      run: () => document.querySelector('[data-tour="formation"] .formation-preset')?.click(),
    },
  },
  {
    selector: '[data-tour="details"]',
    title: '5 · Abre detalles si dudas',
    kicker: 'Lectura avanzada',
    body: [
      'DETALLES no es obligatorio cada ronda, pero ahí ves el mapa, el rival, cobertura ideal, amenaza rival y tu mejor presión.',
      'Úsalo cuando una pelea se siente rara: normalmente descubrirás que falta un tipo, que tu carry está delante, o que un objeto está mal puesto.',
    ],
    quiz: {
      question: '¿Qué dato te ayuda más para elegir una MT?',
      options: [
        { label: 'Cobertura ideal', feedback: 'Sí. Si el rival sufre contra Agua, Tierra o Hielo, una MT de ese tipo puede cambiar la ronda.' },
        { label: 'Nombre del trainer', feedback: 'Da sabor, pero la decisión real sale de tipos, moves y regla.' },
        { label: 'Solo el sprite', feedback: 'Bonito, pero no gana combates.' },
      ],
    },
    action: {
      label: 'Abrir DETALLES',
      run: () => {
        const details = document.querySelector('[data-tour="details"]');
        if (details) details.open = true;
      },
    },
  },
  {
    selector: '[data-tour="economy"]',
    title: '6 · No gastes por ansiedad',
    kicker: 'Oro, HP, interés',
    body: [
      'Guardar oro da interés: +1 por cada 5 de oro al terminar combate. Comprar mejora poder; ahorrar mejora futuro.',
      'LOCK guarda una tienda buena para después. ROLL busca opciones nuevas. La decisión clave es: ¿esta compra gana la ronda o escala mi equipo?',
    ],
    quiz: {
      question: 'Tienes 5 de oro y una tienda mediocre. ¿Qué opción suele ser sana?',
      options: [
        { label: 'Guardar si puedes ganar', feedback: 'Exacto. Si el combate parece bueno, el interés te da tempo para la siguiente ronda.' },
        { label: 'Gastar todo siempre', feedback: 'A veces sí, pero gastar sin mejora real te deja pobre y no más fuerte.' },
        { label: 'Lock cualquier tienda', feedback: 'LOCK vale cuando hay una carta que quieres comprar o conservar, no por costumbre.' },
      ],
    },
  },
  {
    selector: '[data-tour="battle"]',
    title: '7 · Checklist antes de combatir',
    kicker: 'Decisión final',
    body: [
      'Pulsa combatir cuando puedas responder: ¿tengo suficiente daño?, ¿mi frontline aguanta?, ¿hay una EVO o objeto obvio que falta?',
      'Perder no acaba la run de inmediato: pierdes HP, cobras bonus de remontada y repites el rival. Aprende de la pelea y corrige una cosa concreta.',
    ],
    quiz: {
      question: 'Tras perder, ¿cuál es el mejor siguiente paso?',
      options: [
        { label: 'Corregir una causa', feedback: 'Eso es. Cambia formación, busca counter o mueve objeto; no rehagas todo a ciegas.' },
        { label: 'Vender todo', feedback: 'Demasiado brusco. Normalmente solo falta una pieza o una posición.' },
        { label: 'Repetir igual', feedback: 'Puede funcionar por azar, pero aprenderás menos y gastarás HP.' },
      ],
    },
  },
];

let modal = null;
let focusEl = null;
let stepIndex = 0;
let answers = {};
let renderSeq = 0;

export function maybeAutoOpen() {
  if (typeof localStorage === 'undefined') return;
  if (localStorage.getItem(STORAGE_KEY)) return;
  openTutorial({ manual: false });
}

export function openTutorial({ manual = false } = {}) {
  if (modal) return;
  stepIndex = 0;
  answers = {};
  modal = createModal({
    title: 'Tutorial de Poké Autobattler',
    className: 'tutorial-overlay',
    cardClassName: 'tutorial-card tutorial-tour-card',
    dismissOnBackdrop: manual,
    body: [],
    onClose: () => {
      clearFocus();
      modal = null;
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, '1');
    },
  });
  render();
}

function close() {
  modal?.close();
}

function nextStep() {
  stepIndex = Math.min(TOUR_STEPS.length - 1, stepIndex + 1);
  render();
}

function previousStep() {
  stepIndex = Math.max(0, stepIndex - 1);
  render();
}

function answerStep(optionIndex) {
  answers[stepIndex] = optionIndex;
  render();
}

function render() {
  if (!modal) return;
  const seq = ++renderSeq;
  clearFocus();
  modal.card.innerHTML = '';

  const step = TOUR_STEPS[stepIndex];
  const target = document.querySelector(step.selector);
  if (target) {
    target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'center' });
    requestAnimationFrame(() => {
      if (seq === renderSeq) placeFocus(target);
    });
  }

  const selectedAnswer = answers[stepIndex];
  const selectedOption = selectedAnswer != null ? step.quiz.options[selectedAnswer] : null;
  const cardChildren = [
    el('div', { class: 'tutorial-progress' }, [
      ...TOUR_STEPS.map((_, i) =>
        el('span', { class: `tut-pip ${i === stepIndex ? 'cur' : ''} ${i < stepIndex ? 'done' : ''}` })),
    ]),
    el('div', { class: 'tutorial-step-num' }, [`PASO ${stepIndex + 1} / ${TOUR_STEPS.length}`]),
    el('div', { class: 'tutorial-kicker' }, [step.kicker]),
    el('div', { class: 'tutorial-title' }, [step.title]),
    el('div', { class: 'tutorial-body' }, [
      ...step.body.map((p) => el('p', {}, [p])),
      target ? null : el('p', { class: 'tutorial-missing' }, ['Entra en preparación para ver este punto señalado sobre la interfaz.']),
    ]),
    el('div', { class: 'tutorial-decision', role: 'radiogroup', 'aria-label': step.quiz.question }, [
      el('strong', {}, [step.quiz.question]),
      el('div', { class: 'tutorial-choice-grid' }, step.quiz.options.map((option, idx) =>
        el('button', {
          class: `tutorial-choice ${selectedAnswer === idx ? 'selected' : ''}`,
          role: 'radio',
          'aria-checked': selectedAnswer === idx ? 'true' : 'false',
          onClick: () => answerStep(idx),
        }, [option.label]))),
      step.action ? el('button', {
        class: 'tutorial-inline-action',
        onClick: () => {
          step.action.run();
          setTimeout(render, 60);
        },
      }, [step.action.label]) : null,
      selectedOption ? el('div', { class: 'tutorial-feedback' }, [selectedOption.feedback]) : null,
    ]),
    el('div', { class: 'tutorial-actions' }, [
      stepIndex > 0
        ? el('button', { class: 'btn btn-ghost', onClick: previousStep }, ['◀ Atrás'])
        : el('span', {}),
      stepIndex < TOUR_STEPS.length - 1
        ? el('button', { class: 'btn btn-primary', onClick: nextStep }, ['Siguiente ▶'])
        : el('button', { class: 'btn btn-primary', onClick: close }, ['Lo pillé']),
      el('button', { class: 'btn btn-ghost btn-sm tut-skip', onClick: close }, ['Cerrar']),
    ]),
  ];
  cardChildren.forEach((node) => modal.card.appendChild(node));
}

function clearFocus() {
  if (focusEl) {
    focusEl.remove();
    focusEl = null;
  }
}

function placeFocus(target) {
  if (!modal || !target) return;
  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  focusEl = el('div', {
    class: 'tutorial-focus-box',
    style: {
      left: `${Math.max(8, rect.left - 8)}px`,
      top: `${Math.max(8, rect.top - 8)}px`,
      width: `${Math.min(window.innerWidth - 16, rect.width + 16)}px`,
      height: `${Math.min(window.innerHeight - 16, rect.height + 16)}px`,
    },
  }, [
    el('span', {}, ['MIRA AQUÍ']),
  ]);
  modal.overlay.appendChild(focusEl);
}
