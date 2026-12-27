import credits from '../../data/photo-credits.json';
import { ButtonLink, Page } from '../../ui';

export default function PhotoCredits() {
  return (
    <Page right={<ButtonLink to="/login">Sign in</ButtonLink>}>
      <div className="px-5 py-10 sm:px-10">
        <h1 className="text-[30px] font-bold">Photo credits</h1>
        <p className="mt-2 max-w-[65ch] text-[16px] leading-relaxed text-ash">Real photos shared by their authors under free licences. They were resized, and tall ones were cropped. They illustrate sample complaints and were not all taken at the places named.</p>
        <ul className="mt-8 grid gap-x-8 gap-y-6 md:grid-cols-2">
          {Object.entries(credits).map(([name, { title, author, license, licenseUrl, source }]) => (
            <li key={name} className="flex gap-4 border-b border-hair pb-6">
              <img src={`/images/civic/${name}.jpg`} alt="" loading="lazy" className="h-20 w-28 shrink-0 rounded object-cover" />
              <div className="min-w-0 text-[14px]">
                <a href={source} className="break-words text-[15px] font-semibold text-link hover:underline">{title.replace(/^File:/, '').replace(/\.jpg$/i, '')}</a>
                <p className="mt-1">By {author}</p>
                <p>{licenseUrl ? <a href={licenseUrl} className="text-link underline">{license}</a> : license}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
