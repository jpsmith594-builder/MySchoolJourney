import { NavLink } from 'react-router-dom';
import { useStore } from '../lib/store';

const icon = (d: string[]) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);

const items = [
  { to: '/', label: 'Journey', end: true, icon: icon(['M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z', 'M9 4v13M15 6.5v13']) },
  { to: '/add', label: 'Add marks', icon: icon(['M12 5v14M5 12h14']) },
  { to: '/story', label: 'My story', icon: icon(['M4 19V5M4 19h16M8 15l4-4 3 3 5-6']) },
  { to: '/family', label: 'Family', icon: icon(['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M17 11a2.5 2.5 0 1 0 0-5M16 14.5a5 5 0 0 1 5 5.5']) },
];

const meIcon = icon(['M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20a7 7 0 0 1 14 0']);

export function Nav() {
  const { me } = useStore();
  const list = me.role === 'learner' ? items.map((i) => (i.to === '/family' ? { ...i, label: 'Me', icon: meIcon } : i)) : items;
  return (
    <nav className="nav" aria-label="Main">
      {list.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => (isActive ? 'on' : '')}>
          {i.icon}{i.label}
        </NavLink>
      ))}
    </nav>
  );
}
