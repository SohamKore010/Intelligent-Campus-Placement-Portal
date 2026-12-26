import { universities } from "./universities";

export default function UniversityDirectory() {
  return (
    <details className="mt-4 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700">
      <summary className="cursor-pointer font-semibold text-indigo-700">Explore 10 Indian universities</summary>
      <p className="my-3">These links open university websites. All placement statistics here use demo records.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {universities.map(([name, url]) => (
          <li key={name}><a className="text-indigo-700 hover:underline" href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a></li>
        ))}
      </ul>
    </details>
  );
}
