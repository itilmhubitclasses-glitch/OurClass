import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Students from './pages/Students';
import StudentDetail from './pages/StudentDetail';
import Photos from './pages/Photos';
import Settings from './pages/Settings';
import LoginScreen from './pages/LoginScreen';
import {
  API_BASE,
  clearAuthSession,
  getOrCreateGuestId,
  loadAuthSession,
  saveAuthSession,
} from './utils/auth';

const THEME_STORAGE_KEY = 'ourschool-theme';
const LANG_STORAGE_KEY = 'ourschool-lang';

function loadStoredValue(key, fallback, allowed) {
  try {
    const val = localStorage.getItem(key);
    return allowed.includes(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState(() =>
    loadStoredValue(THEME_STORAGE_KEY, 'dark', ['dark', 'light']),
  );
  const [language, setLanguage] = useState(() =>
    loadStoredValue(LANG_STORAGE_KEY, 'uz', ['uz', 'en', 'ru']),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [auth, setAuth] = useState(() => {
    getOrCreateGuestId();
    return loadAuthSession();
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    if (auth?.role !== 'admin' || !auth?.token) return;

    let ignore = false;
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
      .then((res) => {
        if (!ignore && res.status === 401) {
          clearAuthSession();
          setAuth(null);
        }
      })
      .catch(() => {
        // Keep cached session if backend is temporarily unreachable
      });

    return () => {
      ignore = true;
    };
  }, [auth?.role, auth?.token]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleEnterGuest = () => {
    getOrCreateGuestId();
    const session = { role: 'guest' };
    saveAuthSession(session);
    setAuth(session);
  };

  const handleLoginAdmin = (session) => {
    saveAuthSession(session);
    setAuth(session);
  };

  const handleLogout = () => {
    clearAuthSession();
    setAuth(null);
  };

  if (!auth) {
    return (
      <LoginScreen
        theme={theme}
        onToggleTheme={handleToggleTheme}
        language={language}
        onChangeLanguage={setLanguage}
        onEnterGuest={handleEnterGuest}
        onLoginAdmin={handleLoginAdmin}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        language={language}
        onChangeLanguage={setLanguage}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onLogout={handleLogout}
      />

      <main className="page-container">
        <Routes>
          <Route path="/" element={<Home language={language} />} />
          <Route path="/about" element={<About language={language} />} />
          <Route
            path="/students"
            element={<Students language={language} searchQuery={searchQuery} />}
          />
          <Route
            path="/students/:id"
            element={<StudentDetail language={language} />}
          />
          <Route
            path="/photos"
            element={<Photos language={language} auth={auth} />}
          />
          <Route
            path="/settings"
            element={
              <Settings
                auth={auth}
                theme={theme}
                onToggleTheme={handleToggleTheme}
                language={language}
                onChangeLanguage={setLanguage}
                onLogout={handleLogout}
              />
            }
          />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
