export const COMETS = Object.freeze([
  { id: 'sunfire', name: 'Sunfire', core: '#fffef4', highlight: '#fff4bb', mid: '#ffd16e', edge: '#ff91a8', glow: '#ffd166', trail: ['#ffd166', '#ff8fbd', '#71e5d5'] },
  { id: 'aqua', name: 'Aqua', core: '#f5ffff', highlight: '#d8fff8', mid: '#70f3dc', edge: '#5daaff', glow: '#5de4d0', trail: ['#9cffef', '#5de4d0', '#69c4ff'] },
  { id: 'rose', name: 'Rose', core: '#fff7fb', highlight: '#ffe0ed', mid: '#ff86bd', edge: '#c76aff', glow: '#ff6ead', trail: ['#ff8fc3', '#ff69ad', '#c18aff'] },
  { id: 'violet', name: 'Violet', core: '#fbf8ff', highlight: '#e8ddff', mid: '#ad8cff', edge: '#6968ff', glow: '#9a7bff', trail: ['#b39aff', '#8b7dff', '#6fc6ff'] },
  { id: 'ember', name: 'Ember', core: '#fffaf0', highlight: '#ffe3a3', mid: '#ffae5c', edge: '#ff5e5e', glow: '#ff8a4c', trail: ['#ffd166', '#ff9657', '#ff6574'] },
  { id: 'prism', name: 'Prism', core: '#ffffff', highlight: '#c9fff2', mid: '#77ddff', edge: '#df8dff', glow: '#8fe9ff', trail: ['#7ef5d5', '#72dfff', '#a995ff', '#ff86bd', '#ffd166'] }
]);

export const SCORE_STEP_PER_COMET = 10_000;

export function cometForLevel(level) {
  const safeLevel = Math.max(0, Math.floor(Number(level) || 0));
  return COMETS[safeLevel % COMETS.length];
}

export function cometLevelForScore(score) {
  return Math.floor(Math.max(0, Number(score) || 0) / SCORE_STEP_PER_COMET);
}
