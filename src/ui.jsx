import { Chevron, Left, Phone, Right } from './icons';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { apiBlob } from './lib/api';

export function Logo({ dark = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <path d="M17 1.5C9.3 1.5 3.5 7.2 3.5 14.4 3.5 23.5 17 32.5 17 32.5s13.5-9 13.5-18.1C30.5 7.2 24.7 1.5 17 1.5Z" fill="#fb8c5a" />
        <path d="M10.5 14.8 15.3 19.5 24 10.5" fill="none" stroke={dark ? '#2d2d2d' : '#fff'} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-[21px] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>CivicTrack</span>
    </span>
  );
}

const navItem = ({ isActive }) => `relative flex min-h-11 items-center text-[15px] font-medium after:absolute after:inset-x-0 after:bottom-1 after:h-[3px] after:rounded-full ${isActive ? 'after:bg-saffron' : 'hover:text-flame'}`;

/** The page: a charcoal strip, a white header and a charcoal footer around the content. */
export function Page({ children, links = [], right, home = '/' }) {
  return (
    <div className="mx-auto max-w-[1296px] overflow-hidden bg-white min-[1340px]:my-7 min-[1340px]:rounded-2xl min-[1340px]:shadow-page">
      <div className="on-dark flex min-h-10 items-center justify-between gap-4 bg-ink px-5 text-[12px] text-white sm:px-10 sm:text-[13px]">
        <span>A demo city portal, not a government service</span>
        <a href="tel:112" className="flex min-h-8 shrink-0 items-center gap-1.5 font-semibold"><Phone size={16} className="text-saffron" aria-hidden="true" />Emergency: 112</a>
      </div>
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-hair px-5 py-3.5 sm:px-10">
        <Link to={home} aria-label="CivicTrack home"><Logo /></Link>
        {links.length > 0 && (
          <nav aria-label="Main" className="order-last flex w-full gap-x-7 overflow-x-auto sm:order-none sm:w-auto sm:flex-1 sm:justify-end">
            {links.map(({ to, name, end }) => (to.startsWith('#')
              ? <a key={to} href={to} className="hidden min-h-11 shrink-0 items-center text-[15px] font-medium hover:text-flame md:flex">{name}</a>
              : <NavLink key={to} to={to} end={end} className={navItem}><span className="whitespace-nowrap">{name}</span></NavLink>))}
          </nav>
        )}
        <div className="flex items-center gap-3">{right}</div>
      </header>
      <main>{children}</main>
      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="on-dark bg-ink text-white">
      <div className="grid gap-8 px-5 py-10 text-[15px] sm:grid-cols-[1.4fr_1fr_1fr] sm:px-10">
        <div>
          <Logo dark />
          <p className="mt-4 max-w-sm text-white/85">In danger right now? Call 112 first, then file a complaint here.</p>
        </div>
        <ul className="space-y-1">
          <li><Link className="inline-flex min-h-9 items-center hover:underline" to="/login">Citizen sign in</Link></li>
          <li><Link className="inline-flex min-h-9 items-center hover:underline" to="/login?role=officer">Officer sign in</Link></li>
          <li><Link className="inline-flex min-h-9 items-center hover:underline" to="/admin">Admin sign in</Link></li>
        </ul>
        <ul className="space-y-1">
          <li><Link className="inline-flex min-h-9 items-center hover:underline" to="/signup">Create an account</Link></li>
          <li><Link className="inline-flex min-h-9 items-center hover:underline" to="/photo-credits">Photo credits</Link></li>
        </ul>
      </div>
      <p className="bg-soot px-5 py-4 text-center text-[13px] text-white/85">CivicTrack is a student project. Names, places and complaints are examples.</p>
    </footer>
  );
}

const TONES = {
  flame: 'bg-flame text-white hover:bg-[#a53609]',
  white: 'bg-white text-ink shadow-card hover:bg-peach-soft',
  leaf: 'bg-leaf text-white hover:bg-[#08553b]',
  line: 'border border-rule bg-white text-ink hover:border-ink',
  quiet: 'text-[#a3200f] hover:bg-[#fdebe7]',
};
const buttonClass = (tone, className) => `press inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold disabled:opacity-55 ${TONES[tone]} ${className}`;
export const Button = ({ tone = 'flame', className = '', ...rest }) => <button type="button" {...rest} className={buttonClass(tone, className)} />;
export const ButtonLink = ({ tone = 'flame', className = '', ...rest }) => <Link {...rest} className={buttonClass(tone, className)} />;
export const More = ({ children, ...rest }) => <Link {...rest} className="inline-flex min-h-8 items-center gap-0.5 text-[14px] font-bold text-link hover:underline">{children}<Chevron size={15} weight={2.6} /></Link>;

export const Arrows = ({ onPrevious, onNext, label }) => (
  <div className="flex gap-3">
    {[['Previous', onPrevious, Left], ['Next', onNext, Right]].map(([name, action, Icon]) => (
      <button key={name} type="button" aria-label={`${name} ${label}`} onClick={action} className="press grid size-11 place-items-center rounded-full border-2 border-flame text-flame hover:bg-flame hover:text-white"><Icon size={20} /></button>
    ))}
  </div>
);

const LEVEL = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const LEVEL_TONE = {
  Critical: 'bg-[#b3200f] text-white',
  High: 'bg-[#fbd0b5] text-[#6f2204]',
  Medium: 'bg-[#ffe9b8] text-[#573c00]',
  Low: 'bg-[#e6e6e6] text-[#3d3d3d]',
};

/** Four rising bars, so the level reads without its colour. */
export const Bars = ({ level, size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
    {[1, 2, 3, 4].map((n) => <rect key={n} x={(n - 1) * 4 + 0.5} y={16 - n * 4} width="3" height={n * 4} rx="1" fill="currentColor" opacity={n <= LEVEL[level] ? 1 : 0.28} />)}
  </svg>
);

export const Priority = ({ level, className = '' }) => (
  <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-bold ${LEVEL_TONE[level] ?? LEVEL_TONE.Low} ${className}`}><Bars level={level} />{level}</span>
);

const DONE = { Submitted: 0, Assigned: 0.34, 'In Progress': 0.67, Resolved: 1, Rejected: 0 };

/** A small dial that fills as the complaint moves along. */
export function Status({ value, className = '' }) {
  const share = DONE[value] ?? 0;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[14px] font-semibold ${value === 'Resolved' ? 'text-leaf' : value === 'Rejected' ? 'text-ash' : 'text-ink'} ${className}`}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        {value === 'Resolved'
          ? <><circle cx="8" cy="8" r="8" fill="currentColor" /><path d="M4.5 8.3 7 10.7 11.6 5.7" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></>
          : value === 'Rejected'
            ? <><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M5 11 11 5" stroke="currentColor" strokeWidth="1.6" /></>
            : <><circle cx="8" cy="8" r="7" fill="none" stroke="#c2410c" strokeWidth="1.6" /><circle cx="8" cy="8" r="2.5" fill="none" stroke="#c2410c" strokeWidth="5" strokeDasharray={`${share * 15.7} 15.7`} transform="rotate(-90 8 8)" /></>}
      </svg>
      {value === 'In Progress' ? 'In progress' : value}
    </span>
  );
}

const photos = new Map();
const loadPhoto = (id) => {
  if (!photos.has(id)) {
    photos.set(id, apiBlob(`/api/complaints/${id}/photo`).then((blob) => URL.createObjectURL(blob)).catch((error) => { photos.delete(id); throw error; }));
  }
  return photos.get(id);
};

/** The photo a citizen attached. It needs the access token, so it is fetched, then shown from memory. */
export function Photo({ complaint, className = '' }) {
  const [state, setState] = useState({ id: null, src: null, failed: false });
  const { ComplaintID: id, HasPhoto: has, Description: text, PhotoUrl: open } = complaint;
  useEffect(() => {
    if (!has || open) return undefined;
    let active = true;
    loadPhoto(id).then((src) => active && setState({ id, src, failed: false }), () => active && setState({ id, src: null, failed: true }));
    return () => { active = false; };
  }, [id, has, open]);

  if (open) return <img src={open} alt={text} loading="lazy" className={`object-cover ${className}`} />;
  if (!has || (state.id === id && state.failed)) {
    return <div className={`grid place-items-center bg-peach px-4 text-center text-[14px] text-ash ${className}`}>{has ? 'The photo did not load' : 'No photo attached'}</div>;
  }
  return state.id === id && state.src
    ? <img src={state.src} alt={text} className={`arrive object-cover ${className}`} />
    : <div role="status" aria-label="Loading photo" className={`waiting ${className}`} />;
}

export function Ask({ open, title, children, confirm, busy, onConfirm, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return (
    <dialog ref={ref} className="ask" aria-label={title} onClose={onClose}>
      <h2 className="text-[21px] font-bold">{title}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ash">{children}</p>
      <div className="mt-7 flex justify-end gap-3">
        <Button tone="line" onClick={onClose}>Keep it</Button>
        <Button disabled={busy} onClick={onConfirm}>{busy ? 'Deleting' : confirm}</Button>
      </div>
    </dialog>
  );
}

export const Alert = ({ children, className = '' }) => children
  ? <p role="alert" className={`arrive rounded-md border-l-4 border-[#b3200f] bg-[#fdebe7] px-4 py-3 text-[15px] text-[#7d1509] ${className}`}>{children}</p>
  : null;

export const Pills = ({ options, value, onChange, label, className = '' }) => (
  <div role="group" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
    {options.map(({ key, name, count }) => (
      <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
        className={`press min-h-11 rounded-full border px-4.5 text-[14px] font-semibold ${value === key ? 'border-ink bg-ink text-white' : 'border-rule bg-white hover:border-ink'}`}>
        {name}{count !== undefined && <span className={`ml-2 tabular-nums ${value === key ? 'text-white/85' : 'text-ash'}`}>{count}</span>}
      </button>
    ))}
  </div>
);

// A fixed "random" walk, so the torn edge is the same on every load.
const TEAR = (() => {
  let seed = 7;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let x = 50;
  const points = [];
  for (let y = 0; y <= 100; y += 1.6) {
    x = Math.min(82, Math.max(16, x + (next() - 0.5) * 26 + (50 - x) * 0.06 + Math.sin(y / 9) * 3));
    points.push([x, y]);
  }
  points.push([x, 100]);
  return points.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L');
})();

/** Torn paper between the orange and the peach side. */
export const Tear = ({ className = '' }) => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className} aria-hidden="true">
    <path d={`M0 0L${TEAR}L0 100Z`} fill="var(--color-hero)" />
    <path d={`M${TEAR}`} fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

const TOWERS = [[0, 62, 44], [48, 96, 30], [82, 48, 54], [140, 80, 38], [182, 118, 28], [214, 58, 60], [278, 90, 40], [322, 40, 46], [372, 74, 34], [410, 104, 44], [458, 66, 38]];
/** A line drawing of the city behind the peach band. */
export const Skyline = ({ className = '' }) => (
  <svg viewBox="0 0 500 124" className={className} aria-hidden="true" fill="none" stroke="#f5bd8c" strokeWidth="1.2">
    {TOWERS.map(([x, h, w]) => (
      <g key={x}>
        <rect x={x} y={124 - h} width={w} height={h} fill="#fff8f1" />
        {Array.from({ length: Math.floor(h / 13) }, (_, r) => <path key={r} d={`M${x + 5} ${124 - h + 9 + r * 13}H${x + w - 5}`} strokeDasharray="4 4" strokeWidth="4" />)}
      </g>
    ))}
  </svg>
);

const WARDS = [
  'M38 8 74 2 96 22 84 48 52 52 30 34Z', 'M96 22 134 14 152 44 128 66 84 48Z', 'M30 34 52 52 46 92 14 88 6 56Z',
  'M52 52 84 48 128 66 112 104 74 112 46 92Z', 'M46 92 74 112 66 150 40 142 14 88Z', 'M112 104 128 66 152 44 160 84 138 116Z',
];
/** The city as five wards and a harbour, cut out and lifted off the page. */
export const WardMap = ({ className = '' }) => (
  <svg viewBox="0 0 170 166" className={className} aria-hidden="true">
    <g transform="translate(5 9)" fill="#063e2c">{WARDS.map((d) => <path key={d} d={d} stroke="#063e2c" strokeWidth="2" />)}</g>
    <g fill="#0b7a55" stroke="#5fb795" strokeWidth="1.2" strokeLinejoin="round">{WARDS.map((d) => <path key={d} d={d} />)}</g>
    {[[62, 30], [118, 42], [88, 82], [32, 68], [136, 84], [54, 122]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y})`}><path d="M0 0C-5-6-7-9-7-13a7 7 0 0 1 14 0C7-9 5-6 0 0Z" fill={i % 3 === 0 ? '#fb8c5a' : '#fff'} /><circle cy="-13" r="2.6" fill="#0b7a55" /></g>
    ))}
  </svg>
);
