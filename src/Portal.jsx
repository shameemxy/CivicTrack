import { HOME } from './lib/format';
import { Button, Page } from './ui';

const LINKS = {
  citizen: [{ to: '/citizen', name: 'Your complaints' }, { to: '/complaints/new', name: 'File a complaint' }],
  officer: [{ to: '/dept', name: 'Dispatch board' }],
  admin: [{ to: '/admin/dashboard', name: 'City overview' }],
};

/** The page frame for someone who is signed in, or a quiet placeholder while that is checked. */
export function Portal({ profile, logout, children }) {
  if (!profile) {
    return <Page><div role="status" aria-label="Checking your sign-in" className="space-y-5 px-5 py-10 sm:px-10"><div className="waiting h-36 rounded-xl" /><div className="grid gap-5 sm:grid-cols-3"><div className="waiting h-56 rounded-md" /><div className="waiting h-56 rounded-md" /><div className="waiting h-56 rounded-md" /></div></div></Page>;
  }
  return (
    <Page home={HOME[profile.role]} links={LINKS[profile.role]} right={<><span className="hidden text-[15px] font-semibold sm:inline">{profile.name}</span><Button tone="line" onClick={logout}>Sign out</Button></>}>{children}</Page>
  );
}
