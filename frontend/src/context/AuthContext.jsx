import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('worksphere_user');
    return saved ? JSON.parse(saved) : null;
  });

    const login = async (email, password, role) => {
    const response = await api.post('/auth/login', { email, password, role });
    const { token, user: loggedInUser } = response.data;
    localStorage.setItem('worksphere_token', token);
    localStorage.setItem('worksphere_user', JSON.stringify(loggedInUser));
    // Reset URL to root so every fresh login lands on the default dashboard
    window.history.replaceState({}, '', '/');
    setUser(loggedInUser);
    return loggedInUser;
  };

    const logout = () => {
    localStorage.removeItem('worksphere_token');
    localStorage.removeItem('worksphere_user');
    // Clear any leftover ?tab=... query string on logout
    window.history.replaceState({}, '', '/');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}