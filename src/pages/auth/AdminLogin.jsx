import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInAs } from '../../lib/api';
import { Button } from '../../ui';
import AuthFrame, { Field } from './AuthFrame';

export default function AdminLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAdminLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      await signInAs('admin', identifier.trim(), password);
      navigate('/admin/dashboard');
    } catch {
      setErrorMsg('That email and password do not open the admin area.');
      setLoading(false);
    }
  };

  return (
    <AuthFrame title="Admin sign in" note="For the city office. It shows every department and every complaint." photo="waterlogged-lane"
      lines={['The whole city on one page', 'See which department needs help.']} error={errorMsg} onSubmit={handleAdminLogin}>
      <Field label="Email" type="email" autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} />
      <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button type="submit" disabled={loading} className="w-full">{loading ? 'Signing in' : 'Sign in'}</Button>
    </AuthFrame>
  );
}
