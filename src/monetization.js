export const AD_CONTACT_EMAIL = 'justformv@gmail.com';
export const AD_DURATION_MS = 10_000;
export const GAME_OVERS_PER_AD = 2;

export function shouldShowAdOnGameOver(gameOvers) {
  return Number.isInteger(gameOvers) && gameOvers > 0 && gameOvers % GAME_OVERS_PER_AD === 0;
}
