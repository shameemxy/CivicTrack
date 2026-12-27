import { Tick } from './icons';
import { useState } from 'react';
import { api } from './lib/api';
import { Alert, Button } from './ui';

const NEXT = {
  Submitted: [['Assigned', 'Assign', 'Assigned', 'flame'], ['Rejected', 'Reject', 'Rejected', 'line']],
  Assigned: [['In Progress', 'Start work', 'In progress', 'flame']],
  'In Progress': [['Resolved', 'Mark resolved', 'Resolved', 'leaf']],
};

/** The next steps for a complaint. The tick shows before the card moves to its new column. */
export function StatusActions({ complaint, onDone, onLeave, full = false }) {
  const [state, setState] = useState({ for: null, phase: 'idle' });
  const [error, setError] = useState('');
  const options = NEXT[complaint.Status];
  if (!options) return null;

  const move = async (status) => {
    setState({ for: status, phase: 'saving' });
    setError('');
    try {
      await api(`/api/complaints/${complaint.ComplaintID}`, { method: 'PATCH', body: { status } });
      setState({ for: status, phase: 'saved' });
      setTimeout(() => onLeave?.(), 450);
      setTimeout(() => { onDone(complaint.ComplaintID, status); setState({ for: null, phase: 'idle' }); }, 700);
    } catch (problem) {
      setError(`Not saved: ${problem.message}`);
      setState({ for: null, phase: 'idle' });
    }
  };

  return (
    <div className={full ? 'w-full' : ''}>
      <Alert className="mb-3">{error}</Alert>
      <div className="flex flex-wrap gap-2" aria-live="polite">
        {options.map(([status, name, done, tone]) => {
          const mine = state.for === status;
          if (state.phase !== 'idle' && !mine) return null;
          const saved = mine && state.phase === 'saved';
          return (
            <Button key={status} tone={saved ? 'leaf' : tone} disabled={state.phase === 'saving'} onClick={() => state.phase === 'idle' && move(status)} className={full ? 'flex-1 px-4' : ''}>
              {saved && <Tick size={18} weight={2.6} className="arrive" aria-hidden="true" />}
              {saved ? done : mine ? 'Saving' : name}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
