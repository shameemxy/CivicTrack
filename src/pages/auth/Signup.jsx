import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { authClient } from '../../lib/auth';
import { Button } from '../../ui';
import AuthFrame, { Field } from './AuthFrame';

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const set = (key) => (event) => setFormData({ ...formData, [key]: event.target.value });

  const handleSignup = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const { error } = await authClient.signUp.email({
        email: formData.email.trim(),
        password: formData.password,
        name: formData.name.trim(),
      });
      if (error) throw new Error(error.message || 'Could not create the account');

      // New accounts are always citizens; the server assigns the role.
      await api('/api/me', { method: 'PUT', body: { full_name: formData.name, phone: formData.phone } });
      navigate('/citizen');
    } catch (error) {
      setErrorMsg(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame title="Create your account" note="You need one so the department can tell you when it is fixed." photo="broken-road-edge"
      lines={['One account, every complaint', 'Each keeps its photo, priority and dates.']} error={errorMsg} onSubmit={handleSignup}
      after={<p>Already have one? <Link to="/login" className="inline-flex min-h-8 items-center font-bold text-link hover:underline">Sign in</Link></p>}>
      <Field label="Full name" type="text" autoComplete="name" value={formData.name} onChange={set('name')} />
      <Field label="Email" type="email" autoComplete="email" value={formData.email} onChange={set('email')} />
      <Field label="Phone number" type="tel" autoComplete="tel" value={formData.phone} onChange={set('phone')} hint="Only the officer handling your complaint sees it." />
      <Field label="Password" type="password" autoComplete="new-password" minLength={8} value={formData.password} onChange={set('password')} hint="At least 8 characters." />
      <Button type="submit" disabled={loading} className="w-full">{loading ? 'Creating your account' : 'Create account'}</Button>
    </AuthFrame>
  );
}
