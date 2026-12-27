import { Alert, Page, Tear } from '../../ui';

/** The sign-in layout: the form on peach, a photo and a promise on orange. */
export default function AuthFrame({ title, note, photo, lines, error, onSubmit, children, after }) {
  return (
    <Page>
      <div className="grid bg-peach lg:min-h-[640px] lg:grid-cols-[1fr_1.1fr]">
        <div className="on-dark relative isolate hidden bg-hero text-white lg:flex lg:flex-col lg:justify-end lg:p-10 lg:pr-10">
          <img src={`/images/civic/${photo}.jpg`} alt="" className="cut-frame absolute inset-x-10 top-10 h-[330px] w-[calc(100%-5rem)] object-cover" />
          <p className="text-[32px] font-extrabold leading-[1.12]">{lines[0]}</p>
          <p className="mt-2 text-[24px] font-medium leading-snug">{lines[1]}</p>
          <Tear className="absolute inset-y-0 left-full -ml-5 h-full w-36" />
        </div>
        <div className="flex items-center justify-center px-5 py-12 sm:px-10 lg:pl-32">
          <div className="w-full max-w-[420px]">
            <h1 className="text-[32px] font-bold leading-tight">{title}</h1>
            <p className="mt-2 text-[16px] text-[#4a4a4a]">{note}</p>
            <form onSubmit={onSubmit} className="mt-7 space-y-5 rounded-[10px] border border-saffron bg-white p-6 shadow-card">
              <Alert>{error}</Alert>
              {children}
            </form>
            <div className="mt-6 text-[15px]">{after}</div>
          </div>
        </div>
      </div>
    </Page>
  );
}

export const Field = ({ label, hint, ...rest }) => (
  <label className="block">
    <span className="mb-1.5 block text-[15px] font-semibold">{label}</span>
    <input required {...rest} className="field" />
    {hint && <span className="mt-1.5 block text-[13px] text-ash">{hint}</span>}
  </label>
);
