import { Bin } from '../../icons';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Portal } from '../../Portal';
import { api } from '../../lib/api';
import { DEPARTMENTS, PRIORITIES, ago, daysBetween, firstSentence, isOpen, span } from '../../lib/format';
import { useComplaints, useProfile } from '../../lib/hooks';
import { Alert, Ask, Photo, Pills, Priority, Status } from '../../ui';
import { CommonRules, LoadBoard, Panel, TimeToFix, WeeklyChart } from './charts';

export default function AdminDashboard() {
  const { profile: admin, logout } = useProfile('admin', '/admin');
  const { complaints, refresh, loaded, failed } = useComplaints(Boolean(admin));
  const [department, setDepartment] = useState('all');
  const [priority, setPriority] = useState('all');
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = complaints.filter((c) => isOpen(c.Status));
  const fixed = complaints.filter((c) => c.Status === 'Resolved');
  const typical = fixed.map((c) => daysBetween(c.SubmissionDate, c.UpdatedAt)).sort((a, b) => a - b)[Math.floor(fixed.length / 2)];
  const rows = complaints.filter((c) => (department === 'all' || c.DepartmentID === department) && (priority === 'all' || c.UrgencyLevel === priority));

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`/api/complaints/${target.ComplaintID}`, { method: 'DELETE' });
      await refresh();
    } catch (problem) {
      setError(`Complaint ${target.ComplaintID} was not deleted: ${problem.message}`);
    }
    setTarget(null);
    setBusy(false);
  };

  return (
    <Portal profile={admin} logout={logout}>
      <section className="bg-peach px-5 py-9 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <div>
            <h1 className="text-[32px] font-bold leading-tight sm:text-[38px]">City overview</h1>
            <p className="mt-1 max-w-md text-[16px] leading-relaxed">Every complaint in all five departments, updated every ten seconds.</p>
          </div>
          {loaded && (
            <dl className="flex flex-wrap gap-x-10 gap-y-4">
              {[['open', open.length], ['critical and open', open.filter((c) => c.UrgencyLevel === 'Critical').length], ['resolved', fixed.length], ['typical time to resolve', typical === undefined ? 'none yet' : span(typical)]].map(([name, value]) => (
                <div key={name} className="flex flex-col-reverse"><dt className="text-[14px]">{name}</dt><dd className="text-[32px] font-extrabold leading-tight tabular-nums">{value}</dd></div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <div className="space-y-6 px-5 py-9 sm:px-10">
        {failed && <Alert>The overview did not refresh. Check your connection. It tries again every few seconds.</Alert>}
        <Alert>{error}</Alert>
        {!loaded && !failed && <div role="status" aria-label="Loading the overview" className="space-y-6"><div className="waiting h-96 rounded-md" /><div className="waiting h-72 rounded-md" /></div>}
        {loaded && (
          <>
            <Panel title="Load by department" note="One photo is one complaint. Select it to open it."><LoadBoard complaints={complaints} /></Panel>
            <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr_1fr]">
              <Panel title="Filed and resolved each week"><WeeklyChart complaints={complaints} /></Panel>
              <Panel title="Average time to resolve"><TimeToFix complaints={complaints} /></Panel>
              <Panel title="What the rules find most"><CommonRules complaints={complaints} /></Panel>
            </div>

            <section className="pt-6">
              <h2 className="text-[22px] font-bold">All complaints</h2>
              <div className="mb-4 mt-4 flex flex-wrap gap-x-8 gap-y-3">
                <Pills label="Department" value={department} onChange={setDepartment} options={[{ key: 'all', name: 'All departments' }, ...DEPARTMENTS.map(({ id, short }) => ({ key: id, name: short }))]} />
                <Pills label="Priority" value={priority} onChange={setPriority} options={[{ key: 'all', name: 'Any priority' }, ...PRIORITIES.map((name) => ({ key: name, name }))]} />
              </div>
              <div className="relative overflow-x-auto rounded-md border border-rule" tabIndex={0} role="region" aria-label="Complaint list">
                <table className="w-full min-w-[860px] text-left text-[15px]">
                  <thead className="bg-ink text-[14px] text-white"><tr>{['Complaint', 'Department', 'Priority', 'Status', 'Filed', ''].map((name) => <th key={name} scope="col" className="px-4 py-3 font-semibold">{name || <span className="sr-only">Delete</span>}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((c) => (
                      <tr key={c.ComplaintID} className="border-b border-hair last:border-0 hover:bg-peach-soft">
                        <td className="px-4 py-3"><div className="flex items-center gap-4"><Photo complaint={c} className="h-14 w-20 shrink-0 rounded !p-0 text-[11px]" /><div><Link to={`/complaints/${c.ComplaintID}`} className="font-semibold leading-snug hover:text-flame">{firstSentence(c.Description)}</Link><p className="text-[13px] text-ash">{c.IncidentLocation}</p></div></div></td>
                        <td className="px-4 py-3">{c.Departments?.DepartmentName}</td>
                        <td className="px-4 py-3"><Priority level={c.UrgencyLevel} /></td>
                        <td className="whitespace-nowrap px-4 py-3"><Status value={c.Status} /></td>
                        <td className="whitespace-nowrap px-4 py-3">{ago(c.SubmissionDate)}</td>
                        <td className="px-2 py-3"><button type="button" aria-label={`Delete complaint ${c.ComplaintID}`} onClick={() => setTarget(c)} className="press grid size-11 place-items-center rounded-full text-ash hover:bg-[#fdebe7] hover:text-[#a3200f]"><Bin size={20} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length === 0 && <p className="p-8 text-center text-ash">No complaint matches both filters.</p>}
              </div>
            </section>
          </>
        )}
      </div>
      <Ask open={Boolean(target)} title={`Delete complaint ${target?.ComplaintID ?? ''}?`} confirm="Delete it" busy={busy} onConfirm={remove} onClose={() => setTarget(null)}>The complaint and its photo are removed for good, for the citizen and the department too.</Ask>
    </Portal>
  );
}
