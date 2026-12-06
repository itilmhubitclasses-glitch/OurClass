import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Students from './pages/Students';
import StudentDetail from './pages/StudentDetail';
import Photos from './pages/Photos';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [language, setLanguage] = useState('uz');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="app-shell">
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        language={language}
        onChangeLanguage={setLanguage}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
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
          <Route path="/photos" element={<Photos language={language} />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
