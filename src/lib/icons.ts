/**
 * Conjunto único de ícones de linha do Atlas (traço 1,5, viewBox 24).
 * Compartilhado entre componentes Astro e scripts de página.
 */
export const ICONS = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  stethoscope:
    '<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M6 3H4.5M14 3h1.5"/><path d="M10 13v3a4 4 0 0 0 8 0v-2"/><circle cx="18" cy="11" r="2"/>',
  brain:
    '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V4Z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V4Z"/>',
  heart:
    '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1Z"/>',
  baby:
    '<circle cx="12" cy="9" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/><path d="M10 8h.01M14 8h.01"/>',
  emergency:
    '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  clipboard:
    '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/><path d="M9 11h6M9 15h6"/>',
  clock:
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  inbox:
    '<path d="M4 13h4l2 3h4l2-3h4"/><path d="M5 5h14l1 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Z"/>',
  alert:
    '<path d="M12 3 2.5 20h19Z"/><path d="M12 9v5M12 17h.01"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  question:
    '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  graduation:
    '<path d="m3 9 9-5 9 5-9 5Z"/><path d="M7 12v4c0 1 2 3 5 3s5-2 5-3v-4"/>',
  calendar:
    '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 11h16"/>',
  eye:
    '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  pen:
    '<path d="M4 20h4L20 8a2 2 0 0 0-4-4L4 16Z"/><path d="m14 6 4 4"/>',
  ruler:
    '<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
  thermometer:
    '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 9v6"/>',
  lungs:
    '<path d="M12 4v9"/><path d="M9 9c0 4-1 5-3 5s-3-1-3-4 1-5 3-5 3 2 3 4Z"/><path d="M15 9c0 4 1 5 3 5s3-1 3-4-1-5-3-5-3 2-3 4Z"/>',
  droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
} as const;

export type IconName = keyof typeof ICONS;
