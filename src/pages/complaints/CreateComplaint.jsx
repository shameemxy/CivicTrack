import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UploadCloud, X, ListChecks, ShieldCheck, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { api, shrinkPhoto } from '../../lib/api';
import { useProfile } from '../../lib/hooks';

export default function CreateComplaint() {
  const navigate = useNavigate();
  
  const [departmentId, setDepartmentId] = useState('1');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  
  // Preview of the priority the server will assign
  const [assessment, setAssessment] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { profile } = useProfile('citizen');

  const longEnough = description.trim().length >= 15;
  const urgency = longEnough ? assessment?.priority : undefined;

  // Ask for a preview once the user pauses typing.
  useEffect(() => {
    if (description.trim().length < 15) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setAssessment(await api('/api/priority/preview', {
          method: 'POST',
          body: { description, location },
          signal: controller.signal,
        }));
      } catch (error) {
        if (error.name !== 'AbortError') setAssessment(null);
      }
    }, 600);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [description, location]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) return alert("File is too large. Maximum size is 5MB.");
      setPhoto(file);
      setPreview(URL.createObjectURL(file)); 
    }
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!location.trim() || !description.trim()) {
      return alert("Location and Description are strictly required.");
    }
    setIsSubmitting(true);
    try {
      // The server computes and stores the priority; none is sent from here.
      const created = await api('/api/complaints', {
        method: 'POST',
        body: { department_id: Number(departmentId), location, description },
      });

      if (photo) {
        try {
          await api(`/api/complaints/${created.id}/photo`, { method: 'PUT', raw: await shrinkPhoto(photo) });
        } catch (error) {
          alert(`Grievance filed, but the photo could not be attached: ${error.message}`);
        }
      }

      navigate('/citizen'); 
      
    } catch (error) {
      alert("Failed to submit: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper to render the correct UI for the priority badge
  const renderPriorityBadge = () => {
    switch(urgency) {
      case 'Low':
        return (
          <div className="flex items-center gap-2 bg-slate-50 text-slate-700 px-4 py-3 rounded-xl border border-slate-200 font-bold">
            <Info className="w-5 h-5" />
            <span>Assigned Priority: LOW</span>
          </div>
        );
      case 'Medium':
        return (
          <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-3 rounded-xl border border-blue-200 font-bold">
            <Info className="w-5 h-5" />
            <span>Assigned Priority: MEDIUM</span>
          </div>
        );
      case 'High':
        return (
          <div className="flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-3 rounded-xl border border-amber-200 font-bold">
            <AlertCircle className="w-5 h-5" />
            <span>Assigned Priority: HIGH</span>
          </div>
        );
      case 'Critical':
        return (
          <div className="flex items-center gap-2 bg-red-50 text-red-700 px-4 py-3 rounded-xl border border-red-200 font-bold shadow-[0_0_15px_rgba(239,68,68,0.2)]">
            <AlertTriangle className="w-5 h-5" />
            <span>Assigned Priority: CRITICAL</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2 bg-slate-100 text-slate-500 px-4 py-3 rounded-xl border border-slate-200 font-medium text-sm">
            <ShieldCheck className="w-5 h-5" />
            <span>Priority will be assigned automatically based on description.</span>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans py-12 px-6">
      <div className="max-w-2xl mx-auto">
        <Link to="/citizen" className="text-blue-600 font-medium text-sm mb-6 inline-flex items-center hover:underline">← Back to Dashboard</Link>
        <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 p-8">
          
          <div className="flex justify-between items-start mb-6 border-b border-slate-100 pb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">File a Grievance</h1>
              <p className="text-slate-500 text-sm mt-1">Provide clear details so the right priority is assigned.</p>
            </div>
            <div className="bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-bold border border-purple-100">
              <ListChecks className="w-3.5 h-3.5" /> Automatic Priority Rules
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Related Department <span className="text-red-500">*</span></label>
              <select required value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20">
                <option value="1">Municipal Corporation (Sanitation & Roads)</option>
                <option value="2">Electricity Board (Power & Utilities)</option>
                <option value="3">Water Supply & Sewerage Board</option>
                <option value="4">Traffic Police & Transport</option>
                <option value="5">Public Works Department (PWD)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Exact Location <span className="text-red-500">*</span></label>
              <input 
                required 
                type="text" 
                maxLength={300}
                value={location} 
                onChange={(e) => setLocation(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20" 
                placeholder="e.g., Main Street Junction, Ward 4"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Detailed Description <span className="text-red-500">*</span></label>
              <textarea 
                required 
                minLength={15}
                maxLength={5000}
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 h-32 resize-none" 
                placeholder="Type your issue here. A priority appears once you pause..." 
              />
            </div>

            {/* Dynamic Priority Display */}
            <div className="pt-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">System Assessment</label>
              {renderPriorityBadge()}
              {urgency && <p className="text-xs text-slate-500 mt-2">{assessment.reason}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Evidence Photo (Optional but Recommended)</label>
              {!preview ? (
                <label className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors">
                  <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                  <span className="text-sm font-medium text-slate-600">Click to upload photo evidence</span>
                  <input type="file" accept="image/jpeg, image/png, image/webp" className="hidden" onChange={handlePhotoChange} />
                </label>
              ) : (
                <div className="relative border border-slate-200 rounded-xl p-2 bg-slate-50 flex justify-center">
                  <img src={preview} alt="Preview" className="max-h-48 rounded-lg object-contain" />
                  <button type="button" onClick={clearPhoto} className="absolute top-4 right-4 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 shadow-md transition-colors"><X className="w-4 h-4" /></button>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-slate-100">
              <button 
                type="submit" 
                disabled={isSubmitting || !profile} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3.5 rounded-xl transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
              >
                {isSubmitting ? 'Submitting to Network...' : 'Submit Grievance'}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}