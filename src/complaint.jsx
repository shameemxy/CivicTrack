import { Pin } from './icons';
import { Link } from 'react-router-dom';
import { ago, dateTime, daysBetween, firstSentence, reasonText, restOf, span } from './lib/format';
import { Bars, Photo, Priority, Status } from './ui';

export const Place = ({ children, className = '' }) => (
  <span className={`flex items-start gap-1.5 text-[14px] text-ash ${className}`}><Pin size={17} className="mt-0.5 shrink-0 text-flame" />{children}</span>
);

export function ComplaintCard({ complaint, to, wide = false }) {
  return (
    <article className="press relative flex flex-col overflow-hidden rounded-md border border-rule bg-white hover:shadow-card">
      <Photo complaint={complaint} className={`w-full ${wide ? 'aspect-[16/10]' : 'aspect-[4/3]'}`} />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><Priority level={complaint.UrgencyLevel} /><Status value={complaint.Status} /></div>
        <h3 className="mt-3 text-[16px] font-semibold leading-snug"><Link to={to} className="after:absolute after:inset-0 hover:text-flame">{firstSentence(complaint.Description)}</Link></h3>
        <Place className="mt-2">{complaint.IncidentLocation}</Place>
        <p className="mt-auto pt-3 text-[13px] text-ash">{complaint.Status === 'Resolved' ? `Fixed ${ago(complaint.UpdatedAt)}` : `Filed ${ago(complaint.SubmissionDate)}`}</p>
      </div>
    </article>
  );
}

const STEPS = [
  ['Submitted', 'Submitted'],
  ['Assigned', 'Assigned to a crew'],
  ['In Progress', 'In progress'],
  ['Resolved', 'Resolved'],
];

/** The steps so far. Only the filing time and the latest change are recorded, so only those carry a date. */
export function Timeline({ complaint }) {
  const { Status: status, SubmissionDate: filed, UpdatedAt: updated } = complaint;
  const steps = status === 'Rejected' ? [STEPS[0], ['Rejected', 'Closed without work']] : STEPS;
  const current = steps.findIndex(([key]) => key === status);
  const took = span(daysBetween(filed, updated));
  return (
    <ol className="relative">
      {steps.map(([key, name], index) => {
        const done = index <= current;
        const last = index === current;
        const when = index === 0 ? dateTime(filed) : last ? dateTime(updated) : done ? 'Done' : key === 'Resolved' ? 'Still to come' : 'Next';
        return (
          <li key={key} className="relative flex gap-4 pb-7 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden="true" className={`absolute left-[13px] top-7 bottom-0 w-[3px] ${index < current ? 'bg-leaf' : 'bg-hair'}`} />}
            <svg width="29" height="29" viewBox="0 0 29 29" className="relative shrink-0" aria-hidden="true">
              <circle cx="14.5" cy="14.5" r="13" fill={done ? (last && status !== 'Resolved' ? '#fff' : '#0b6b4b') : '#fff'} stroke={done ? (last && status !== 'Resolved' ? '#c2410c' : '#0b6b4b') : '#a9a9a9'} strokeWidth="2.5" />
              {done && !(last && status !== 'Resolved') && <path className={last ? 'draw' : ''} d="M8.5 15 13 19.2 20.8 10.8" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />}
              {last && status !== 'Resolved' && <circle cx="14.5" cy="14.5" r="6" fill="#c2410c" />}
            </svg>
            <div>
              <p className={`text-[16px] ${done ? 'font-bold' : 'font-medium text-ash'}`}>{name}</p>
              <p className="text-[14px] text-ash">{when}{last && status === 'Resolved' && `, ${took} after it was filed`}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const PRIORITY_NOTE = {
  Critical: 'Someone could be hurt now. This goes to the top of the queue.',
  High: 'Likely to get worse quickly, so it goes ahead of routine work.',
  Medium: 'Needs fixing, but no rule for immediate danger matched.',
  Low: 'Upkeep that can wait for the next planned round.',
};

export function PriorityCard({ level, reason, children }) {
  return (
    <section aria-label="Priority" className="rounded-[10px] border border-saffron bg-white p-6 shadow-card">
      <h2 className="text-[17px] font-bold text-flame">Why this is {level.toLowerCase()} priority</h2>
      <div className="mt-4 flex items-center gap-4">
        <span className={level === 'Critical' ? 'text-[#b3200f]' : 'text-flame'}><Bars level={level} size={48} /></span>
        <p className="text-[15px] leading-relaxed">{PRIORITY_NOTE[level]}</p>
      </div>
      <p className="mt-5 text-[14px] font-semibold">Rules this report matched</p>
      <ul className="mt-2 space-y-1.5 border-l-[3px] border-saffron pl-4 text-[15px]">
        {reasonText(reason).split(/, (?!elderly|fallen or)/).map((rule) => <li key={rule} className="first-letter:uppercase">{rule}</li>)}
      </ul>
      {children}
    </section>
  );
}

/** One complaint in full: photo, words, reason for its priority and its progress. */
export function ComplaintView({ complaint, actions, person }) {
  const rest = restOf(complaint.Description);
  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[1.35fr_1fr]">
      <div>
        <div className="cut-frame"><Photo complaint={complaint} className="aspect-[16/10] w-full" /></div>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2"><Priority level={complaint.UrgencyLevel} /><Status value={complaint.Status} /><span className="text-[14px] text-ash">{complaint.Departments?.DepartmentName}</span></div>
        <h1 className="mt-3 text-[28px] font-bold leading-tight sm:text-[34px]">{firstSentence(complaint.Description)}</h1>
        {rest && <p className="mt-3 max-w-[62ch] text-[17px] leading-relaxed">{rest}</p>}
        <Place className="mt-4 text-[15px]">{complaint.IncidentLocation}</Place>
        {person}
        {actions}
      </div>
      <div className="space-y-8">
        <PriorityCard level={complaint.UrgencyLevel} reason={complaint.PriorityReason} />
        <section aria-label="Progress">
          <h2 className="mb-5 border-b border-rule pb-2 text-[17px] font-bold">Progress</h2>
          <Timeline complaint={complaint} />
        </section>
      </div>
    </div>
  );
}
