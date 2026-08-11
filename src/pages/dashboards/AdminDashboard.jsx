import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, LogOut, Activity, AlertOctagon, CheckCircle, BarChart3, Trash2 } from 'lucide-react';
import { supabase } from '../../supabaseClient';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, urgent: 0, resolved: 0 });
  const [activeView, setActiveView] = useState('global');

  useEffect(() => {
    fetchMasterData();
    const channel = supabase.channel('realtime-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'Complaints' }, () => fetchMasterData()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchMasterData = async () => {
    const { data, error } = await supabase.from('Complaints').select(`*, Departments (DepartmentName), Citizens (FullName, PhoneNumber)`).order('SubmissionDate', { ascending: false });
    if (!error && data) {
      setComplaints(data);
      setStats({ total: data.length, urgent: data.filter(c => c.UrgencyLevel === 'Urgent').length, resolved: data.filter(c => c.Status === 'Resolved').length });
    }
  };

  const masterDelete = async (complaintId) => {
    if(!window.confirm("MASTER OVERRIDE: Permanently delete this record?")) return;
    await supabase.from('Complaints').delete().eq('ComplaintID', complaintId);
    fetchMasterData();
  };

  const handleLogout = () => navigate('/admin');

  const deptMetrics = complaints.reduce((acc, curr) => {
    const dept = curr.Departments?.DepartmentName || 'Unknown';
    if (!acc[dept]) acc[dept] = { total: 0, resolved: 0, urgent: 0 };
    acc[dept].total += 1;
    if (curr.Status === 'Resolved') acc[dept].resolved += 1;
    if (curr.UrgencyLevel === 'Urgent') acc[dept].urgent += 1;
    return acc;
  }, {});

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      
      <div className="w-64 bg-slate-900 text-slate-300 flex flex-col z-20 shadow-2xl shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-slate-950">
          <ShieldAlert className="w-5 h-5 text-blue-500 mr-2" />
          <h1 className="text-lg font-bold text-slate-100 tracking-tight">System Admin</h1>
        </div>
        <nav className="flex-1 py-6 px-4 space-y-2">
          <button onClick={() => setActiveView('global')} className={`flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium transition-colors ${activeView === 'global' ? 'bg-blue-600/10 text-blue-400' : 'hover:bg-slate-800'}`}>
            <Activity className="w-4 h-4" /> Global Overview
          </button>
          <button onClick={() => setActiveView('metrics')} className={`flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium transition-colors ${activeView === 'metrics' ? 'bg-blue-600/10 text-blue-400' : 'hover:bg-slate-800'}`}>
            <BarChart3 className="w-4 h-4" /> Department Metrics
          </button>
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2.5 w-full hover:bg-red-900/20 text-red-400 rounded-lg text-sm font-medium transition-colors"><LogOut className="w-4 h-4" /> End Session</button>
        </div>
      </div>

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-8 max-w-7xl mx-auto">
          
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-800">{activeView === 'global' ? 'Master Control' : 'Performance Metrics'}</h2>
            <p className="text-slate-500 mt-1">Real-time oversight of all civic operations.</p>
          </div>

          {activeView === 'global' ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100"><Activity className="w-6 h-6" /></div>
                  <div><p className="text-sm font-medium text-slate-500">Total Grievances</p><p className="text-2xl font-bold text-slate-800">{stats.total}</p></div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100"><AlertOctagon className="w-6 h-6" /></div>
                  <div><p className="text-sm font-medium text-slate-500">Urgent SLA Breaches</p><p className="text-2xl font-bold text-slate-800">{stats.urgent}</p></div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-100 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100"><CheckCircle className="w-6 h-6" /></div>
                  <div><p className="text-sm font-medium text-slate-500">Total Resolved</p><p className="text-2xl font-bold text-slate-800">{stats.resolved}</p></div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-slate-50/50"><h3 className="text-lg font-bold text-slate-800">Global Registry</h3></div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4">ID</th>
                        <th className="px-6 py-4">Department</th>
                        <th className="px-6 py-4">Issue</th>
                        <th className="px-6 py-4">Priority</th> {/* NEW COLUMN */}
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Admin Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {complaints.map((c) => (
                        <tr key={c.ComplaintID} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-slate-800">#CT-{c.ComplaintID}</td>
                          <td className="px-6 py-4">{c.Departments?.DepartmentName.split('(')[0]}</td>
                          <td className="px-6 py-4 max-w-xs truncate" title={c.Description}>{c.Description}</td>
                          <td className="px-6 py-4">
                            {/* EXPLICIT PRIORITY BADGES */}
                            {c.UrgencyLevel === 'Urgent' && <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-md text-xs font-bold border border-red-200">URGENT</span>}
                            {c.UrgencyLevel === 'High' && <span className="bg-amber-100 text-amber-700 px-2.5 py-1 rounded-md text-xs font-bold border border-amber-200">HIGH</span>}
                            {(c.UrgencyLevel === 'Standard' || !c.UrgencyLevel) && <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold border border-blue-200">STANDARD</span>}
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-slate-100 px-2.5 py-1 rounded-md text-xs font-bold">{c.Status}</span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => masterDelete(c.ComplaintID)} className="text-slate-400 hover:text-red-600 transition-colors p-1"><Trash2 className="w-4 h-4 inline" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(deptMetrics).map(([deptName, data]) => (
                <div key={deptName} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <h3 className="font-bold text-slate-800 mb-4 truncate" title={deptName}>{deptName}</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1"><span className="text-slate-500">Resolution Rate</span><span className="font-bold text-emerald-600">{Math.round((data.resolved / data.total) * 100) || 0}%</span></div>
                      <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${(data.resolved / data.total) * 100}%` }}></div></div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100">
                      <div className="text-center"><p className="text-xs text-slate-400 uppercase font-bold">Total</p><p className="text-lg font-bold text-slate-700">{data.total}</p></div>
                      <div className="text-center"><p className="text-xs text-emerald-500 uppercase font-bold">Resolved</p><p className="text-lg font-bold text-slate-700">{data.resolved}</p></div>
                      <div className="text-center"><p className="text-xs text-red-400 uppercase font-bold">Urgent</p><p className="text-lg font-bold text-slate-700">{data.urgent}</p></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}