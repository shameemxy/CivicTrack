import { Camera, Close } from '../../icons';
import { useEffect, useState } from 'react';
import { PriorityCard } from '../../complaint';
import { Portal } from '../../Portal';
import { api, shrinkPhoto } from '../../lib/api';
import { DEPARTMENTS } from '../../lib/format';
import { useProfile } from '../../lib/hooks';
import { Alert, Bars, Button, ButtonLink, Priority } from '../../ui';

const MIN = 15;

export default function CreateComplaint() {
  const [departmentId, setDepartmentId] = useState(5);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  // Preview of the priority the server will assign
  const [assessment, setAssessment] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [filed, setFiled] = useState(null);
  const { profile, logout } = useProfile('citizen');

  const longEnough = description.trim().length >= MIN;
  const shown = longEnough ? assessment : null;

  // Ask for a preview once the user pauses typing.
  useEffect(() => {
    if (description.trim().length < MIN) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setAssessment(await api('/api/priority/preview', {
          method: 'POST',
          body: { description, location },
          signal: controller.signal,
        }));
      } catch (problem) {
        if (problem.name !== 'AbortError') setAssessment(null);
      }
    }, 600);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [description, location]);

  const handlePhotoChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('That photo is larger than 5 MB. Choose a smaller one.'); return; }
    setError('');
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPreview(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!location.trim() || !description.trim()) { setError('Say where it is and what is wrong.'); return; }
    setIsSubmitting(true);
    setError('');
    try {
      // The server computes and stores the priority; none is sent from here.
      const created = await api('/api/complaints', {
        method: 'POST',
        body: { department_id: Number(departmentId), location, description },
      });
      let photoProblem = '';
      if (photo) {
        try {
          await api(`/api/complaints/${created.id}/photo`, { method: 'PUT', raw: await shrinkPhoto(photo) });
        } catch (problem) {
          photoProblem = problem.message;
        }
      }
      setFiled({ ...created, photoProblem });
    } catch (problem) {
      setError(`Your complaint was not filed: ${problem.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (filed) {
    const department = DEPARTMENTS.find(({ id }) => id === departmentId);
    return (
      <Portal profile={profile} logout={logout}>
        <div role="status" className="arrive mx-auto max-w-xl px-5 py-20 text-center">
          <svg width="84" height="84" viewBox="0 0 29 29" className="mx-auto" aria-hidden="true"><circle cx="14.5" cy="14.5" r="14" fill="#0b6b4b" /><path className="draw" d="M8.5 15 13 19.2 20.8 10.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <h1 className="mt-6 text-[32px] font-bold leading-tight">Complaint {filed.id} is filed</h1>
          <p className="mt-3 text-[17px] leading-relaxed">{department.name} has it now. The rules gave it this priority.</p>
          <div className="mt-4 flex justify-center"><Priority level={filed.priority} /></div>
          {filed.photoProblem && <Alert className="mt-6 text-left">The photo was not attached: {filed.photoProblem}</Alert>}
          <div className="mt-8 flex flex-wrap justify-center gap-3"><ButtonLink to={`/complaints/${filed.id}`}>Follow this complaint</ButtonLink><ButtonLink tone="line" to="/citizen">All your complaints</ButtonLink></div>
        </div>
      </Portal>
    );
  }

  return (
    <Portal profile={profile} logout={logout}>
      <div className="bg-peach px-5 py-9 sm:px-10">
        <h1 className="text-[32px] font-bold leading-tight sm:text-[38px]">File a complaint</h1>
        <p className="mt-1 text-[17px]">It takes about a minute. The clearer the place, the faster a crew finds it.</p>
      </div>
      <form onSubmit={handleSubmit} className="grid gap-x-12 gap-y-9 px-5 py-9 sm:px-10 lg:grid-cols-[1.45fr_1fr]">
        <div className="space-y-8">
          <fieldset>
            <legend className="mb-3 text-[17px] font-bold">Who should fix it?</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {DEPARTMENTS.map(({ id, name, handles }) => (
                <label key={id} className={`press flex cursor-pointer gap-3 rounded-md border p-3.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link ${departmentId === id ? 'border-flame bg-peach-soft shadow-[inset_0_0_0_1px_var(--color-flame)]' : 'border-rule hover:border-ink'}`}>
                  <input type="radio" name="department" value={id} checked={departmentId === id} onChange={() => setDepartmentId(id)} className="mt-1 size-4 shrink-0 accent-flame focus-visible:outline-none" />
                  <span><span className="block text-[15px] font-semibold">{name}</span><span className="text-[13px] text-ash">{handles}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-2 block text-[17px] font-bold">Where is it?</span>
            <input required type="text" maxLength={300} value={location} onChange={(event) => setLocation(event.target.value)} className="field" placeholder="Street and the nearest landmark" />
          </label>
          <label className="block">
            <span className="mb-2 block text-[17px] font-bold">What is wrong?</span>
            <textarea required minLength={MIN} maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} className="field h-36 resize-y leading-relaxed" placeholder="Say what you see, how long it has been there and if anyone is in danger" />
          </label>
        </div>

        <div className="space-y-8">
          <div>
            <p className="mb-3 text-[17px] font-bold">Add a photo <span className="font-medium text-ash">(optional)</span></p>
            {preview ? (
              <div className="cut-frame arrive relative">
                <img src={preview} alt="Your photo of the problem" className="aspect-[16/10] w-full object-cover" />
                <button type="button" onClick={clearPhoto} aria-label="Remove the photo" className="press absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white text-ink shadow-card"><Close size={20} weight={2.6} /></button>
              </div>
            ) : (
              <label className="press flex aspect-[16/10] flex-col items-center justify-center rounded-[12px_12px_12px_84px] border-2 border-dashed border-saffron bg-peach-soft px-6 text-center hover:bg-peach has-focus-visible:outline-3 has-focus-visible:outline-link">
                <Camera size={40} className="text-flame" aria-hidden="true" />
                <span className="mt-3 text-[16px] font-semibold">Choose a photo</span>
                <span className="mt-1 text-[14px] text-ash">JPEG, PNG or WebP, up to 5 MB</span>
                <input type="file" accept="image/jpeg, image/png, image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
            )}
          </div>
          <div aria-live="polite">
            {shown
              ? <PriorityCard key={shown.priority} level={shown.priority} reason={shown.reason} />
              : <div className="flex items-center gap-4 rounded-[10px] border border-hair p-5 text-[15px] leading-relaxed text-ash"><span className="text-saffron"><Bars level="Low" size={34} /></span>{longEnough ? 'Reading what you wrote.' : 'The priority appears here once you describe the problem.'}</div>}
          </div>
          <Alert>{error}</Alert>
          <Button type="submit" disabled={isSubmitting || !profile} className="min-h-14 w-full text-[17px]">{isSubmitting ? (photo ? 'Filing it and sending the photo' : 'Filing it') : 'File this complaint'}</Button>
        </div>
      </form>
    </Portal>
  );
}
