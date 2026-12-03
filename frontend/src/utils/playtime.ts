export function minutesToHoursValue(minutes: number): string {
  if (!minutes || minutes <= 0) {
    return '0';
  }
  return String(Number((minutes / 60).toFixed(1)));
}

export function parseHoursInputToMinutes(rawValue: string): number | null {
  const normalized = rawValue.trim().replace(',', '.');
  if (!normalized) {
    return 0;
  }
  const hours = Number(normalized);
  if (!Number.isFinite(hours) || hours < 0) {
    return null;
  }
  return Math.round(hours * 60);
}

export function formatPlaytime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Number((minutes / 60).toFixed(1));
  return `${hours} h`;
}
