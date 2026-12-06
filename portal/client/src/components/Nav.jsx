import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { api, getStoredUser, clearSession } from '../api.js';

export default function Nav() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [avatar, setAvatar] = useState(null);

  useEffect(() => {
    if (!user?.handle) return;
    api(`/api/cf/check-handle?handle=${encodeURIComponent(user.handle)}`)
      .then((r) => r.ok && r.avatar && setAvatar(r.avatar))
      .catch(() => {});
  }, [user?.handle]);

  function logout() {
    clearSession();
    navigate('/auth');
    window.location.reload();
  }

  return (
    <div className="topbar">
      <div className="brand">
        <span className="brand-badge">ICPC</span>
        ICPC Damanhour
      </div>
      <nav className="nav">
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/analysis">AI Analysis</NavLink>
        <NavLink to="/upsolving">Upsolving</NavLink>
        <NavLink to="/roadmap">Roadmap</NavLink>
        <NavLink to="/leaderboard">Leaderboard</NavLink>
        <NavLink to="/profile">Profile</NavLink>
      </nav>
      <div className="topbar-right">
        <span className="judge-status">&#9679; JUDGE: ONLINE</span>
        <div className="topbar-user">
          {avatar && <img src={avatar} alt="" />}
          <span>{user?.handle}</span>
          <button onClick={logout}>Sign out</button>
        </div>
      </div>
    </div>
  );
}
