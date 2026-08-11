import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

export default function Login() {
  const [isCitizen, setIsCitizen] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(''); // New on-screen error state
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault(); // Strictly prevent page reload
    setLoading(true);
    setErrorMsg('');

    try {
      if (isCitizen) {
        const { data, error } = await supabase
          .from('Citizens')
          .select('*')
          .eq('PhoneNumber', identifier)
          .eq('Password', password)
          .single();
          
        if (error || !data) throw new Error("Invalid citizen phone number or password");
        
        localStorage.setItem('civic_session', JSON.stringify({ 
          id: data.CitizenID, 
          type: 'citizen', 
          name: data.FullName 
        }));
        navigate('/citizen');
        
      } else {
        const { data, error } = await supabase
          .from('Officers')
          .select('*')
          .eq('OfficerCode', identifier)
          .eq('Password', password)
          .single();
          
        if (error || !data) throw new Error("Invalid Officer ID or password");
        
        localStorage.setItem('civic_session', JSON.stringify({ 
          id: data.OfficerID, 
          type: 'officer', 
          name: data.OfficerName, 
          deptId: data.DepartmentID 
        }));
        navigate('/dept');
      }
    } catch (error) {
      console.error("Login Failed:", error.message);
      setErrorMsg(error.message); // Display error on the UI, not in a hidden alert
    } finally {
      setLoading(false);
    }
  };

  // Helper to safely switch tabs and clear inputs/errors
  const switchTab = (toCitizen) => {
    setIsCitizen(toCitizen);
    setIdentifier('');
    setPassword('');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans relative">
      <div className="absolute top-0 left-0 w-full h-96 bg-blue-600/5 rounded-b-[100px] pointer-events-none"></div>
      
      <div className="w-full max-w-md bg-white/80 backdrop-blur-md rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 p-8 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2 tracking-tight">🏛️ CivicTrack</h1>
          <p className="text-slate-500 text-sm">National Grievance Portal</p>
        </div>

        {/* Toggle Switch (Explicitly type="button" to prevent form submits) */}
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          <button 
            type="button" 
            onClick={() => switchTab(true)} 
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${isCitizen ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Citizen
          </button>
          <button 
            type="button" 
            onClick={() => switchTab(false)} 
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${!isCitizen ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Officer
          </button>
        </div>

        {/* Dynamic Error Display */}
        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm font-medium rounded-lg text-center">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {isCitizen ? 'Phone Number' : 'Officer ID'}
            </label>
            <input 
              required 
              type="text" 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800" 
              value={identifier} 
              onChange={e => setIdentifier(e.target.value)} 
              placeholder={isCitizen ? "Enter registered number" : "e.g., MUN-001"} 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
            <input 
              required 
              type="password" 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
            />
          </div>
          
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl mt-4 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {isCitizen && (
          <div className="mt-8 text-center text-sm text-slate-500">
            Don't have an account? <Link to="/signup" className="text-blue-600 font-medium hover:underline">Register here</Link>
          </div>
        )}
      </div>
    </div>
  );
}