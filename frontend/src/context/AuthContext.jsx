import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Initialize user state from localStorage so login persists across page refreshes
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('worksphere_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Authenticate user against the backend and save JWT token + profile
  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token, user: loggedInUser } = response.data;

    localStorage.setItem('worksphere_token', token);
    localStorage.setItem('worksphere_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);

    return loggedInUser;
  };

  // Clear session data and log the user out
  const logout = () => {
    localStorage.removeItem('worksphere_token');
    localStorage.removeItem('worksphere_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook for easy access to auth state in any component
export function useAuth() {
  return useContext(AuthContext);
}