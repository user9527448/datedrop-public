import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, createContext, useContext } from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import QuestionnairePage from './pages/Questionnaire';
import Dashboard from './pages/Dashboard';
import Match from './pages/Match';
import Introduction from './pages/Introduction';
import { authApi } from './services/api';
import { ThemeProvider, useTheme } from './hooks/useTheme';

interface AuthContextType {
  token: string | null;
  user: User | null;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
}

interface User {
  id: string;
  email: string;
  name: string;
  gender: string;
  grade: number;
  major: string;
  avatar?: string;
  bio?: string;
  wechat?: string;
  qq?: string;
  phone?: string;
  isEmailVerified: boolean;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// Global Theme Toggle Button Component
function GlobalThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <button 
      className="floating-theme-toggle" 
      onClick={toggleTheme}
      title={theme === 'romantic' ? '切换到 iOS 26 玻璃主题' : '切换到浪漫主题'}
    >
      {theme === 'romantic' ? '🔮' : '💕'}
    </button>
  );
}

// Router content
function AppRouterContent() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout API failed:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      <GlobalThemeToggle />
      <Routes>
        <Route path="/" element={
          token ? <Navigate to="/dashboard" replace /> : <Introduction />
        } />
        <Route path="/login" element={
          token ? <Navigate to="/dashboard" replace /> : <Login />
        } />
        <Route path="/register" element={
          token ? <Navigate to="/dashboard" replace /> : <Register />
        } />
        <Route path="/dashboard" element={
          !token ? <Navigate to="/" replace /> : <Dashboard />
        } />
        <Route path="/questionnaire" element={
          !token ? <Navigate to="/" replace /> : <QuestionnairePage />
        } />
        <Route path="/match" element={
          !token ? <Navigate to="/" replace /> : <Match />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthContext.Provider>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppRouterContent />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
