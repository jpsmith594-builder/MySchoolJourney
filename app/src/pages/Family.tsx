import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createInvite, deleteLearner, renameLearner, unlinkLogin } from '../lib/api';
import { inviteLink, prettyCode } from '../lib/join';
import { AddLearner } from '../components/AddLearner';
import { gradeLabel, latestPeriod, mostImproved, pct, pts, ptsText, shortName, termBars } from '../lib/insights';
import { neon } from '../lib/neon';
import { useStore } from '../lib/store';

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

function Summary() {
  const { learner, avgs, marks, activities, years } = useStore();
  if (!learner) return null;
  const all = pts(avgs);
  const last = latestPeriod(all.map((a) => ({ calendar_year: a.calendar_year, term: a.term, grade: a.grade })));
  if (!last) return <section className="card"><p className="body">Add {learner.first_name}'s term marks and a plain-language summary will appear here.</p></section>;

  const now = all.find((a) => a.calendar_year === last.calendar_year && a.term === last.term)!;
  const before = all.filter((a) => a.calendar_year * 10 + a.term < now.calendar_year * 10 + now.term).sort((a, b) => (b.calendar_year * 10 + b.term) - (a.calendar_year * 10 + a.term))[0];
  const delta = before ? now.value - before.value : null;
  const { bars } = termBars(marks, last.calendar_year);
  const good = bars.slice(0, 2).filter((b) => b.value >= 65);
  const support = (bars.length >= 4 ? bars.slice(-2) : bars.slice(-1)).filter((b) => b.value < 70).reverse();
  const improved = mostImproved(marks, null);
  const headline = delta === null ? 'First term on record. Next term will show the trend.'
    : delta > 0 ? `Average is up ${ptsText(delta).slice(1)} since Term ${before!.term}. A steady year of progress.`
    : delta < 0 ? `Average is down ${ptsText(delta).slice(1)} since Term ${before!.term}. A small dip is normal. Worth a chat about what changed.`
    : `Average is the same as Term ${before!.term}. Steady.`;

  const questions: string[] = [];
  if (support[0]) questions.push(`Which ${shortName(support[0].name)} topic felt hardest this term?`);
  if (good[0]) questions.push(`What do you enjoy most in ${shortName(good[0].name)}?`);
  const yearId = years.find((y) => y.calendar_year === last.calendar_year)?.id;
  const activeNow = activities.find((a) => a.activity_seasons.some((s) => s.enrolment_id === yearId && s.first_term <= last.term && s.last_term >= last.term));
  questions.push(activeNow ? `How is ${activeNow.name} fitting in around homework?` : 'What is one thing you are proud of this term?');

  return (
    <>
      <div className="darkrow">
        <span className="bignum">{Math.round(now.value)}%</span>
        <span>{headline}</span>
      </div>
      <section className="card dots">
        {good.length > 0 && <p><i className="d teal" /><span><b>Going well:</b> {list(good.map((b) => `${shortName(b.name)} (${pct(b.value)})`))}.</span></p>}
        {support.length > 0 && <p><i className="d coral" /><span><b>Needs support:</b> {list(support.map((b) => `${shortName(b.name)} (${pct(b.value)})`))}.</span></p>}
        <p><i className="d amber" /><span><b>Worth celebrating:</b> {improved
          ? `${shortName(improved.name)} is up ${improved.delta} ${improved.delta === 1 ? 'point' : 'points'} since ${gradeLabel(improved.fromGrade)}.`
          : 'Every term entered adds to the story.'}</span></p>
      </section>
      <section className="ask">
        <div className="kicker amber">Try asking</div>
        {questions.map((q) => <p key={q}>{q}</p>)}
      </section>
    </>
  );
}

function EditLearner() {
  const { learner, reloadLearners } = useStore();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  if (!learner) return null;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try { await renameLearner(learner!.id, String(new FormData(e.currentTarget).get('name'))); setOpen(false); setError(''); await reloadLearners(); }
    catch (err) { setError((err as Error).message); }
  }
  async function remove() {
    if (!window.confirm(`Delete ${learner!.first_name} and ALL their marks, extramurals and goals? This cannot be undone.`)) return;
    try { await deleteLearner(learner!.id); setOpen(false); await reloadLearners(); } catch (err) { setError((err as Error).message); }
  }
  return (
    <section className="card">
      <div className="between"><h3>{learner.first_name}'s profile</h3>
        <button type="button" className="link" onClick={() => { setOpen(!open); setError(''); }}>{open ? 'Cancel' : 'Edit'}</button></div>
      {open && (
        <form className="stack" onSubmit={save}>
          <label>First name<input name="name" required maxLength={40} defaultValue={learner.first_name} /></label>
          {error && <p className="error">{error}</p>}
          <button className="primary">Save</button>
          <button type="button" className="danger" onClick={remove}>Delete {learner.first_name}</button>
          <p className="muted small">Deleting removes everything stored for this learner, for good.</p>
        </form>
      )}
    </section>
  );
}

function LoginPanel() {
  const { learner, reloadLearners } = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  if (!learner) return null;
  const linked = learner.user_id !== null;

  async function make() {
    setError(''); setCopied(false);
    try { setCode(await createInvite(learner!.id)); } catch (e) { setError((e as Error).message); }
  }
  async function remove() {
    if (!window.confirm(`Remove ${learner!.first_name}'s login? Their marks stay with the family and you can invite them again later.`)) return;
    try { await unlinkLogin(learner!.id); setCode(''); await reloadLearners(); } catch (e) { setError((e as Error).message); }
  }
  async function copy() {
    const text = `Join ${learner!.first_name}'s school journey: ${inviteLink(code)} (code ${prettyCode(code)}, valid for 7 days)`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied(true); }
    } catch { /* cancelled */ }
  }

  return (
    <section className="card">
      <h3>{learner.first_name}'s own login</h3>
      {linked ? (
        <>
          <p className="body"><span className="pill teal">Has a login</span> {learner.first_name} can sign in on their own phone. You still see all their marks.</p>
          <button onClick={remove}>Remove login</button>
        </>
      ) : code ? (
        <>
          <p className="body">Give {learner.first_name} this code. It works once and expires in 7 days.</p>
          <div className="invitecode">{prettyCode(code)}</div>
          <button className="primary" onClick={copy}>{copied ? 'Copied' : 'Share invite'}</button>
          <p className="muted small">They open the app, choose "I'm a learner" and enter the code. Creating a new code cancels this one.</p>
        </>
      ) : (
        <>
          <p className="body">Let {learner.first_name} add marks and see their own story. You keep full access.</p>
          <button className="primary" onClick={make}>Invite {learner.first_name}</button>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </section>
  );
}

export default function Family() {
  const { me, learners, learner, setLearnerId } = useStore();
  return (
    <>
      <header className="head">
        <div className="eyebrow">Family view</div>
        <h1>{learner ? `${learner.first_name}'s term` : 'Family'}</h1>
      </header>
      <Summary />

      {learner && (
        <section className="card tight">
          <h3 className="padb">What {learner.first_name} shares with you</h3>
          <div className="shrow"><span>Marks and trends</span><span className="pill teal">Always shared</span></div>
          <div className="shrow"><span>Extramurals</span><span className={`pill ${learner.share_extramurals ? 'teal' : 'sand'}`}>{learner.share_extramurals ? 'Shared' : 'Kept private'}</span></div>
          <div className="shrow"><span>Private journal notes</span><span className="pill sand">Kept private</span></div>
        </section>
      )}

      <section className="card tight">
        <Link to="/extramurals" className="linkrow"><span>Extramurals and goals</span><span>›</span></Link>
        <Link to="/careers" className="linkrow"><span>Career pointers</span><span>›</span></Link>
      </section>

      <EditLearner />
      <LoginPanel />

      <section className="card">
        <h3>Learners</h3>
        {(learners ?? []).map((l) => (
          <button key={l.id} className={`pick ${l.id === learner?.id ? 'on' : ''}`} onClick={() => setLearnerId(l.id)}>
            {l.first_name}{l.id === learner?.id && <span className="pill teal">Showing</span>}
          </button>
        ))}
        {(learners ?? []).length === 0 && <p className="muted">No learners yet.</p>}
      </section>
      <AddLearner first={(learners ?? []).length === 0} />
      <section className="card">
        <h3>Signed in as</h3>
        <p className="body">{me.name || 'You'}</p>
        <button onClick={() => neon.auth.signOut()}>Sign out</button>
        <p className="muted small">Marks are visible to every guardian of a learner. They can be corrected but not hidden.</p>
      </section>
    </>
  );
}
