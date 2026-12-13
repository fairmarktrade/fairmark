const paths = {
  chart: "M3 19V5m0 14h18M7 14l5-6 4 3 5-7",
  search: "M17 17l4 4M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0Z",
  star: "m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z",
  save: "M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  external: "M6 18 18 6M7 6h11v11",
  refresh: "M3 11a9 9 0 0 1 15-6l3 3m0-5v5h-5m5 5a9 9 0 0 1-15 6l-3-3m0 5v-5h5",
  close: "m6 6 12 12M6 18 18 6",
  info: "M12 8v.3M12 12v4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z",
  copy: "M8 8h12v13H8zM15 5V3H4v13h1",
  right: "m9 6 6 6-6 6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  menu: "M3 5h18M3 12h18M3 19h18",
  shield: "m12 2 8 3v6q0 7-8 11-8-4-8-11V5zM12 8v5m0 3v.1",
  phone: "M6 2h12v20H6zM10 19h4",
  check: "m5 12 4 4L19 6",
  clock: "M12 6v6l4 3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z",
};
export const icon = (name: keyof typeof paths, size = 17) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
export const logo =
  '<svg aria-hidden="true" width="36" height="36" viewBox="0 0 256 256"><path fill="#fff" d="M52 34H204L180 76H98V112H174L152 152H98V222H52V34Z"/><circle cx="178" cy="196" r="26" fill="#D4FF00"/></svg>';
export const solana =
  '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 17"><path fill="#32eab9" d="M3 1h17l-3 3H0Z"/><path fill="#56b5db" d="M0 7h17l3 3H3Z"/><path fill="#a281ff" d="M3 13h17l-3 3H0Z"/></svg>';
