export const MOBILE_QUERY = "(max-width: 959px)";

export function isMobileLayout(): boolean {
  return window.matchMedia(MOBILE_QUERY).matches;
}
