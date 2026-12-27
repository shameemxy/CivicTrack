import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { authClient } from './auth';

/** The signed-in profile for a protected page, or a redirect to its login page. */
export function useProfile(role, loginPath = '/login') {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let active = true;
    api('/api/me')
      .then((me) => {
        if (!active) return;
        if (me.role === role) setProfile(me);
        else navigate(loginPath);
      })
      .catch(() => active && navigate(loginPath));
    return () => { active = false; };
  }, [role, loginPath, navigate]);

  const logout = useCallback(async () => {
    await authClient.signOut();
    navigate(loginPath);
  }, [loginPath, navigate]);

  return { profile, logout };
}

/** The complaints this user may see, polled while the tab is visible. */
export function useComplaints(enabled, intervalMs = 10000) {
  const [complaints, setComplaints] = useState([]);

  const refresh = useCallback(async () => {
    try {
      setComplaints(await api('/api/complaints'));
    } catch (error) {
      console.warn('Could not refresh grievances:', error.message);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const tick = () => { if (!document.hidden) refresh(); };
    tick();
    const timer = setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [enabled, intervalMs, refresh]);

  return { complaints, refresh };
}
