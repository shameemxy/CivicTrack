import { Search } from '../../icons';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintCard, Place } from '../../complaint';
import { DEPARTMENTS, PRIORITIES, ago, firstSentence, isOpen, reasonText } from '../../lib/format';
import { SHOWCASE } from '../../lib/showcase';
import { Arrows, Bars, ButtonLink, More, Page, Photo, Pills, Priority, Skyline, Status, Tear, WardMap } from '../../ui';

const LINKS = [{ to: '#how', name: 'How it works' }, { to: '#reports', name: 'Complaints' }, { to: '#fixed', name: 'Resolved' }];
const HERO = [2, 6, 1, 4, 5].map((index) => SHOWCASE[index]);
const FIXED = SHOWCASE.filter(({ Status: status }) => status === 'Resolved');
const OPEN = SHOWCASE.filter(({ Status: status }) => isOpen(status));
const EXAMPLE = SHOWCASE[1];
const link = (complaint) => `/reports/${complaint.ComplaintID}`;

const Title = ({ children, note }) => (
  <div className="mx-auto max-w-2xl text-center">
    <h2 className="text-[26px] font-bold sm:text-[30px]">{children}</h2>
    {note && <p className="mt-3 text-[16px] leading-relaxed text-ash">{note}</p>}
  </div>
);

function Hero() {
  const [slide, setSlide] = useState(0);
  const move = (by) => setSlide((value) => (value + by + HERO.length) % HERO.length);
  const shown = HERO[slide];
  return (
    <section className="relative bg-peach">
      <div className="grid lg:min-h-[480px] lg:grid-cols-[1.08fr_1fr]">
        <div className="on-dark relative isolate bg-hero px-5 py-14 text-white sm:px-10 lg:flex lg:flex-col lg:justify-center lg:py-16 lg:pr-28">
          <div aria-hidden="true" className="absolute inset-0 -right-5 -z-10 bg-[url(/images/civic/road-crew.jpg)] bg-cover bg-center opacity-20 mix-blend-multiply grayscale" />
          <p className="text-[24px] font-medium">Seen a pothole, a leak or a dark street?</p>
          <h1 className="mt-1 text-[38px] font-extrabold leading-[1.08] tracking-tight sm:text-[50px]">Report it once and follow it until it is fixed</h1>
          <p className="mt-3 text-[24px] font-medium leading-snug">Five city departments, one queue.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/signup" tone="white">File a complaint</ButtonLink>
            <a href="#reports" className="inline-flex min-h-11 items-center px-3 text-[16px] font-bold underline underline-offset-4">See complaints</a>
          </div>
          <Tear className="absolute inset-y-0 left-full -ml-5 hidden h-full w-36 lg:block" />
        </div>
        <div className="relative px-5 py-10 sm:px-10 lg:flex lg:flex-col lg:justify-center lg:pl-28">
          <Link to={link(shown)} className="cut-frame press block"><Photo key={shown.ComplaintID} complaint={shown} className="arrive aspect-[16/10] w-full" /></Link>
          <div className="mt-5 flex items-center justify-between gap-5">
            <div aria-live="polite">
              <p className="text-[16px] font-bold leading-snug">{firstSentence(shown.Description)}</p>
              <p className="mt-0.5 text-[14px] text-ash">{shown.IncidentLocation}</p>
            </div>
            <Arrows label="photo" onPrevious={() => move(-1)} onNext={() => move(1)} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Banner() {
  return (
    <section className="relative overflow-hidden px-5 pb-6 pt-16 sm:px-10">
      <Skyline className="absolute -left-24 top-7 w-[620px] max-sm:hidden" />
      <Skyline className="absolute -right-32 top-11 w-[620px] -scale-x-100 max-sm:hidden" />
      <div className="relative mx-auto max-w-[1080px] rounded-xl bg-gradient-to-r from-[#f9dcbd] to-apricot py-7 pl-6 pr-6 sm:pl-[250px] sm:pr-10">
        <WardMap className="mx-auto -mt-14 mb-4 w-40 drop-shadow-[0_12px_14px_rgb(60_20_10/0.35)] sm:absolute sm:-left-3 sm:-top-12 sm:m-0 sm:w-56" />
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-6 sm:border-l-2 lg:flex-nowrap sm:border-[#d58a3f] sm:pl-7">
          <div className="lg:max-w-[23rem]">
            <h2 className="text-[24px] font-bold leading-tight sm:text-[28px]">The most dangerous complaints go first</h2>
            <p className="mt-2 text-[16px] leading-relaxed">Written rules read every complaint and set its priority. You always see which rules matched.</p>
          </div>
          <div className="shrink-0"><h3 className="mb-3 text-[15px] font-semibold">Open complaints by priority</h3>
          <dl className="grid grid-cols-4 gap-5 text-center">
            {PRIORITIES.map((level) => (
              <div key={level} className="flex flex-col items-center">
                <dt className="order-last text-[13px] font-semibold">{level}</dt>
                <dd className="flex flex-col items-center gap-2 text-[26px] font-extrabold tabular-nums"><Bars level={level} size={24} />{OPEN.filter((c) => c.UrgencyLevel === level).length}</dd>
              </div>
            ))}
          </dl></div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="px-5 py-14 sm:px-10">
      <Title note="Write what is wrong and where, add a photo, and it goes straight to the department that can fix it.">How a complaint is handled</Title>
      <div className="mx-auto mt-10 grid max-w-[1080px] gap-10 lg:grid-cols-[0.8fr_1.4fr]">
        <div>
          <h3 className="border-b-2 border-ink pb-2 text-[18px] font-bold">Who gets it</h3>
          <ul>
            {DEPARTMENTS.map(({ name, handles }) => (
              <li key={name} className="border-b border-hair py-3">
                <p className="text-[16px] font-semibold">{name}</p>
                <p className="text-[14px] text-ash">{handles}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col rounded-[10px] border border-saffron p-6 shadow-card sm:p-8">
          <h3 className="text-[18px] font-bold text-flame">What the rules see in a real report</h3>
          <div className="mt-5 grid gap-6 sm:grid-cols-[1fr_1.15fr]">
            <Photo complaint={EXAMPLE} className="aspect-[4/3] w-full rounded-md" />
            <div>
              <blockquote className="text-[16px] leading-relaxed">“{EXAMPLE.Description}”</blockquote>
              <Place className="mt-3">{EXAMPLE.IncidentLocation}</Place>
            </div>
          </div>
          <div className="mt-6 border-t border-hair pt-5">
            <div className="flex flex-wrap items-center gap-3"><Priority level={EXAMPLE.UrgencyLevel} /><span className="text-[15px]">because it mentions {reasonText(EXAMPLE.PriorityReason).replace(/, ([^,]*)$/, ' and $1')}.</span></div>
          </div>
          <div className="mt-auto pt-5"><More to={link(EXAMPLE)}>Follow this complaint</More></div>
        </div>
      </div>
    </section>
  );
}

function Reports() {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('all');
  const [all, setAll] = useState(false);
  const found = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return SHOWCASE.filter((c) => (department === 'all' || c.DepartmentID === department)
      && words.every((word) => `${c.Description} ${c.IncidentLocation} ${c.Departments.DepartmentName}`.toLowerCase().includes(word)));
  }, [query, department]);
  const shown = all || query || department !== 'all' ? found : found.slice(0, 8);
  return (
    <section id="reports" className="bg-peach-soft px-5 py-14 sm:px-10">
      <Title note="Sample complaints, with real photos and the priority the rules gave each one.">What people have reported</Title>
      <div className="mx-auto mt-8 flex max-w-[1080px] flex-wrap items-center justify-between gap-4">
        <Pills label="Department" value={department} onChange={setDepartment} options={[{ key: 'all', name: 'All' }, ...DEPARTMENTS.map(({ id, short }) => ({ key: id, name: short }))]} />
        <form role="search" onSubmit={(event) => event.preventDefault()} className="flex h-12 w-full items-center rounded-full border border-saffron bg-white pl-5 shadow-card sm:w-80">
          <input aria-label="Search complaints" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a street or problem" className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-[#6b6b6b] focus:outline-none" />
          <button type="submit" aria-label="Search" className="press grid h-12 w-14 place-items-center rounded-full bg-hero text-white"><Search size={22} weight={2.6} /></button>
        </form>
      </div>
      {shown.length === 0
        ? <p className="mx-auto mt-10 max-w-[1080px] rounded-md border border-rule bg-white p-8 text-center text-[16px]">Nothing matches “{query}”. Try a street name, or a word like water or road.</p>
        : <div className="mx-auto mt-8 grid max-w-[1080px] gap-5 sm:grid-cols-2 lg:grid-cols-4">{shown.map((c) => <ComplaintCard key={c.ComplaintID} complaint={c} to={link(c)} />)}</div>}
      {shown.length < found.length && <div className="mt-8 text-center"><button type="button" onClick={() => setAll(true)} className="press min-h-11 rounded-full border-2 border-flame bg-white px-7 text-[15px] font-bold text-flame hover:bg-flame hover:text-white">Show all {found.length}</button></div>}
    </section>
  );
}

function Fixed() {
  const [index, setIndex] = useState(0);
  const move = (by) => setIndex((value) => (value + by + FIXED.length) % FIXED.length);
  const shown = FIXED[index];
  return (
    <section id="fixed" className="px-5 py-14 sm:px-10">
      <div className="mx-auto grid max-w-[1180px] overflow-hidden rounded-3xl bg-gradient-to-r from-[#f3d9cd] to-apricot lg:grid-cols-2">
        <div className="flex flex-col px-6 pt-10 sm:px-10">
          <h2 className="max-w-sm text-[28px] font-bold leading-tight text-leaf sm:text-[34px]">{FIXED.length} of these are already fixed</h2>
          <p className="mt-3 max-w-sm text-[16px] leading-relaxed">When a crew closes a complaint, the person who filed it sees the date and how long it took.</p>
          <img src="/images/civic/road-crew.jpg" alt="A road crew in orange vests standing beside a freshly patched road" loading="lazy" className="mt-auto max-h-64 w-full translate-y-2 rounded-t-xl object-cover object-[50%_60%]" />
        </div>
        <div className="flex flex-col items-center justify-center px-6 py-10 sm:px-10">
          <Link to={link(shown)} className="press block w-full overflow-hidden rounded-2xl border-4 border-white shadow-card"><Photo key={shown.ComplaintID} complaint={shown} className="arrive aspect-[16/9] w-full" /></Link>
          <p className="mt-4 text-center text-[16px] font-semibold">{firstSentence(shown.Description)}</p>
          <p className="mt-1 flex items-center gap-3 text-[14px]"><Status value="Resolved" />Fixed {ago(shown.UpdatedAt)}</p>
          <div className="mt-5"><Arrows label="fixed complaint" onPrevious={() => move(-1)} onNext={() => move(1)} /></div>
        </div>
      </div>
    </section>
  );
}

function Lists() {
  const lists = [
    ['Waiting for a crew', OPEN.filter((c) => c.Status === 'Submitted')],
    ['Being handled', OPEN.filter((c) => c.Status !== 'Submitted')],
    ['Resolved', FIXED],
  ];
  return (
    <section className="grid gap-8 px-5 pb-16 sm:px-10 lg:grid-cols-3 xl:px-24">
      {lists.map(([name, items]) => (
        <div key={name}>
          <h2 className="text-[20px] font-bold">{name}</h2>
          <ul tabIndex={0} aria-label={name} className="slim-scroll mt-4 h-72 overflow-y-auto rounded-md bg-white px-5 shadow-card ring-1 ring-hair">
            {items.map((c) => (
              <li key={c.ComplaintID} className="border-b border-hair py-3.5 last:border-0">
                <Link to={link(c)} className="text-[15px] font-semibold leading-snug hover:text-flame">{firstSentence(c.Description)}</Link>
                <p className="mt-0.5 text-[13px] text-ash">{c.IncidentLocation}, {ago(c.Status === 'Resolved' ? c.UpdatedAt : c.SubmissionDate)}</p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default function Home() {
  return (
    <Page links={LINKS} right={<ButtonLink to="/login">Sign in</ButtonLink>}>
      <Hero /><Banner /><HowItWorks /><Reports /><Fixed /><Lists />
    </Page>
  );
}
