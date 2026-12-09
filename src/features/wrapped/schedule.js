// Cuándo se ve el Wrapped. Vista previa para Tebii con ?preview=wrapped (Alex no la verá)
export const WRAPPED_YEAR = 2026;
export const WRAPPED_FROM = '2026-12-20'; // sale la primera vez que abre la app desde este día
export const WRAPPED_UNTIL = '2027-01-21'; // último día para verlo: 20 de enero (incluido)
const SEEN_KEY = `mg_wrapped_${WRAPPED_YEAR}_seen`;

export const isPreview = () => new URLSearchParams(window.location.search).get('preview') === 'wrapped';
export const wrappedAvailable = today => isPreview() || (today >= WRAPPED_FROM && today < WRAPPED_UNTIL);
export const shouldAutoOpen = today => isPreview() || (wrappedAvailable(today) && !localStorage.getItem(SEEN_KEY));
export const markSeen = () => { if (!isPreview()) localStorage.setItem(SEEN_KEY, new Date().toISOString()); };
