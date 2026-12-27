// The nine icons the app uses, drawn on a 24 grid.
const icon = (paths, solid = false) => function Icon({ size = 20, weight = 2, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}
      {...(solid ? { fill: 'currentColor' } : { fill: 'none', stroke: 'currentColor', strokeWidth: weight, strokeLinecap: 'round', strokeLinejoin: 'round' })}>
      {paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
};

export const Left = icon(['M16 5v14l-9-7Z'], true);
export const Right = icon(['M8 5v14l9-7Z'], true);
export const Chevron = icon(['m9 5 7 7-7 7']);
export const Pin = icon(['M12 1.8a7.7 7.7 0 0 0-7.7 7.7c0 5.7 7.7 12.7 7.7 12.7s7.7-7 7.7-12.7A7.7 7.7 0 0 0 12 1.8Zm0 10.5a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8Z'], true);
export const Phone = icon(['M5.5 3h3l1.6 4.6-2.2 1.7a13 13 0 0 0 6.8 6.8l1.7-2.2L21 15.5v3A2.5 2.5 0 0 1 18.5 21C10 21 3 14 3 5.5A2.5 2.5 0 0 1 5.5 3Z']);
export const Search = icon(['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Z', 'm20 20-4.8-4.8']);
export const Tick = icon(['m4.5 12.5 5 5L19.5 7']);
export const Camera = icon(['M3 8.5A1.5 1.5 0 0 1 4.5 7H8l1.5-2.5h5L16 7h3.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5Z', 'M12 16.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z']);
export const Close = icon(['m6 6 12 12M18 6 6 18']);
export const Bin = icon(['M4 6.5h16M9 6.5V4h6v2.5M6 6.5 7 20h10l1-13.5M10 10.5v6M14 10.5v6']);
