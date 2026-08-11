import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';

export default function AdminLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAdminLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    // HARDCODED MASTER CREDENTIALS FOR PROTOTYPE
    const MASTER_ID = 'ADMIN-001';
    const MASTER_PASS = 'secure123';

    setTimeout(() => {
      if (identifier === MASTER_ID && password === MASTER_PASS) {
        // Set the master session
        localStorage.setItem('civic_session', JSON.stringify({ 
          id: 'admin_master', 
          type: 'admin', 
          name: 'System Administrator' 
        }));
        navigate('/admin/dashboard');
      } else {
        setErrorMsg('ACCESS DENIED: Invalid Master Credentials');
        setLoading(false);
      }
    }, 800); // Slight delay for realistic feel
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Dark mode background effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>
      
      <div className="w-full max-w-md bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-8 relative z-10 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-blue-900/30 rounded-2xl border border-blue-500/30 flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(59,130,246,0.2)]">
            <ShieldAlert className="w-8 h-8 text-blue-500" />
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">System Admin Portal</h1>
          <p className="text-slate-400 text-sm mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Restricted Access Only
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-3 bg-red-950/50 border border-red-900 text-red-400 text-sm font-medium rounded-lg text-center animate-pulse">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleAdminLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1.5">Master ID</label>
            <input 
              required 
              type="text" 
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-100 placeholder-slate-700" 
              value={identifier} 
              onChange={e => setIdentifier(e.target.value)} 
              placeholder="Enter Master ID" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1.5">Passkey</label>
            <input 
              required 
              type="password" 
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-100 placeholder-slate-700" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              placeholder="••••••••"
            />
          </div>
          
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3.5 rounded-xl mt-4 transition-all shadow-[0_0_20px_rgba(59,130,246,0.3)] disabled:opacity-50 tracking-wide uppercase text-sm"
          >
            {loading ? 'Verifying...' : 'Initialize Override'}
          </button>
        </form>
      </div>
    </div>
  );
}