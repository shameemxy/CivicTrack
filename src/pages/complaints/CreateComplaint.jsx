import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UploadCloud, X, Sparkles, ShieldCheck, AlertCircle, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { supabase } from '../../supabaseClient';

export default function CreateComplaint() {
  const navigate = useNavigate();
  
  const [departmentId, setDepartmentId] = useState('1');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  
  // Real-time AI States
  const [urgency, setUrgency] = useState('Pending Analysis'); 
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- THE MAGIC DEBOUNCE EFFECT ---
  // This watches the description. If the user stops typing for 1.5s, it triggers the AI.
  useEffect(() => {
    // Reset if they delete the text
    if (description.trim().length < 15) {
      setUrgency('Pending Analysis');
      setIsAnalyzing(false);
      return;
    }

    setIsAnalyzing(true);

    const delayDebounceFn = setTimeout(async () => {
      try {
        const prompt = `You are an automated triage AI for a government grievance portal. Read this citizen complaint and classify its urgency strictly as one of three words: "Standard", "High", or "Urgent". Reply with ONLY that single word. Description: "${description}"`;
        
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });

        if (response.ok) {
          const data = await response.json();
          const aiDecision = data.candidates[0].content.parts[0].text.trim().replace(/[^a-zA-Z]/g, '');
          if (['Standard', 'High', 'Urgent'].includes(aiDecision)) {
            setUrgency(aiDecision);
          } else {
            setUrgency('Standard'); // Fallback if AI gets confused
          }
        }
      } catch (error) {
        console.error("AI Error:", error);
        setUrgency('Standard'); // Fallback on network error
      } finally {
        setIsAnalyzing(false);
      }
    }, 1500); // Waits 1.5 seconds after they stop typing

    return () => clearTimeout(delayDebounceFn);
  }, [description]);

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
    if (urgency === 'Pending Analysis' || isAnalyzing) {
      return alert("Please wait a moment for the AI to finish analyzing your priority level.");
    }

    setIsSubmitting(true);
    let uploadedImageUrl = null;

    try {
      // 1. UPLOAD EVIDENCE PHOTO
      if (photo) {
        const fileExt = photo.name.split('.').pop();
        const filePath = `complaints/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage.from('evidence').upload(filePath, photo, { upsert: true, contentType: photo.type });
        if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

        const { data: { publicUrl } } = supabase.storage.from('evidence').getPublicUrl(filePath);
        uploadedImageUrl = publicUrl;
      }

      // 2. DATABASE INSERTION (Using the visible, pre-calculated urgency)
      const session = JSON.parse(localStorage.getItem('civic_session'));
      const { error: dbError } = await supabase.from('Complaints').insert([{
        CitizenID: session.id, 
        DepartmentID: parseInt(departmentId), 
        Category: 'General Grievance',
        UrgencyLevel: urgency, 
        IncidentLocation: location.trim(), 
        Description: description.trim(),
        ImageURL: uploadedImageUrl, 
        Status: 'Submitted'
      }]);

      if (dbError) throw dbError;
      
      navigate('/citizen'); 
      
    } catch (error) {
      alert("Failed to submit: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper to render the correct UI for the priority badge
  const renderPriorityBadge = () => {
    if (isAnalyzing) {
      return (
        <div className="flex items-center gap-2 bg-purple-50 text-purple-700 px-4 py-3 rounded-xl border border-purple-100 font-medium">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>AI is analyzing severity...</span>
        </div>
      );
    }
    
    switch(urgency) {
      case 'Standard':
        return (
          <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-3 rounded-xl border border-blue-200 font-bold">
            <Info className="w-5 h-5" />
            <span>Assigned Priority: STANDARD</span>
          </div>
        );
      case 'High':
        return (
          <div className="flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-3 rounded-xl border border-amber-200 font-bold">
            <AlertCircle className="w-5 h-5" />
            <span>Assigned Priority: HIGH</span>
          </div>
        );
      case 'Urgent':
        return (
          <div className="flex items-center gap-2 bg-red-50 text-red-700 px-4 py-3 rounded-xl border border-red-200 font-bold shadow-[0_0_15px_rgba(239,68,68,0.2)]">
            <AlertTriangle className="w-5 h-5" />
            <span>Assigned Priority: URGENT</span>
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
              <p className="text-slate-500 text-sm mt-1">Provide clear details for accurate AI assessment.</p>
            </div>
            <div className="bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-bold border border-purple-100">
              <Sparkles className="w-3.5 h-3.5" /> AI Triage Active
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
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500/20 h-32 resize-none" 
                placeholder="Type your issue here. The AI will analyze this text in real-time once you stop typing..." 
              />
            </div>

            {/* Dynamic Priority Display */}
            <div className="pt-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">System Assessment</label>
              {renderPriorityBadge()}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Evidence Photo (Optional but Recommended)</label>
              {!preview ? (
                <label className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors">
                  <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                  <span className="text-sm font-medium text-slate-600">Click to upload photo evidence</span>
                  <input type="file" accept="image/jpeg, image/png" className="hidden" onChange={handlePhotoChange} />
                </label>
              ) : (
                <div className="relative border border-slate-200 rounded-xl p-2 bg-slate-50 flex justify-center">
                  <img src={preview} alt="Preview" className="max-h-48 rounded-lg object-contain" />
                  <button type="button" onClick={clearPhoto} className="absolute top-4 right-4 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 shadow-md transition-colors"><X className="w-4 h-4" /></button>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-slate-100">
              {/* Submit button is disabled until AI finishes thinking */}
              <button 
                type="submit" 
                disabled={isSubmitting || isAnalyzing || urgency === 'Pending Analysis'} 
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