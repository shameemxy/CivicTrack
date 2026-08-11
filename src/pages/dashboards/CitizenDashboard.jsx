import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, LogOut, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../supabaseClient';

export default function CitizenDashboard() {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // 1. Grab the active session from when you logged in
    const session = JSON.parse(localStorage.getItem('civic_session'));
    if (!session || session.type !== 'citizen') {
      navigate('/login');
      return;
    }
    setUser(session);
    fetchComplaints(session.id);

    // 2. REAL-TIME SUBSCRIPTION (Listens for updates from the Officer Dashboard)
    const channel = supabase.channel('realtime-citizen')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Complaints', filter: `CitizenID=eq.${session.id}` }, 
      (payload) => {
        fetchComplaints(session.id); // Refresh data instantly on any change
      }).subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [navigate]);

  const fetchComplaints = async (citizenId) => {
    const { data, error } = await supabase
      .from('Complaints')
      .select(`*, Departments (DepartmentName)`)
      .eq('CitizenID', citizenId)
      .order('SubmissionDate', { ascending: false });
    
    if (!error && data) setComplaints(data);
  };

  const handleLogout = () => {
    localStorage.removeItem('civic_session');
    navigate('/login');
  };

  if (!user) return null; // Don't render until session is verified

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      {/* Header with Dynamic Name and Logout */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">🏛️ CivicTrack</h1>
          <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
            <span>Welcome, <strong>{user.name.split(' ')[0]}</strong></span>
            <button 
              onClick={handleLogout} 
              className="flex items-center gap-2 text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors border border-transparent hover:border-red-100"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 mt-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-800">My Grievances</h2>
            <p className="text-slate-500 mt-1">Track your live submissions here.</p>
          </div>
          <Link to="/complaints/new" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-md shadow-blue-600/20 flex items-center gap-2">
            <span>+</span> File New
          </Link>
        </div>

        {/* Dynamic Complaints List */}
        <div className="space-y-4">
          {complaints.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500 shadow-sm">
              <p className="font-medium text-lg text-slate-700">No grievances filed yet.</p>
              <p className="text-sm mt-1">Click "File New" to submit your first report.</p>
            </div>
          ) : (
            complaints.map(complaint => (
              <div key={complaint.ComplaintID} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] transition-shadow hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold flex items-center gap-1 ${
                      complaint.Status === 'Resolved' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 
                      complaint.Status === 'In Progress' ? 'bg-amber-50 text-amber-600 border border-amber-200' :
                      'bg-blue-50 text-blue-600 border border-blue-200'
                    }`}>
                      {complaint.Status === 'Resolved' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                      {complaint.Status}
                    </span>
                    {complaint.UrgencyLevel === 'Urgent' && (
                       <span className="bg-red-100 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-md text-xs font-semibold">Urgent</span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">{complaint.Description}</h3>
                  <div className="flex items-center gap-4 text-sm text-slate-500 mt-2 font-medium">
                    <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {complaint.IncidentLocation}</span>
                    <span>ID: #CT-{complaint.ComplaintID}</span>
                    <span>{complaint.Departments?.DepartmentName}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}