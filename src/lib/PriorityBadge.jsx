
const STYLES = {
  Critical: 'bg-red-100 text-red-700 border-red-200',
  High: 'bg-amber-100 text-amber-700 border-amber-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function PriorityBadge({ level }) {
  return (
    <span className={`${STYLES[level] ?? STYLES.Low} px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase`}>
      {level}
    </span>
  );
}
