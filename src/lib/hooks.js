import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { authClient } from './auth';

/** The signed-in profile for a protected page, or a redirect to its login page. No role means any role. */
export function useProfile(role, loginPath = '/login') {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let active = true;
    api('/api/me')
      .then((me) => {
        if (!active) return;
        if (!role || me.role === role) setProfile(me);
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
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const changes = useRef(0);

  const refresh = useCallback(async () => {
    const before = changes.current;
    try {
      const latest = await api('/api/complaints');
      // A reply that was asked for before the last change would undo it on screen.
      if (before === changes.current) setComplaints(latest);
      setLoaded(true);
      setFailed(false);
    } catch (error) {
      console.warn('Could not refresh complaints:', error.message);
      setFailed(true);
    }
  }, []);

  /** Show a saved change at once, then fetch the server's copy. */
  const update = useCallback((id, status) => {
    changes.current += 1;
    setComplaints((list) => list.map((c) => (c.ComplaintID === id ? { ...c, Status: status, UpdatedAt: new Date().toISOString() } : c)));
    refresh();
  }, [refresh]);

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

  return { complaints, refresh, update, loaded, failed };
}
