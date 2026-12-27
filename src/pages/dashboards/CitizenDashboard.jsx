import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintCard, Place } from '../../complaint';
import { Portal } from '../../Portal';
import { ago, firstSentence, isOpen, reasonText } from '../../lib/format';
import { useComplaints, useProfile } from '../../lib/hooks';
import { Alert, ButtonLink, More, Photo, Pills, Priority, Skyline, Status } from '../../ui';

const RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };

export default function CitizenDashboard() {
  const { profile: user, logout } = useProfile('citizen');
  const { complaints, loaded, failed } = useComplaints(Boolean(user));
  const [filter, setFilter] = useState('all');
  const open = complaints.filter((c) => isOpen(c.Status));
  const fixed = complaints.filter((c) => c.Status === 'Resolved');
  const [first] = [...open].sort((a, b) => RANK[b.UrgencyLevel] - RANK[a.UrgencyLevel]);
  const shown = filter === 'open' ? open : filter === 'fixed' ? fixed : complaints;

  return (
    <Portal profile={user} logout={logout}>
      <section className="relative overflow-hidden bg-peach px-5 py-10 sm:px-10">
        <Skyline className="absolute bottom-0 right-52 w-[560px] opacity-80 max-lg:hidden" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-[32px] font-bold leading-tight sm:text-[40px]">Hello {user?.name.split(' ')[0]}</h1>
            <p className="mt-2 text-[17px]">{loaded ? open.length ? `${open.length} of your complaints ${open.length === 1 ? 'is' : 'are'} open and ${fixed.length} ${fixed.length === 1 ? 'is' : 'are'} fixed.` : 'Nothing is open right now.' : 'Fetching your complaints.'}</p>
          </div>
          <ButtonLink to="/complaints/new">File a complaint</ButtonLink>
        </div>
      </section>

      <div className="px-5 py-10 sm:px-10">
        {failed && <Alert className="mb-8">Your complaints did not refresh. Check your connection. It tries again every few seconds.</Alert>}
        {!loaded && !failed && <div role="status" aria-label="Loading your complaints" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((n) => <div key={n} className="waiting h-72 rounded-md" />)}</div>}

        {first && (
          <section className="mb-12 grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
            <Link to={`/complaints/${first.ComplaintID}`} className="cut-frame press block"><Photo complaint={first} className="aspect-[16/9] w-full" /></Link>
            <div>
              <div className="flex flex-wrap items-center gap-4"><Priority level={first.UrgencyLevel} /><Status value={first.Status} /></div>
              <h2 className="mt-3 text-[26px] font-bold leading-tight">{firstSentence(first.Description)}</h2>
              <Place className="mt-3 text-[15px]">{first.IncidentLocation}</Place>
              <p className="mt-4 text-[16px] leading-relaxed">{first.Departments?.DepartmentName} last updated this {ago(first.UpdatedAt)}. It is {first.UrgencyLevel.toLowerCase()} because it mentions {reasonText(first.PriorityReason)}.</p>
              <div className="mt-4"><More to={`/complaints/${first.ComplaintID}`}>See its progress</More></div>
            </div>
          </section>
        )}

        {loaded && complaints.length === 0 && (
          <div className="rounded-[10px] border border-saffron p-10 text-center shadow-card">
            <h2 className="text-[22px] font-bold">You have not filed anything yet</h2>
            <p className="mt-2 text-ash">Say what is broken and where. A photo helps the crew find it.</p>
            <ButtonLink to="/complaints/new" className="mt-6">File your first complaint</ButtonLink>
          </div>
        )}

        {complaints.length > 0 && (
          <section>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
              <h2 className="text-[22px] font-bold">Your complaints</h2>
              <Pills label="Show" value={filter} onChange={setFilter} options={[{ key: 'all', name: 'All', count: complaints.length }, { key: 'open', name: 'Open', count: open.length }, { key: 'fixed', name: 'Resolved', count: fixed.length }]} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{shown.map((c) => <ComplaintCard key={c.ComplaintID} complaint={c} to={`/complaints/${c.ComplaintID}`} />)}</div>
          </section>
        )}
      </div>
    </Portal>
  );
}
