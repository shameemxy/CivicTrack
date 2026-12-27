import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Place } from '../../complaint';
import { Portal } from '../../Portal';
import { StatusActions } from '../../StatusActions';
import { ago, daysBetween, firstSentence, isOpen, reasonText, span, STATUSES, STATUS_NAME } from '../../lib/format';
import { useComplaints, useProfile } from '../../lib/hooks';
import { Alert, Photo, Priority, Status } from '../../ui';

const RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };
const byNeed = (a, b) => RANK[b.UrgencyLevel] - RANK[a.UrgencyLevel] || new Date(a.SubmissionDate) - new Date(b.SubmissionDate);
const EMPTY = { Submitted: 'No new complaints.', Assigned: 'Assign a new complaint and it lands here.', 'In Progress': 'Start work on an assigned one.', Resolved: 'Nothing resolved yet.' };

function BoardCard({ complaint, onDone }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <article className={`overflow-hidden rounded-md border border-rule bg-white ${leaving ? 'leave' : 'arrive'}`}>
      <Link to={`/complaints/${complaint.ComplaintID}`} aria-label={firstSentence(complaint.Description)} className="block"><Photo complaint={complaint} className="aspect-[16/9] w-full" /></Link>
      <div className="p-4">
        <Priority level={complaint.UrgencyLevel} />
        <h3 className="mt-2.5 text-[15px] font-semibold leading-snug"><Link to={`/complaints/${complaint.ComplaintID}`} className="hover:text-flame">{firstSentence(complaint.Description)}</Link></h3>
        <Place className="mt-1.5">{complaint.IncidentLocation}</Place>
        <p className="mb-3 mt-1.5 text-[13px] text-ash">Filed by {complaint.Citizens?.FullName}, {complaint.Status === 'Resolved' ? `resolved in ${span(daysBetween(complaint.SubmissionDate, complaint.UpdatedAt))}` : ago(complaint.SubmissionDate)}</p>
        <StatusActions complaint={complaint} onDone={onDone} onLeave={() => setLeaving(true)} full />
      </div>
    </article>
  );
}

export default function DeptDashboard() {
  const { profile: officer, logout } = useProfile('officer');
  const { complaints, update, loaded, failed } = useComplaints(Boolean(officer));
  const [column, setColumn] = useState('Submitted');
  const [showRejected, setShowRejected] = useState(false);
  const open = complaints.filter((c) => isOpen(c.Status)).sort(byNeed);
  const rejected = complaints.filter((c) => c.Status === 'Rejected');
  const [next] = open;
  const department = complaints[0]?.Departments?.DepartmentName;
  const oldest = open.length ? Math.max(...open.map((c) => daysBetween(c.SubmissionDate))) : 0;

  return (
    <Portal profile={officer} logout={logout}>
      <section className="bg-peach px-5 pb-8 pt-7 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-[32px] font-bold leading-tight sm:text-[38px]">{department ?? 'Your department'}</h1>
            <p className="mt-1 text-[16px]">{officer?.name}{officer?.officerCode && `, officer ${officer.officerCode}`}</p>
          </div>
          {loaded && (
            <dl className="flex gap-9">
              {[['open', open.length], ['critical', open.filter((c) => c.UrgencyLevel === 'Critical').length], ['oldest waiting', open.length ? span(oldest) : 'none']].map(([name, value]) => (
                <div key={name} className="flex flex-col-reverse"><dt className="text-[14px]">{name}</dt><dd className="text-[28px] font-extrabold leading-tight tabular-nums">{value}</dd></div>
              ))}
            </dl>
          )}
        </div>

        {next && (
          <div className="mt-6 grid items-center gap-7 rounded-[10px] border border-saffron bg-white p-5 shadow-card md:grid-cols-[1fr_1.9fr]">
            <Link to={`/complaints/${next.ComplaintID}`} aria-label="Open this complaint" className="cut-frame press block"><Photo complaint={next} className="aspect-[16/9] w-full" /></Link>
            <div>
              <h2 className="text-[16px] font-bold text-flame">Go here first</h2>
              <p className="mt-1.5 text-[23px] font-bold leading-tight">{firstSentence(next.Description)}</p>
              <Place className="mt-2.5 text-[15px]">{next.IncidentLocation}</Place>
              <p className="mt-3 text-[15px] leading-relaxed">It is {next.UrgencyLevel.toLowerCase()} because the report mentions {reasonText(next.PriorityReason)}.</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3"><StatusActions key={next.ComplaintID} complaint={next} onDone={update} /><Priority level={next.UrgencyLevel} /><Status value={next.Status} /></div>
            </div>
          </div>
        )}
      </section>

      <section className="px-5 py-10 sm:px-10">
        {failed && <Alert className="mb-6">The board did not refresh. Check your connection. It tries again every few seconds.</Alert>}
        <div role="group" aria-label="Column" className="mb-5 grid grid-cols-4 gap-1 rounded-full bg-peach p-1 lg:hidden">
          {STATUSES.map((status) => <button key={status} type="button" aria-pressed={column === status} onClick={() => setColumn(status)} className={`press min-h-11 rounded-full text-[13px] font-semibold ${column === status ? 'bg-ink text-white' : ''}`}>{STATUS_NAME[status]}</button>)}
        </div>
        <div className="grid gap-5 lg:grid-cols-4">
          {STATUSES.map((status) => {
            const items = complaints.filter((c) => c.Status === status).sort(byNeed);
            return (
              <section key={status} aria-label={STATUS_NAME[status]} className={`${column === status ? '' : 'max-lg:hidden'}`}>
                <h2 className={`mb-4 flex items-baseline justify-between border-b-[3px] pb-2 text-[18px] font-bold ${status === 'Resolved' ? 'border-leaf' : 'border-saffron'}`}>{STATUS_NAME[status]}<span className="text-[15px] font-semibold tabular-nums text-ash">{items.length}</span></h2>
                <div className="space-y-4">
                  {!loaded && !failed && <div role="status" aria-label="Loading" className="waiting h-64 rounded-md" />}
                  {items.map((c) => <BoardCard key={`${c.ComplaintID}-${c.Status}`} complaint={c} onDone={update} />)}
                  {loaded && items.length === 0 && <p className="rounded-md border border-dashed border-rule px-4 py-8 text-center text-[15px] text-ash">{EMPTY[status]}</p>}
                </div>
              </section>
            );
          })}
        </div>
        {rejected.length > 0 && (
          <div className="mt-8 border-t border-hair pt-5">
            <button type="button" aria-expanded={showRejected} onClick={() => setShowRejected((value) => !value)} className="min-h-11 text-[15px] font-bold text-link hover:underline">{showRejected ? 'Hide' : 'Show'} rejected ({rejected.length})</button>
            {showRejected && <ul className="arrive mt-2">{rejected.map((c) => <li key={c.ComplaintID} className="flex flex-wrap items-center gap-4 border-b border-hair py-3"><Status value="Rejected" /><Link to={`/complaints/${c.ComplaintID}`} className="font-semibold hover:text-flame">{firstSentence(c.Description)}</Link><span className="text-[14px] text-ash">{c.IncidentLocation}</span></li>)}</ul>}
          </div>
        )}
      </section>
    </Portal>
  );
}
