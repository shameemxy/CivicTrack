import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, MapPin, User, CheckCircle2, Clock, XCircle, Trash2, Filter } from 'lucide-react';
import { supabase } from '../../supabaseClient';

export default function DeptDashboard() {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [officer, setOfficer] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All'); 

  useEffect(() => {
    const session = JSON.parse(localStorage.getItem('civic_session'));
    if (!session || session.type !== 'officer') return navigate('/login');
    setOfficer(session);
    fetchDeptComplaints(session.deptId);

    const channel = supabase.channel('realtime-dept')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Complaints', filter: `DepartmentID=eq.${session.deptId}` }, 
      () => { fetchDeptComplaints(session.deptId); }).subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [navigate]);

  const fetchDeptComplaints = async (deptId) => {
    const { data, error } = await supabase.from('Complaints')
      .select(`*, Citizens (FullName, PhoneNumber)`)
      .eq('DepartmentID', deptId)
      .order('UrgencyLevel', { ascending: false }) 
      .order('SubmissionDate', { ascending: false });
    if (!error && data) setComplaints(data);
  };

  const updateStatus = async (complaintId, newStatus) => {
    try {
      const { error } = await supabase.from('Complaints').update({ Status: newStatus }).eq('ComplaintID', complaintId);
      if (error) throw error;
      fetchDeptComplaints(officer.deptId);
    } catch (error) { alert("Update Error: " + error.message); }
  };

  const deleteComplaint = async (complaintId) => {
    if(!window.confirm("Are you sure you want to permanently delete this false complaint? This action cannot be undone.")) return;
    try {
      const { error } = await supabase.from('Complaints').delete().eq('ComplaintID', complaintId);
      if (error) throw error;
      fetchDeptComplaints(officer.deptId);
    } catch (error) { alert("Delete Error: " + error.message); }
  };

  const handleLogout = () => {
    localStorage.removeItem('civic_session');
    navigate('/login');
  };

  const displayedComplaints = activeFilter === 'All' ? complaints : complaints.filter(c => c.Status === activeFilter);

  if (!officer) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-800">Officer Portal</h1>
          <div className="flex items-center gap-6">
            <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-md border border-blue-100 text-sm font-bold">{officer.name}</span>
            <button onClick={handleLogout} className="flex items-center gap-2 text-red-600 hover:text-red-700 text-sm font-bold"><LogOut className="w-4 h-4" /> Logout</button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-8">
        <div className="flex justify-between items-end mb-6">
          <h2 className="text-3xl font-bold text-slate-800">Queue Management</h2>
          <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
            <Filter className="w-4 h-4 text-slate-400 ml-2" />
            {['All', 'Submitted', 'In Progress', 'Resolved', 'Rejected'].map(status => (
              <button key={status} onClick={() => setActiveFilter(status)} className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors ${activeFilter === status ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
                {status}
              </button>
            ))}
          </div>
        </div>
        
        <div className="grid gap-4">
          {displayedComplaints.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-slate-500">No grievances match this filter.</div>
          ) : (
            displayedComplaints.map(complaint => (
              <div key={complaint.ComplaintID} className={`bg-white p-6 rounded-2xl border ${complaint.UrgencyLevel === 'Urgent' ? 'border-red-200 shadow-[0_4px_20px_rgba(239,68,68,0.1)]' : 'border-slate-200 shadow-sm'} flex flex-col lg:flex-row justify-between gap-6`}>
                
                <div className="flex-1">
                  <div className="flex gap-2 mb-2">
                    {/* Status Badge */}
                    <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded text-xs font-bold border border-slate-200">{complaint.Status}</span>
                    
                    {/* NEW: Explicit Priority Badges for all levels */}
                    {complaint.UrgencyLevel === 'Urgent' && <span className="bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded text-xs font-bold">URGENT PRIORITY</span>}
                    {complaint.UrgencyLevel === 'High' && <span className="bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-xs font-bold">HIGH PRIORITY</span>}
                    {(complaint.UrgencyLevel === 'Standard' || !complaint.UrgencyLevel) && <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded text-xs font-bold">STANDARD</span>}
                    
                    {/* Category Badge */}
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-bold uppercase hidden sm:inline-block">{complaint.Category}</span>
                  </div>
                  <p className="text-lg font-medium text-slate-800 mt-2">{complaint.Description}</p>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-4">
                    <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {complaint.IncidentLocation}</span>
                    <span className="flex items-center gap-1"><User className="w-4 h-4" /> {complaint.Citizens?.FullName} ({complaint.Citizens?.PhoneNumber})</span>
                  </div>

                  {complaint.ImageURL && (
                    <div className="mt-4 inline-block">
                       <a href={complaint.ImageURL} target="_blank" rel="noopener noreferrer" className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-2">📸 View Attached Evidence</a>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col justify-start gap-2 min-w-[200px] border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Actions</span>
                  
                  {complaint.Status === 'Submitted' && (
                    <>
                      <button onClick={() => updateStatus(complaint.ComplaintID, 'In Progress')} className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-sm font-bold flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Approve (Start Work)
                      </button>
                      <button onClick={() => updateStatus(complaint.ComplaintID, 'Rejected')} className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-sm font-bold flex items-center gap-2">
                        <XCircle className="w-4 h-4" /> Reject 
                      </button>
                    </>
                  )}

                  {complaint.Status === 'In Progress' && (
                    <button onClick={() => updateStatus(complaint.ComplaintID, 'Resolved')} className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                    </button>
                  )}

                  <div className="mt-auto pt-4">
                    <button onClick={() => deleteComplaint(complaint.ComplaintID)} className="px-4 py-2 w-full bg-white hover:bg-red-50 text-red-500 hover:text-red-600 border border-red-100 hover:border-red-200 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" /> Delete False Record
                    </button>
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