export default function StudentPages({ page, pages, onChange, disabled = false }) {
  if (pages < 2) return null;
  const button = "rounded-lg border border-indigo-200 bg-white px-3 py-2 text-indigo-700 disabled:opacity-40";
  return (
    <nav aria-label="Student pages" className="my-5 flex flex-wrap items-center justify-center gap-3 text-sm">
      <button type="button" className={button} disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <label>Page
        <select className="mx-2 rounded-lg border border-slate-300 p-2" disabled={disabled}
          value={page} onChange={e => onChange(Number(e.target.value))}>
          {Array.from({ length: pages }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select>
        of {pages}
      </label>
      <button type="button" className={button} disabled={disabled || page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}
