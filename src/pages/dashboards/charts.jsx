import { Link } from 'react-router-dom';
import { DEPARTMENTS, PRIORITIES, STATUSES, STATUS_NAME, daysBetween, firstSentence, isOpen, reasonText, span } from '../../lib/format';
import { Bars, Photo } from '../../ui';

const FILED = '#e35f29';
const FIXED = '#0b7a55';

const Tip = ({ children, className = '' }) => (
  <span role="tooltip" className={`pointer-events-none absolute z-20 hidden w-max max-w-56 rounded-md bg-soot px-3 py-2 text-left text-[13px] font-medium leading-snug text-white group-hover:block group-focus-visible:block ${className}`}>{children}</span>
);

export const Panel = ({ title, note, children, className = '' }) => (
  <section className={`rounded-md border border-rule bg-white p-5 sm:p-6 ${className}`}>
    <h2 className="text-[18px] font-bold">{title}</h2>
    {note && <p className="mt-1 text-[14px] text-ash">{note}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

/** Every complaint as one block, by department and stage. */
export function LoadBoard({ complaints }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label="Load by department">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-saffron text-[14px]">
            <th scope="col" className="pb-2 font-semibold">Department</th>
            {STATUSES.map((status) => <th key={status} scope="col" className="pb-2 font-semibold">{STATUS_NAME[status]}</th>)}
            <th scope="col" className="pb-2 text-right font-semibold">Open</th>
          </tr>
        </thead>
        <tbody>
          {DEPARTMENTS.map(({ id, name }) => {
            const rows = complaints.filter((c) => c.DepartmentID === id);
            const open = rows.filter((c) => isOpen(c.Status));
            const critical = open.filter((c) => c.UrgencyLevel === 'Critical').length;
            return (
              <tr key={id} className="border-b border-hair last:border-0">
                <th scope="row" className="w-[25%] py-3 pr-4 align-middle text-[16px] font-semibold">{name}{critical > 0 && <span className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#b3200f]"><Bars level="Critical" size={12} />{critical} critical</span>}</th>
                {STATUSES.map((status) => (
                  <td key={status} className="py-3 pr-3 align-middle">
                    <div className="flex flex-wrap gap-2">
                      {rows.filter((c) => c.Status === status).map((c) => (
                        <Link key={c.ComplaintID} to={`/complaints/${c.ComplaintID}`} aria-label={`${c.UrgencyLevel}: ${firstSentence(c.Description)}`} className="press group relative block">
                          <Photo complaint={c} className="h-14 w-[74px] rounded-md !p-0" />
                          <span className={`absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-md ring-2 ring-white ${c.UrgencyLevel === 'Critical' ? 'bg-[#b3200f] text-white' : 'bg-peach text-[#6f2204]'}`}><Bars level={c.UrgencyLevel} size={13} /></span>
                          <Tip className="bottom-[calc(100%+6px)] left-0">{c.UrgencyLevel}: {firstSentence(c.Description)}</Tip>
                        </Link>
                      ))}
                    </div>
                  </td>
                ))}
                <td className="py-3 text-right text-[24px] font-extrabold tabular-nums">{open.length}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">{PRIORITIES.map((level) => <span key={level} className="flex items-center gap-1.5"><Bars level={level} size={13} />{level}</span>)}</p>
    </div>
  );
}

const weekName = (weeksAgo) => (weeksAgo === 0 ? 'This week' : weeksAgo === 1 ? 'Last week' : `${weeksAgo} weeks ago`);

export function WeeklyChart({ complaints }) {
  const weeks = [3, 2, 1, 0].map((n) => {
    const inWeek = (value) => { const days = daysBetween(value); return days >= n * 7 && days < (n + 1) * 7; };
    return { n, filed: complaints.filter((c) => inWeek(c.SubmissionDate)).length, fixed: complaints.filter((c) => c.Status === 'Resolved' && inWeek(c.UpdatedAt)).length };
  });
  const top = Math.max(1, ...weeks.flatMap(({ filed, fixed }) => [filed, fixed]));
  return (
    <>
      <p className="mb-4 flex gap-5 text-[14px]">{[['Filed', FILED], ['Resolved', FIXED]].map(([name, colour]) => <span key={name} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ background: colour }} />{name}</span>)}</p>
      <div className="grid grid-cols-4 border-b border-rule">
        {weeks.map(({ n, filed, fixed }) => (
          <div key={n} tabIndex={0} aria-label={`${weekName(n)}: ${filed} filed, ${fixed} resolved`} className="group relative flex h-48 items-end justify-center gap-0.5 rounded-t-md hover:bg-peach-soft">
            {[[filed, FILED], [fixed, FIXED]].map(([value, colour]) => (
              <span key={colour} className="flex w-6 flex-col items-center sm:w-7"><span className="mb-1 text-[14px] font-bold tabular-nums">{value}</span><span className="w-full rounded-t-[4px]" style={{ height: `${(value / top) * 150}px`, background: colour }} /></span>
            ))}
            <Tip className="bottom-full left-1/2 -translate-x-1/2">{weekName(n)}: {filed} filed, {fixed} resolved</Tip>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-4 text-center text-[13px] text-ash">{weeks.map(({ n }) => <span key={n}>{weekName(n)}</span>)}</div>
    </>
  );
}

function Rows({ items, colour }) {
  const top = Math.max(...items.map(({ value }) => value), 0.01);
  return (
    <ul className="space-y-3.5">
      {items.map(({ name, value, label }) => (
        <li key={name}>
          <p className="flex justify-between gap-3 text-[14px]"><span className="first-letter:uppercase">{name}</span><strong className="shrink-0 tabular-nums">{label}</strong></p>
          <span className="mt-1.5 block h-2.5 rounded-r-[4px]" style={{ width: `${Math.max(1.5, (value / top) * 100)}%`, background: colour }} />
        </li>
      ))}
    </ul>
  );
}

export function TimeToFix({ complaints }) {
  const items = DEPARTMENTS.map(({ id, short }) => {
    const times = complaints.filter((c) => c.DepartmentID === id && c.Status === 'Resolved').map((c) => daysBetween(c.SubmissionDate, c.UpdatedAt));
    const mean = times.reduce((sum, value) => sum + value, 0) / times.length;
    return { name: short, value: mean, label: times.length ? span(mean) : '' };
  }).filter(({ label }) => label).sort((a, b) => a.value - b.value);
  return items.length ? <Rows items={items} colour={FIXED} /> : <p className="text-[15px] text-ash">Nothing has been resolved yet.</p>;
}

export function CommonRules({ complaints }) {
  const counts = {};
  complaints.forEach((c) => reasonText(c.PriorityReason).split(/, (?!elderly|fallen or)/).forEach((rule) => { counts[rule] = (counts[rule] ?? 0) + 1; }));
  const items = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value, label: value }));
  return <Rows items={items} colour={FILED} />;
}
