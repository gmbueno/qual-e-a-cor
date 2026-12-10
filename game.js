import { palette } from './palette.js';

const limit = 6;
const dayMs = 86_400_000;
const date = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
});

function dayKey() {
  const parts = date.formatToParts(new Date());
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type).value).join('-');
}

const byId = id => document.getElementById(id);
const form = byId('guess-form');
const inputs = ['red', 'green', 'blue'].map(byId);
const channelNames = ['R', 'G', 'B'];
const channelLabels = ['Vermelho', 'Verde', 'Azul'];
const sample = byId('sample');
const targetSwatch = byId('target-swatch');
const guessSwatch = byId('guess-swatch');
const easyButton = byId('easy');
const easyKey = 'qual-e-a-cor:easy';
const history = byId('attempts');
const dialog = byId('help');

let day;
let dailyIndex;
let storageKey;
let mode;
let target;
let guesses;
let practiceRound;
let easy = false;

try { easy = localStorage.getItem(easyKey) === 'true'; } catch { /* Storage is optional. */ }

function readDaily() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      return saved.slice(0, limit).filter(guess => Array.isArray(guess) && guess.length === 3 && guess.every(isChannel));
    }
  } catch {
    // The game remains usable when browser storage is unavailable.
  }
  return [];
}

function isChannel(value) {
  return Number.isInteger(value) && value >= 0 && value <= 255;
}

function compare(guess) {
  return guess.map((value, index) => {
    const difference = target.rgb[index] - value;
    if (difference === 0) return { value, status: 'exact', symbol: '✓', hint: 'exato' };
    const close = Math.abs(difference) <= 10;
    const up = difference > 0;
    const distance = close ? 'até 10 pontos' : 'mais de 10 pontos';
    return { value, status: close ? 'close' : 'far', symbol: up ? '↑' : '↓',
      hint: (up ? 'aumente' : 'diminua') + ', ' + distance };
  });
}

function outcome() {
  if (guesses.some(guess => guess.every((value, index) => value === target.rgb[index]))) return 'won';
  return guesses.length >= limit ? 'lost' : 'playing';
}

function renderComponents(group, rgb) {
  group.hidden = !easy;
  if (!easy) return;
  group.classList.toggle('pending', !rgb);
  Array.from(group.children).forEach((component, channel) => {
    const label = channelLabels[channel];
    if (!rgb) {
      component.style.removeProperty('--channel-color');
      component.style.removeProperty('--channel-strength');
      component.setAttribute('aria-label', label + ' sem palpite');
      return;
    }
    const intensity = rgb[channel];
    const strength = intensity * 100 / 255;
    const approximate = Math.round(strength / 10) * 10;
    const isolated = rgb.map((value, index) => index === channel ? value : 0);
    component.style.setProperty('--channel-color', 'rgb(' + isolated.join(', ') + ')');
    component.style.setProperty('--channel-strength', strength + '%');
    component.setAttribute('aria-label', label + ', intensidade aproximada de ' + approximate + '%');
  });
}

function renderSample(done, last) {
  const split = easy || Boolean(last);
  easyButton.setAttribute('aria-pressed', String(easy));
  sample.classList.toggle('split', split);
  byId('guess-side').hidden = !split;
  targetSwatch.style.setProperty('--swatch-color', target.hex);
  targetSwatch.setAttribute('aria-label', done ? 'Amostra de ' + target.name : 'Amostra da cor misteriosa');
  byId('swatch-empty').hidden = Boolean(last);
  if (last) guessSwatch.style.setProperty('--swatch-color', 'rgb(' + last.join(', ') + ')');
  else guessSwatch.style.removeProperty('--swatch-color');
  guessSwatch.setAttribute('aria-label', last ? 'Último palpite, RGB ' + last.join(', ') : 'Nenhum palpite enviado');
  renderComponents(byId('target-components'), target.rgb);
  renderComponents(byId('guess-components'), last);
}

function render() {
  const status = outcome();
  const done = status !== 'playing';
  const last = guesses.at(-1);
  byId('daily').setAttribute('aria-pressed', String(mode === 'daily'));
  byId('practice').setAttribute('aria-pressed', String(mode === 'practice'));
  renderSample(done, last);
  byId('round-label').textContent = mode === 'daily' ? 'Amostra do dia' : 'Amostra de treino';
  byId('sample-name').textContent = done ? target.name : 'Cor misteriosa';
  byId('sample-code').textContent = done ? target.hex : '#??????';
  byId('counter').textContent = guesses.length + ' / ' + limit;
  form.hidden = done;
  byId('result').hidden = !done;
  if (done) {
    byId('result-title').textContent = status === 'won' ? 'Você acertou!' : 'Fim das tentativas';
    byId('result-detail').textContent = 'RGB ' + target.rgb.join(', ') + ' · CSS ' + target.keyword;
    byId('next').firstChild.textContent = mode === 'daily' ? 'Jogar no treino ' : 'Nova cor ';
  }
  byId('empty').hidden = Boolean(last);
  history.replaceChildren(...guesses.map(compare).reverse().map(cells => {
    const row = document.createElement('li');
    row.className = 'attempt';
    cells.forEach(({ value, status, symbol, hint }, index) => {
      const cell = document.createElement('span');
      const icon = document.createElement('span');
      cell.className = 'cell ' + status;
      cell.title = channelNames[index] + ' ' + value + ', ' + hint;
      const readableHint = document.createElement('span');
      readableHint.className = 'sr-only';
      readableHint.textContent = channelNames[index] + ' ' + value + ', ' + hint;
      const number = document.createElement('span');
      number.setAttribute('aria-hidden', 'true');
      number.textContent = value;
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = symbol;
      cell.append(readableHint, number, icon);
      row.append(cell);
    });
    return row;
  }));
}

function switchMode(nextMode, newPractice = false) {
  mode = nextMode;
  if (mode === 'daily') {
    day = dayKey();
    const dayNumber = Math.floor(Date.parse(day + 'T00:00:00Z') / dayMs);
    dailyIndex = dayNumber % palette.length;
    target = palette[dailyIndex];
    storageKey = 'qual-e-a-cor:v1:' + day + ':' + target.keyword;
    guesses = readDaily();
  } else {
    if (!practiceRound || newPractice) {
      const previous = practiceRound?.target;
      const choices = palette.filter((color, index) => index !== dailyIndex && color !== previous);
      practiceRound = { target: choices[Math.floor(Math.random() * choices.length)], guesses: [] };
    }
    ({ target, guesses } = practiceRound);
  }
  const last = guesses.at(-1);
  inputs.forEach((input, index) => { input.value = last?.[index] ?? ''; });
  byId('feedback').textContent = '';
  render();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (outcome() !== 'playing') return;
  const guess = inputs.map(input => input.valueAsNumber);
  if (!guess.every(isChannel)) return;
  guesses.push(guess);
  if (mode === 'daily') {
    try { localStorage.setItem(storageKey, JSON.stringify(guesses)); } catch { /* Storage is optional. */ }
  }
  render();
  if (outcome() !== 'playing') {
    byId('result-title').focus();
    return;
  }
  byId('feedback').textContent = 'Tentativa ' + guesses.length + '. ' + compare(guess).map(
    (cell, index) => channelNames[index] + ' ' + cell.value + ', ' + cell.hint,
  ).join('. ');
  inputs[0].focus();
  inputs[0].select();
});

byId('daily').addEventListener('click', () => { if (mode !== 'daily' || dayKey() !== day) switchMode('daily'); });
byId('practice').addEventListener('click', () => { if (mode !== 'practice') switchMode('practice'); });
byId('next').addEventListener('click', () => {
  switchMode('practice', mode === 'practice');
  inputs[0].focus();
});
byId('help-button').addEventListener('click', () => dialog.showModal());
easyButton.addEventListener('click', () => {
  easy = !easy;
  try { localStorage.setItem(easyKey, String(easy)); } catch { /* Storage is optional. */ }
  renderSample(outcome() !== 'playing', guesses.at(-1));
});

window.render_game_to_text = () => JSON.stringify({
  mode, day, easy, status: outcome(), attempts: guesses.map(compare),
  answer: outcome() === 'playing' ? undefined : target,
});

switchMode('daily');
