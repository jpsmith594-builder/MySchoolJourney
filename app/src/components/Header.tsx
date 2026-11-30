import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export function Header({ title, back, pill }: { title: string; back?: string; pill?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="head">
      <div className="eyebrow">My School Journey</div>
      <div className="head-row">
        {back && <button className="back" aria-label="Back" onClick={() => nav(back)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>}
        <h1>{title}</h1>
        {pill}
      </div>
    </header>
  );
}
