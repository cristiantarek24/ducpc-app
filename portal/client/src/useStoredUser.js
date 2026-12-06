import { useEffect, useState } from 'react';
import { getStoredUser, USER_EVENT } from './api.js';

// Reads the signed-in member from localStorage and re-reads it whenever
// something writes to it, so the navbar and the page agree after a change.
export function useStoredUser() {
  const [user, setUser] = useState(getStoredUser);
  useEffect(() => {
    const onChange = () => setUser(getStoredUser());
    window.addEventListener(USER_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(USER_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  return user;
}
