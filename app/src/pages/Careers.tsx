import { Header } from '../components/Header';
import { fitLabel, careerFits, pct } from '../lib/insights';
import { useStore } from '../lib/store';

export default function Careers() {
  const { learner, marks, careers } = useStore();
  if (!learner) return <Header title="Career pointers" back="/story" />;
  const fits = careerFits(careers, marks);
  const shown = fits.filter((f) => f.level !== 'none');
  const none = fits.filter((f) => f.level === 'none');
  return (
    <>
      <Header title="Career pointers" back="/story" />
      <p className="muted subline">Ideas to explore, not decisions</p>

      {shown.length === 0 && <p className="muted">Add some term marks and the fields that fit will appear here.</p>}
      {shown.map(({ field, level, chips }) => (
        <section key={field.id} className={`card career ${level === 'strong' ? 'strong' : ''}`}>
          <div className="between">
            <h2>{field.name}</h2>
            <span className={`pill ${level === 'strong' ? 'teal' : level === 'lift' ? 'amber' : 'sand'}`}>{fitLabel[level]}</span>
          </div>
          <div className="pills">
            {chips.map((c) => (
              <span key={c.name} className={`pill ${c.tone === 'missing' ? 'sand' : c.tone === 'low' ? 'coral' : 'teal'}`}>
                {c.value === null ? `${c.name}: no marks yet` : `${c.name} ${pct(c.value)}`}
              </span>
            ))}
          </div>
          <p className="body">{field.summary} {field.requirements_note}</p>
        </section>
      ))}

      {none.length > 0 && (
        <p className="muted small">No marks yet for the subjects behind: {none.map((n) => n.field.name).join(', ')}.</p>
      )}

      <section className="note">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
        <p>We compare the latest mark in each subject a field usually asks for. Grade 11 subject choices can open or close doors, so always check current requirements with the university or college.</p>
      </section>
    </>
  );
}
