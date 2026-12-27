import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ComplaintView } from '../../complaint';
import { Portal } from '../../Portal';
import { StatusActions } from '../../StatusActions';
import { api } from '../../lib/api';
import { HOME } from '../../lib/format';
import { useComplaints, useProfile } from '../../lib/hooks';
import { Alert, Ask, Button, ButtonLink, More } from '../../ui';

export default function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile, logout } = useProfile();
  const { complaints, update, loaded, failed } = useComplaints(Boolean(profile));
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const complaint = complaints.find(({ ComplaintID: key }) => String(key) === id);
  const staff = profile && profile.role !== 'citizen';
  const back = profile ? HOME[profile.role] : '/';

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/api/complaints/${id}`, { method: 'DELETE' });
      navigate(back);
    } catch (problem) {
      setError(`It could not be deleted: ${problem.message}`);
      setAsking(false);
      setBusy(false);
    }
  };

  let content = <div role="status" aria-label="Loading the complaint" className="grid gap-10 lg:grid-cols-[1.35fr_1fr]"><div className="waiting aspect-[16/10] rounded-xl" /><div className="waiting h-72 rounded-xl" /></div>;
  if (complaint) {
    content = (
      <ComplaintView complaint={complaint}
        person={staff && complaint.Citizens?.FullName && <p className="mt-4 text-[15px]">Filed by <strong>{complaint.Citizens.FullName}</strong>{complaint.Citizens.PhoneNumber && `, ${complaint.Citizens.PhoneNumber}`}</p>}
        actions={staff && (
          <div className="mt-8 border-t border-hair pt-6">
            <Alert className="mb-4">{error}</Alert>
            <div className="flex flex-wrap items-center gap-3">
              {profile.role === 'officer' && <StatusActions complaint={complaint} onDone={update} />}
              <Button tone="quiet" onClick={() => setAsking(true)}>Delete as false</Button>
            </div>
          </div>
        )} />
    );
  } else if (loaded || failed) {
    content = <div className="rounded-md border border-rule p-10 text-center"><p className="text-[18px] font-bold">{failed ? 'The complaint did not load' : 'This complaint is not in your list'}</p><p className="mt-2 text-ash">{failed ? 'Check your connection. It tries again every few seconds.' : 'It may have been deleted, or it belongs to someone else.'}</p><ButtonLink to={back} className="mt-6">Go back</ButtonLink></div>;
  }

  return (
    <Portal profile={profile} logout={logout}>
      <div className="px-5 py-8 sm:px-10">
        <div className="mb-5 flex items-center justify-between gap-4"><More to={back}>{profile?.role === 'citizen' ? 'All your complaints' : 'Back to the board'}</More><span className="text-[14px] font-semibold text-ash">Complaint {id}</span></div>
        {content}
      </div>
      <Ask open={asking} title="Delete this complaint?" confirm="Delete it" busy={busy} onConfirm={remove} onClose={() => setAsking(false)}>Use this only for a false report. The complaint and its photo are removed for good, and the citizen no longer sees it.</Ask>
    </Portal>
  );
}
