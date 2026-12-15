const PATHS = {
  dark_mode: 'M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z',
  light_mode:
    'M12 3v2m0 14v2m9-9h-2M5 12H3m15.36 6.36-1.42-1.42M7.05 7.05 5.64 5.64m12.72 0-1.41 1.41M7.05 16.95l-1.41 1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  share: 'M18 8a3 3 0 1 0-2.83-4H15a3 3 0 0 0 .17 1L8.91 8.7a3 3 0 0 0-3.82 0A3 3 0 1 0 8.9 15.3l6.26 3.7a3 3 0 1 0 .84-1.7l-6.27-3.7a3 3 0 0 0 0-3.2L16 6.7A3 3 0 0 0 18 8z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M6 18L18 6',
  arrow_drop_down: 'M7 10l5 5 5-5H7z',
  arrow_forward: 'M5 12h14m-6-6 6 6-6 6',
  arrow_back: 'M19 12H5m6 6-6-6 6-6',
  arrow_downward: 'M12 5v14m-6-6 6 6 6-6',
  chevron_left: 'M15 18l-6-6 6-6',
  chevron_right: 'M9 18l6-6-6-6',
  expand_more: 'M6 9l6 6 6-6',
  expand_less: 'M18 15l-6-6-6 6',
  search: 'M21 21l-4.35-4.35M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
  tune: 'M4 6h8m4 0h4M4 12h4m4 0h8M4 18h10m4 0h2M14 4v4M10 10v4M16 16v4',
  add: 'M12 5v14M5 12h14',
  remove: 'M5 12h14',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  military_tech: 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-3 1l-2 7 5-3 5 3-2-7',
  public: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 0c2.7 2.8 4 6.1 4 10s-1.3 7.2-4 10m0-20C9.3 4.8 8 8.1 8 12s1.3 7.2 4 10m-9.5-10h19',
  flag: 'M5 21V4h10l1 2h4v10h-6l-1-2H5',
  emoji_events: 'M8 21h8m-4-4v4m-5-9a5 5 0 0 0 10 0V4H7v8zm10-6h3v3a3 3 0 0 1-3 3M7 6H4v3a3 3 0 0 0 3 3',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0',
  photo_library: 'M4 6h14v14H4zM8 2h12v12M8 16l3-3 3 3 4-4 2 2',
  photo_camera: 'M4 7h3l2-2h6l2 2h3v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  smart_display: 'M3 6h18v12H3zM10 9l5 3-5 3V9z',
  grid_view: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  schedule: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5v5l4 2',
  play_arrow: 'M8 5v14l11-7z',
  warning: 'M12 3L2 20h20L12 3zm0 7v4m0 3h.01',
  event_note: 'M5 4h14v17H5zM8 2v4m8-4v4M5 9h14M8 13h8m-8 4h5',
  person_check: 'M16 11l2 2 4-4M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0',
  directions_run: 'M13 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-4 17l2-6 3 2v4m-5-11l3-2 3 3 3-1',
  location_on: 'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  mail: 'M4 5h16v14H4zM4 6l8 6 8-6',
  call: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  explore: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.5 6.5l-2 5-5 2 2-5 5-2z',
  shield: 'M12 2l8 4v6c0 5-3.4 9.4-8 10-4.6-.6-8-5-8-10V6l8-4z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.5 7.5 0 0 0-.2-1.7l2-1.5-2-3.4-2.3.9a7.7 7.7 0 0 0-1.5-.9L15 3h-4l-.4 2.4a7.7 7.7 0 0 0-1.5.9l-2.3-.9-2 3.4 2 1.5a7.5 7.5 0 0 0 0 3.4l-2 1.5 2 3.4 2.3-.9c.5.4 1 .7 1.5.9L11 21h4l.4-2.4c.5-.2 1-.5 1.5-.9l2.3.9 2-3.4-2-1.5c.1-.5.2-1.1.2-1.7z',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14l5-5-5-5m5 5H9',
  edit: 'M11 4H4v16h16v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z',
  delete: 'M3 6h18M8 6V4h8v2m-1 0v14H9V6',
  visibility: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  visibility_off: 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.6 6.6C4.2 8.2 2 12 2 12s4 7 10 7c2 0 3.8-.6 5.4-1.5M9.9 5.2A9.8 9.8 0 0 1 12 5c6 0 10 7 10 7a16.8 16.8 0 0 1-2.6 3.6',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m14-7-5-5-5 5m5-5v12',
  check: 'M5 13l4 4L19 7',
  dashboard: 'M3 3h8v9H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 14h8v7H3z',
  inbox: 'M4 4h16v12H4zM4 16h4l2 3h4l2-3h4',
  people: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75',
  key: 'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
};

const FILLED_NAMES = new Set(['star', 'military_tech', 'play_arrow', 'arrow_drop_down']);

function Icon({ name, size = 20, className = '' }) {
  const d = PATHS[name] || PATHS.check;
  const filled = FILLED_NAMES.has(name);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={filled ? 0 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0 }}
    >
      <path d={d} />
    </svg>
  );
}

export default Icon;
