export const prismMark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 39" fill="none" aria-hidden="true"><path fill="#e7e1ff" d="m1.5 6 8.7-5 8.7 5-8.7 5Zm19.6 0 8.7-5 8.7 5-8.7 5ZM11.3 23 20 18l8.7 5-8.7 5Z"/><path fill="#b8aafa" d="m1.5 7.7 8 4.6v9.3l-8-4.6Zm19.6 0 8 4.6v9.3l-8-4.6Zm-9.8 17 8 4.6v9.3l-8-4.6Z"/><path fill="#8970ee" d="m10.9 12.3 8-4.6V17l-8 4.6Zm19.6 0 8-4.6V17l-8 4.6Zm-9.8 17 8-4.6V34l-8 4.6Z"/></svg>';

const paths = {
  previous: '<path d="m14.5 5-7 7 7 7"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.1" ry="9.5"/><path d="M2.5 12h19"/>',
  rotate: '<path d="M4 9a8.5 6 0 1 0 5-3.5M4 4v5h5"/><path d="M12 2v2m0 3v10m0 3v2"/>',
  matrix: '<path d="M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h2v2h-2zm6 0v3m-6 3h3m3 0h.01"/>',
  pause: '<path stroke-width="2.7" d="M8 5v14M16 5v14"/>',
  resume: '<path fill="currentColor" d="M7 4l12 8-12 8z"/>',
  fullscreen: '<path d="M3 9V4h6m6 0h6v5M3 15v5h6m6 0h6v-5"/>',
  exitFullscreen: '<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
  scene: '<path d="M2.5 6.8L12 1.8l9.5 5v10.4l-9.5 5-9.5-5zM3 7l9 5 9-5m-9 5v10"/>',
  closeup: '<path d="M3 6h4l1.7-2.5h6.6L17 6h4a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0121 20H3a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 013 6z"/><circle cx="12" cy="12.5" r="4.5"/>',
  scan: '<path d="M2 8V5q0-3 3-3h3m8 0h3q3 0 3 3v3M2 16v3q0 3 3 3h3m8 0h3q3 0 3-3v-3M1 12h22"/>',
  shield: '<path d="M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8.8 11.5l2.3 2.4 4.6-5"/>',
  url: '<path d="M9 14l6-6M7.5 10l-3 3a4.6 4.6 0 006.5 6.5l3-3m-4-9l3-3a4.6 4.6 0 016.5 6.5l-3 3"/>',
  text: '<path d="M4 7V4h16v3M12 4v16m-4 0h8"/>',
  clear: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path stroke-width="2.8" d="M5 12l4 4 10-10"/>',
  download: '<path stroke-width="2" d="M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 002 2h14a2 2 0 002-2v-4"/>',
  photo: '<rect x="2" y="2" width="20" height="20" rx="3"/><circle cx="15.5" cy="8" r="1.5"/><path d="M2 16l6-6 7 7m-2-2 3-3 6 6"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  reset: '<path d="M3 10A9 9 0 1112 21a9 9 0 01-7-3M3 4v6h6"/>',
};

export function icon(name: keyof typeof paths): string {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}
