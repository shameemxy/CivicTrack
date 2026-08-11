import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Insert the new citizen into the Supabase database
      // The keys MUST match your exact SQL column names (FullName, PhoneNumber, Password)
      const { data, error } = await supabase
        .from('Citizens')
        .insert([
          { 
            FullName: formData.name, 
            PhoneNumber: formData.phone, 
            Password: formData.password 
          }
        ])
        .select()
        .single();

      if (error) {
        // Handle specific database errors (like duplicate phone numbers)
        if (error.code === '23505') {
          throw new Error("This phone number is already registered.");
        }
        throw error;
      }
      
      // Auto-login: Create the active session using the new database ID
      localStorage.setItem('civic_session', JSON.stringify({ 
        id: data.CitizenID, 
        type: 'citizen', 
        name: data.FullName 
      }));
      
      // Route immediately to the Citizen Dashboard
      navigate('/citizen');
      
    } catch (error) {
      alert("Registration Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans relative">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-96 bg-blue-600/5 rounded-b-[100px] pointer-events-none"></div>
      
      <div className="w-full max-w-md bg-white/80 backdrop-blur-md rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 p-8 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Register Citizen</h1>
          <p className="text-slate-500 text-sm mt-1">Join the CivicTrack network</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
            <input 
              required 
              type="text" 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800" 
              placeholder="e.g., Ramesh Kumar"
              onChange={e => setFormData({...formData, name: e.target.value})} 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone Number</label>
            <input 
              required 
              type="tel" 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800" 
              placeholder="10-digit mobile number"
              onChange={e => setFormData({...formData, phone: e.target.value})} 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
            <input 
              required 
              type="password" 
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800" 
              placeholder="Create a secure password"
              onChange={e => setFormData({...formData, password: e.target.value})} 
            />
          </div>
          
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-blue-600/20 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-500">
          Already registered? <Link to="/login" className="text-blue-600 font-medium hover:underline">Login here</Link>
        </div>
      </div>
    </div>
  );
}