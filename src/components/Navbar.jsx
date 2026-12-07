import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FiLogOut, FiMenu, FiMoon, FiSearch, FiSettings, FiSun, FiX } from 'react-icons/fi';
import { LANGUAGES, translations } from '../i18n/translations';
import './Navbar.css';

const NAV_ITEMS = [
  { to: '/', key: 'home', end: true },
  { to: '/about', key: 'about', end: false },
  { to: '/students', key: 'students', end: false },
  { to: '/photos', key: 'photos', end: false },
];

export default function Navbar({
  theme,
  onToggleTheme,
  language,
  onChangeLanguage,
  searchQuery,
  onSearchChange,
  onLogout,
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const t = translations[language].nav;

  const closeMenu = () => setIsMenuOpen(false);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate('/students');
    closeMenu();
  };

  return (
    <header className="navbar-wrapper">
      <nav className="navbar" aria-label="Main navigation">
        <div className="navbar-top">
          <Link to="/" className="navbar-logo" onClick={closeMenu}>
            Our Class <span className="navbar-logo-accent">9"J"</span>
          </Link>

          <button
            type="button"
            className="navbar-menu-btn"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label={isMenuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>

        <div className={`navbar-collapse ${isMenuOpen ? 'is-open' : ''}`}>
          <ul className="navbar-links">
            {NAV_ITEMS.map(({ to, key, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `navbar-link ${isActive ? 'is-active' : ''}`
                  }
                >
                  {t[key]}
                </NavLink>
              </li>
            ))}
          </ul>

          <form className="navbar-search" onSubmit={handleSearchSubmit}>
            <FiSearch className="navbar-search-icon" size={16} aria-hidden="true" />
            <input
              type="search"
              className="navbar-search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchLabel}
            />
          </form>

          <div className="navbar-controls">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={t.toggleTheme}
              title={t.toggleTheme}
            >
              {theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}
            </button>

            <div className="lang-switcher" role="group" aria-label="Language">
              {LANGUAGES.map(({ code, label }) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLanguage(code)}
                  className={`lang-btn ${language === code ? 'is-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <NavLink
              to="/settings"
              onClick={closeMenu}
              className={({ isActive }) =>
                `settings-link-btn ${isActive ? 'is-active' : ''}`
              }
              aria-label={t.settings}
              title={t.settings}
            >
              <FiSettings size={18} />
            </NavLink>

            <button
              type="button"
              className="logout-btn"
              onClick={() => {
                closeMenu();
                onLogout();
              }}
              aria-label={t.logout}
              title={t.logout}
            >
              <FiLogOut size={18} />
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
