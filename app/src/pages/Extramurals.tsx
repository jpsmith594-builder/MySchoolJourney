import { useState, type FormEvent } from 'react';
import { Header } from '../components/Header';
import { addSeason, deleteSeason } from '../lib/api';
import { gradeLabel } from '../lib/insights';
import { useStore } from '../lib/store';

const categories = ['sport', 'culture', 'service', 'academic', 'leadership', 'other'];

export default function Extramurals() {
  const { learner, years, activities, reload } = useStore();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!learner) return <Header title="Extramurals" back="/family" />;
  const yearById = new Map(years.map((y) => [y.id, y]));
  const newest = [...years].sort((a, b) => b.calendar_year - a.calendar_year);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const first = Number(f.get('first')), last = Number(f.get('last'));
    if (last < first) { setError('The last term cannot be before the first term.'); return; }
    setBusy(true); setError('');
    try {
      await addSeason(learner!.id, activities, String(f.get('name')).trim(), String(f.get('category')),
        String(f.get('year')), first, last, String(f.get('role') ?? '').trim());
      form.reset(); await reload();
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  async function remove(id: string) {
    if (!window.confirm('Remove this season?')) return;
    try { await deleteSeason(id); await reload(); } catch (err) { setError((err as Error).message); }
  }

  return (
    <>
      <Header title="Extramurals" back="/family" />
      <p className="muted">Sport, culture and service show up as amber bars under the charts, so you can see how they sit beside the marks.</p>

      {activities.length === 0 && <p className="muted">Nothing added yet.</p>}
      {activities.map((a) => (
        <section className="card" key={a.id}>
          <div className="between"><h3>{a.name}</h3><span className="pill amber">{a.category}</span></div>
          {a.activity_seasons.map((s) => {
            const y = yearById.get(s.enrolment_id);
            return (
              <div key={s.id} className="between season">
                <span>{y ? `${gradeLabel(y.grade)} · ${y.calendar_year}` : 'Year'} · {s.first_term === s.last_term ? `Term ${s.first_term}` : `Terms ${s.first_term} to ${s.last_term}`}
                  {s.role_or_achievement && <em className="muted"> · {s.role_or_achievement}</em>}</span>
                <button className="link" onClick={() => remove(s.id)} aria-label="Remove season">Remove</button>
              </div>
            );
          })}
        </section>
      ))}

      <form className="card" onSubmit={add}>
        <h2>Add an extramural</h2>
        {newest.length === 0 ? <p className="muted">Add a school year on the Journey screen first.</p> : (
          <>
            <label>Activity<input name="name" list="known" required maxLength={60} placeholder="Hockey, Choir, Debating" />
              <datalist id="known">{activities.map((a) => <option key={a.id} value={a.name} />)}</datalist></label>
            <label>Type<select name="category" defaultValue="sport">{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
            <label>School year<select name="year">{newest.map((y) => <option key={y.id} value={y.id}>{gradeLabel(y.grade)} · {y.calendar_year}</option>)}</select></label>
            <div className="two">
              <label>First term<select name="first" defaultValue="1">{[1, 2, 3, 4].map((t) => <option key={t}>{t}</option>)}</select></label>
              <label>Last term<select name="last" defaultValue="4">{[1, 2, 3, 4].map((t) => <option key={t}>{t}</option>)}</select></label>
            </div>
            <label>Role or achievement (optional)<input name="role" maxLength={60} placeholder="1st team, Captain" /></label>
            {error && <p className="error">{error}</p>}
            <button className="primary" disabled={busy}>Add</button>
          </>
        )}
      </form>
    </>
  );
}
