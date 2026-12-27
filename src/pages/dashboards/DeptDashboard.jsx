import React, { useState } from 'react';
import { LogOut, MapPin, User, CheckCircle2, Clock, XCircle, Trash2, Filter } from 'lucide-react';
import { api, apiBlob } from '../../lib/api';
import { useComplaints, useProfile } from '../../lib/hooks';
import PriorityBadge from '../../lib/PriorityBadge';

export default function DeptDashboard() {
  const [activeFilter, setActiveFilter] = useState('All'); 
  const { profile: officer, logout: handleLogout } = useProfile('officer');
  const { complaints, refresh } = useComplaints(Boolean(officer));

  const updateStatus = async (complaintId, newStatus) => {
    try {
      await api(`/api/complaints/${complaintId}`, { method: 'PATCH', body: { status: newStatus } });
      refresh();
    } catch (error) { alert("Update Error: " + error.message); }
  };

  const deleteComplaint = async (complaintId) => {
    if(!window.confirm("Are you sure you want to permanently delete this false complaint? This action cannot be undone.")) return;
    try {
      await api(`/api/complaints/${complaintId}`, { method: 'DELETE' });
      refresh();
    } catch (error) { alert("Delete Error: " + error.message); }
  };

  const viewEvidence = async (complaintId) => {
    // The photo needs the access token, so fetch it first and show it from memory.
    const tab = window.open('', '_blank');
    try {
      const url = URL.createObjectURL(await apiBlob(`/api/complaints/${complaintId}/photo`));
      if (tab) tab.location = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      tab?.close();
      alert("Could not open the photo: " + error.message);
    }
  };

  const displayedComplaints = activeFilter === 'All' ? complaints : complaints.filter(c => c.Status === activeFilter);

  if (!officer) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-800">Officer Portal</h1>
          <div className="flex items-center gap-6">
            <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-md border border-blue-100 text-sm font-bold">{officer.officerCode ? `${officer.name} (${officer.officerCode})` : officer.name}</span>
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
              <div key={complaint.ComplaintID} className={`bg-white p-6 rounded-2xl border ${complaint.UrgencyLevel === 'Critical' ? 'border-red-200 shadow-[0_4px_20px_rgba(239,68,68,0.1)]' : 'border-slate-200 shadow-sm'} flex flex-col lg:flex-row justify-between gap-6`}>
                
                <div className="flex-1">
                  <div className="flex gap-2 mb-2">
                    {/* Status Badge */}
                    <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded text-xs font-bold border border-slate-200">{complaint.Status}</span>
                    
                    <PriorityBadge level={complaint.UrgencyLevel} />
                    
                    {/* Category Badge */}
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-bold uppercase hidden sm:inline-block">{complaint.Category}</span>
                  </div>
                  <p className="text-lg font-medium text-slate-800 mt-2">{complaint.Description}</p>
                  <p className="text-xs text-slate-400 mt-1">{complaint.PriorityReason}</p>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-4">
                    <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {complaint.IncidentLocation}</span>
                    <span className="flex items-center gap-1"><User className="w-4 h-4" /> {complaint.Citizens?.FullName} ({complaint.Citizens?.PhoneNumber})</span>
                  </div>

                  {complaint.HasPhoto && (
                    <div className="mt-4 inline-block">
                       <button type="button" onClick={() => viewEvidence(complaint.ComplaintID)} className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-sm font-medium inline-flex items-center gap-2">📸 View Attached Evidence</button>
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