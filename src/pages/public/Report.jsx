import { Navigate, useParams } from 'react-router-dom';
import { ComplaintCard, ComplaintView } from '../../complaint';
import { SHOWCASE } from '../../lib/showcase';
import { ButtonLink, More, Page } from '../../ui';

export default function Report() {
  const { id } = useParams();
  const complaint = SHOWCASE.find(({ ComplaintID: key }) => String(key) === id);
  if (!complaint) return <Navigate to="/" replace />;
  const others = SHOWCASE.filter((c) => c.DepartmentID === complaint.DepartmentID && c !== complaint);
  return (
    <Page right={<ButtonLink to="/login">Sign in</ButtonLink>}>
      <div className="px-5 py-8 sm:px-10">
        <More to="/">All complaints</More>
        <div className="mt-5"><ComplaintView complaint={complaint} /></div>
        <h2 className="mt-14 text-[20px] font-bold">Also with {complaint.Departments.DepartmentName}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{others.map((c) => <ComplaintCard key={c.ComplaintID} complaint={c} to={`/reports/${c.ComplaintID}`} />)}</div>
      </div>
    </Page>
  );
}
