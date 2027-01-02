import { ICON_PATHS } from './iconPaths.js';

const FILLED_NAMES = new Set(['star', 'military_tech', 'play_arrow', 'arrow_drop_down']);

function Icon({ name, size = 20, className = '' }) {
  const d = ICON_PATHS[name] || ICON_PATHS.check;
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
