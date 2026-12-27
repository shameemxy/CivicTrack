import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { signInAs } from '../../lib/api';
import { Button } from '../../ui';
import AuthFrame, { Field } from './AuthFrame';

export default function Login() {
  const [params, setParams] = useSearchParams();
  const isCitizen = params.get('role') !== 'officer';
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      // The server checks the role; the tab only chooses which portal to open.
      await signInAs(isCitizen ? 'citizen' : 'officer', identifier.trim(), password);
      navigate(isCitizen ? '/citizen' : '/dept');
    } catch (error) {
      setErrorMsg(error.message);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (toCitizen) => {
    setParams(toCitizen ? {} : { role: 'officer' }, { replace: true });
    setIdentifier('');
    setPassword('');
    setErrorMsg('');
  };

  return (
    <AuthFrame
      title={isCitizen ? 'Sign in to your complaints' : 'Sign in to your department'}
      note={isCitizen ? 'File a new one or see how the others are going.' : 'Your queue opens with the most dangerous complaint first.'}
      photo={isCitizen ? 'flooded-street' : 'line-crew'}
      lines={isCitizen ? ['Tell the city what is broken', 'It reaches the right department at once.'] : ['The crew sees what you see', 'Photo, place and priority on one card.']}
      error={errorMsg} onSubmit={handleLogin}
      after={isCitizen && <p>New here? <Link to="/signup" className="inline-flex min-h-8 items-center font-bold text-link hover:underline">Create an account</Link></p>}
    >
      <div role="group" aria-label="Who is signing in" className="grid grid-cols-2 gap-1 rounded-full bg-peach p-1">
        {[['Citizen', true], ['Officer', false]].map(([name, value]) => (
          <button key={name} type="button" aria-pressed={isCitizen === value} onClick={() => switchTab(value)} className={`press min-h-11 rounded-full text-[15px] font-semibold ${isCitizen === value ? 'bg-ink text-white' : 'hover:bg-white/60'}`}>{name}</button>
        ))}
      </div>
      <Field label="Email" type="email" autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} />
      <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button type="submit" disabled={loading} className="w-full">{loading ? 'Signing in' : 'Sign in'}</Button>
    </AuthFrame>
  );
}
