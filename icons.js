/* lux.arcade – Logo und Linien-Icons für alle Spiele (SVG, goldfarben über currentColor) */
(() => {
'use strict';
const P = {
  blocks: '<rect x="8" y="8" width="14" height="14" rx="2"/><rect x="26" y="8" width="14" height="14" rx="2"/><rect x="8" y="26" width="14" height="14" rx="2"/><rect x="26" y="26" width="14" height="14" rx="2" fill="currentColor" fill-opacity=".25"/>',
  tetro: '<path d="M8 20h10v-10h10v10h12v10H28v10H18V30H8z"/>',
  hole: '<ellipse cx="24" cy="32" rx="18" ry="10"/><ellipse cx="24" cy="33.5" rx="11" ry="5" fill="currentColor" fill-opacity=".3"/><path d="M28 7l9 8-7 10-9-9z"/><path d="M13 9l4 5M10 17l5 3"/>',
  snake: '<path d="M10 36c0-6 6-6 10-6s10 0 10-6-6-6-10-6-10 0-10-6 6-6 10-6h10"/><circle cx="38" cy="10" r="2" fill="currentColor"/>',
  ball: '<circle cx="24" cy="24" r="14"/><path d="M14 14c6 6 14 6 20 0M14 34c6-6 14-6 20 0"/>',
  bird: '<path d="M8 26c6-10 16-12 24-8l8-4-2 8c2 8-6 16-16 16-8 0-14-4-14-12z"/><circle cx="30" cy="22" r="1.6" fill="currentColor"/>',
  bolt: '<path d="M26 6 12 28h11l-3 14 16-23H25z"/>',
  gem: '<path d="M12 10h24l8 10-20 20L4 20z"/><path d="M4 20h40M18 10l-4 10 10 20 10-20-4-10"/>',
  n2048: '<rect x="8" y="8" width="32" height="32" rx="5"/><path d="M15 21c0-3 6-3 6 0 0 3-6 5-6 8h6M27 21c0-3 6-3 6 0 0 3-6 5-6 8h6"/>',
  bulb: '<path d="M17 30c-3-3-5-6-5-10a12 12 0 0 1 24 0c0 4-2 7-5 10v4H17z"/><path d="M18 40h12"/>',
  grid: '<rect x="8" y="8" width="32" height="32" rx="3"/><path d="M19 8v32M29 8v32M8 19h32M8 29h32"/>',
  cards: '<rect x="10" y="12" width="18" height="26" rx="3" transform="rotate(-10 19 25)"/><rect x="20" y="10" width="18" height="26" rx="3"/><path d="M29 19l3 4-3 4-3-4z" fill="currentColor"/>',
  mine: '<circle cx="24" cy="26" r="11"/><path d="M24 6v6M24 40v2M8 26h4M36 26h4M13 15l3 3M35 15l-3 3"/>',
  simon: '<path d="M24 8a16 16 0 0 1 16 16H24zM8 24A16 16 0 0 1 24 8v16zM24 40A16 16 0 0 1 8 24h16zM40 24a16 16 0 0 1-16 16V24z"/>',
  crown: '<path d="M8 34 6 14l10 8 8-12 8 12 10-8-2 20z"/><path d="M8 40h32"/>',
  chip: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="9"/><path d="M24 9v4M24 35v4M9 24h4M35 24h4"/>',
  target: '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2.5" fill="currentColor"/>',
  hammer: '<path d="M10 14h18v8H10zM20 22v20"/><path d="M28 16l8-4v12l-8-4"/>',
  rocket: '<path d="M24 6c8 6 10 16 6 26h-12C14 22 16 12 24 6z"/><circle cx="24" cy="18" r="3"/><path d="M18 32l-6 6M30 32l6 6M24 34v8"/>',
  planet: '<circle cx="24" cy="24" r="9"/><ellipse cx="24" cy="24" rx="19" ry="7" transform="rotate(-20 24 24)"/>',
  knife: '<path d="M12 36 34 14c4-4 6 0 2 4L16 40z"/><path d="M10 38l4 4"/>',
  clock: '<circle cx="24" cy="26" r="15"/><path d="M24 18v8l6 4M20 6h8"/>',
  maze: '<path d="M8 8h32v32H8zM16 8v16h8M32 16v16h-8v8M16 32h-8"/>',
  brain: '<path d="M18 10c-6 0-8 6-6 10-4 2-4 10 2 12 0 6 8 8 10 4V10c-2-2-4-1-6 0zM30 10c6 0 8 6 6 10 4 2 4 10-2 12 0 6-8 8-10 4"/>',
  letters: '<path d="M8 36 16 12l8 24M11 28h10M28 14h8c6 0 6 10 0 10h-8zM28 24h9c6 0 6 12 0 12h-9z"/>',
  quiz: '<circle cx="24" cy="24" r="17"/><path d="M19 19c0-6 10-6 10 0 0 4-5 4-5 8"/><circle cx="24" cy="33" r="1.6" fill="currentColor"/>',
  xo: '<path d="M8 8l12 12M20 8 8 20"/><circle cx="34" cy="34" r="6"/><path d="M24 4v40M4 24h40"/>',
  drop: '<path d="M24 6c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 4-12 12-22z"/>',
  tower: '<path d="M6 40h36M14 36h20M17 30h14M20 24h8M24 8v28"/>',
  dice: '<rect x="8" y="8" width="32" height="32" rx="6"/><circle cx="17" cy="17" r="2.4" fill="currentColor"/><circle cx="24" cy="24" r="2.4" fill="currentColor"/><circle cx="31" cy="31" r="2.4" fill="currentColor"/>',
  meme: '<rect x="7" y="7" width="34" height="34" rx="4"/><path d="M12 13h24M15 35h18"/><circle cx="19" cy="22" r="1.8" fill="currentColor"/><circle cx="29" cy="22" r="1.8" fill="currentColor"/><path d="M17 27c3 3.5 11 3.5 14 0"/>',
  hand: '<path d="M16 26V12a3 3 0 0 1 6 0v10M22 22V8a3 3 0 0 1 6 0v14M28 22V11a3 3 0 0 1 6 0v17c0 8-5 13-12 13-6 0-9-4-12-10l-3-6c-1-3 3-5 5-2l4 5"/>',
  keys: '<rect x="6" y="14" width="36" height="22" rx="4"/><path d="M12 21h2M18 21h2M24 21h2M30 21h2M36 21h0M14 29h20"/>',
  arrow: '<path d="M24 40V10M12 22 24 10l12 12"/>',
  balloon: '<ellipse cx="24" cy="18" rx="11" ry="13"/><path d="M24 31l-2 3h4zM24 34c0 4-4 5-2 10"/>',
  palette: '<path d="M24 6a18 18 0 0 0 0 36c4 0 4-4 2-6s0-6 4-6h6a6 6 0 0 0 6-6C42 14 34 6 24 6z"/><circle cx="15" cy="20" r="2.5" fill="currentColor"/><circle cx="22" cy="13" r="2.5" fill="currentColor"/><circle cx="31" cy="14" r="2.5" fill="currentColor"/>',
  star: '<path d="M24 6l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z"/>',
  ufo: '<ellipse cx="24" cy="26" rx="17" ry="6"/><path d="M14 23c0-7 4-11 10-11s10 4 10 11"/><path d="M14 36l-3 5M34 36l3 5M24 33v6"/>',
  ruler: '<rect x="6" y="18" width="36" height="12" rx="2"/><path d="M12 18v5M18 18v7M24 18v5M30 18v7M36 18v5"/>',
  lantern: '<path d="M24 4v5M17 9h14l3 6H14z"/><path d="M14 15h20l-3 21H17z"/><path d="M18 36h12v4H18z"/><path d="M24 20c-3.5 3.5-3.5 7 0 10 3.5-3 3.5-6.5 0-10z"/>',
  dots: '<circle cx="14" cy="14" r="4"/><circle cx="34" cy="14" r="4"/><circle cx="24" cy="24" r="4"/><circle cx="14" cy="34" r="4"/><circle cx="34" cy="34" r="4"/>',
  lock: '<rect x="10" y="22" width="28" height="20" rx="4"/><path d="M16 22v-6a8 8 0 0 1 16 0v6"/><circle cx="24" cy="32" r="3"/>',
  wave: '<path d="M4 24c4-8 8-8 12 0s8 8 12 0 8-8 12 0 4 4 4 4"/><path d="M4 34c4-6 8-6 12 0s8 6 12 0 8-6 12 0"/>',
  chat: '<path d="M8 10h32v20H18l-10 8z"/><path d="M16 18h16M16 24h10"/>',
  pencil: '<path d="M12 36l3-10L32 9l7 7-17 17z"/><path d="M28 13l7 7M12 36l10-3"/><path d="M8 42h12"/>',
  wolf: '<path d="M24 43l-6-7-9-6-3-11L10 4l10 9h8L38 4l4 15-3 11-9 6z"/><path d="M15 23l5 2M33 23l-5 2M21 35h6"/>',
  people: '<circle cx="17" cy="16" r="6"/><circle cx="33" cy="18" r="5"/><path d="M5 40c0-8 6-13 12-13s12 5 12 13M29 40c0-6 2-11 9-11 4 0 6 3 6 11"/>'
};
const MAP = { tetris: 'tetro', schlund: 'hole', snake: 'snake', breakout: 'ball', flap: 'bird', reaction: 'bolt', blocks: 'blocks', match3: 'gem', g2048: 'n2048', lights: 'bulb', slide: 'grid', memory: 'cards', mines: 'mine', simon: 'simon', chess: 'crown', connect4: 'chip',
  whack: 'hammer', tapdot: 'target', catch: 'hand', dodge: 'bolt', jump: 'arrow', stack: 'tower', pong: 'ball', invaders: 'ufo', balloon: 'balloon', fruit: 'knife', orbit: 'planet', gravity: 'planet', rhythm: 'wave', knife: 'knife', cps: 'hand', aim: 'target', stopwatch: 'clock', maze: 'maze', lunar: 'rocket', darts: 'target',
  stroop: 'palette', mathrush: 'brain', odd: 'dots', schulte: 'grid', memgrid: 'grid', scramble: 'letters', hangman: 'letters', compare: 'brain', quiz: 'quiz', countdots: 'dots',
  tictactoe: 'xo', nim: 'tower', watersort: 'drop', flood: 'drop', hanoi: 'tower', mastermind: 'lock', higherlower: 'cards', pig: 'dice', rps: 'hand', sudoku4: 'grid', typing: 'keys', arrows: 'arrow', chain: 'star', pump: 'balloon', tunnel: 'wave', guess: 'quiz', popstar: 'star', wordle: 'letters', estimate: 'ruler', colormix: 'palette',
  uno: 'cards', c4net: 'chip', blitz: 'bolt', maumau: 'cards', blackjack: 'cards', quizroyale: 'quiz', sudoku: 'grid', reversi: 'chip', tttnet: 'xo', boxes: 'dots', kritzel: 'pencil', meme: 'meme', rudelnacht: 'wolf', estate: 'crown', arcade: 'bolt', puzzle: 'blocks', denken: 'brain', brett: 'crown', multi: 'people', pro: 'crown' };
const svg = (inner, cls) => `<svg class="${cls || 'lx-ic'}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
let logoN = 0;
const logo = () => { const id = 'lxg' + (++logoN); return `<svg class="lx-logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3a1"/><stop offset=".55" stop-color="#d4af37"/><stop offset="1" stop-color="#9c7a24"/></linearGradient></defs><path d="M32 3 61 32 32 61 3 32z" fill="#0b0a09" stroke="url(#${id})" stroke-width="2.4"/><path d="M32 11 53 32 32 53 11 32z" fill="none" stroke="url(#${id})" stroke-width=".8" opacity=".6"/><path d="M24 20h10v2h-3v20h9l2-5h2l-1 7H24v-2h3V22h-3z" fill="url(#${id})"/></svg>`; };
window.LuxIcons = { icon: (id, cls) => svg(P[MAP[id]] || P[id] || P.star, cls), logo, has: id => !!MAP[id] };
})();
