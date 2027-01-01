// Simulación local. No inicia sesión ni escribe registros de Jornada.
const card = document.querySelector('.card');
const tabs = [...card.querySelectorAll('[role=tab]')];
const clock = card.querySelector('#clock');
const timer = clock.querySelector('time');
const pause = clock.querySelector('#pause');
const punch = clock.querySelector('#punch');
const arc = clock.querySelector('#arc');
const hand = clock.querySelector('#hand');
const breaks = clock.querySelector('#breaks');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let state = 'idle';
let worked = 0;
let paused = 0;
let since = performance.now();
let interval;
const pad = n => String(n).padStart(2, '0');
const elapsed = () => (performance.now() - since) / 1000;

function render() {
  if (state === 'idle') {
    const now = new Date();
    timer.textContent = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join(':');
    timer.dateTime = timer.textContent;
    arc.setAttribute('stroke-dasharray', now.getSeconds() + ' 60');
    hand.setAttribute('transform', 'rotate(' + now.getSeconds() * 6 + ' 90 90)');
    breaks.textContent = '0 min';
    return;
  }
  const total = Math.floor(worked + (state === 'running' ? elapsed() : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  timer.textContent = [h, m, s].map(pad).join(':');
  timer.dateTime = 'PT' + h + 'H' + m + 'M' + s + 'S';
  arc.setAttribute('stroke-dasharray', s + ' 60');
  hand.setAttribute('transform', 'rotate(' + s * 6 + ' 90 90)');
  const rest = Math.floor(paused + (state === 'paused' ? elapsed() : 0));
  breaks.textContent = rest < 60 ? rest + ' s' : Math.floor(rest / 60) + ' min';
}

function sync() {
  clearInterval(interval);
  if (clock.hidden || document.hidden) return;
  render();
  interval = setInterval(render, 1000);
}

function change(next) {
  if (state === 'running') worked += elapsed();
  if (state === 'paused') paused += elapsed();
  if (state === 'done' || state === 'idle') {
    worked = paused = 0;
    clock.querySelector('#arrival').textContent = new Date().toLocaleTimeString('es-ES', {hour:'2-digit', minute:'2-digit'});
  }
  since = performance.now();
  state = next;
  clock.dataset.state = state;
  clock.querySelector('.state').textContent = { running:'En jornada', paused:'En pausa', done:'Finalizada', idle:'Sin fichar' }[state];
  pause.hidden = state === 'done' || state === 'idle';
  pause.querySelector('span').textContent = state === 'paused' ? 'Reanudar' : 'Pausar';
  punch.querySelector('span').textContent = (state === 'done' || state === 'idle') ? 'Fichar entrada' : 'Fichar salida';
  sync();
}

function select(tab) {
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
  }
  tab.focus({ preventScroll: true });
  sync();
  if (matchMedia('(max-width: 820px)').matches) {
    const preview = card.querySelector('.preview');
    preview.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => select(tab));
  tab.addEventListener('keydown', event => {
    const keys = { ArrowRight:index + 1, ArrowLeft:index - 1, Home:0, End:tabs.length - 1 };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    select(tabs[(keys[event.key] + tabs.length) % tabs.length]);
  });
});
pause.addEventListener('click', () => change(state === 'paused' ? 'running' : 'paused'));
punch.addEventListener('click', () => change((state === 'done' || state === 'idle') ? 'running' : 'done'));
document.addEventListener('visibilitychange', sync);
card.querySelector('.explore').hidden = false;
card.querySelector('.actions').hidden = false;
sync();
