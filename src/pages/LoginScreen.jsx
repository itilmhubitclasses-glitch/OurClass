import { useState } from 'react';
import { FiLock, FiMoon, FiShield, FiSun, FiUser } from 'react-icons/fi';
import { LANGUAGES, translations } from '../i18n/translations';
import { API_BASE } from '../utils/auth';
import './LoginScreen.css';

export default function LoginScreen({
  theme,
  onToggleTheme,
  language,
  onChangeLanguage,
  onEnterGuest,
  onLoginAdmin,
}) {
  const t = translations[language].auth;
  const navT = translations[language].nav;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError(t.errorEmpty);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

      if (response.status === 401) {
        setError(t.errorInvalid);
        return;
      }

      if (response.status === 503) {
        setError(t.errorNotConfigured);
        return;
      }

      if (!response.ok) {
        setError(t.errorServer);
        return;
      }

      const data = await response.json();
      onLoginAdmin({
        role: 'admin',
        username: data.username,
        token: data.token,
      });
    } catch {
      setError(t.errorServer);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-topbar">
        <div className="login-brand">
          Our Class <span className="navbar-logo-accent">9"J"</span>
        </div>

        <div className="navbar-controls">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={navT.toggleTheme}
            title={navT.toggleTheme}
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
        </div>
      </div>

      <main className="login-main">
        <div className="login-header">
          <h1 className="login-title">{t.title}</h1>
          <p className="login-subtitle">{t.subtitle}</p>
        </div>

        <div className="login-grid">
          <section className="login-card">
            <div className="login-card-icon">
              <FiUser size={22} />
            </div>
            <h2 className="login-card-title">{t.guestTitle}</h2>
            <p className="login-card-desc">{t.guestDesc}</p>

            <button
              type="button"
              className="login-guest-btn"
              onClick={onEnterGuest}
            >
              {t.guestButton}
            </button>
          </section>

          <section className="login-card">
            <div className="login-card-icon">
              <FiShield size={22} />
            </div>
            <h2 className="login-card-title">{t.adminTitle}</h2>
            <p className="login-card-desc">{t.adminDesc}</p>

            <form className="login-form" onSubmit={handleAdminSubmit}>
              <label className="login-field">
                <span className="login-label">{t.usernameLabel}</span>
                <input
                  type="text"
                  className="login-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.usernamePlaceholder}
                  autoComplete="username"
                  disabled={isSubmitting}
                />
              </label>

              <label className="login-field">
                <span className="login-label">{t.passwordLabel}</span>
                <div className="login-password-wrap">
                  <FiLock className="login-input-icon" size={15} aria-hidden="true" />
                  <input
                    type="password"
                    className="login-input login-input-with-icon"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passwordPlaceholder}
                    autoComplete="current-password"
                    disabled={isSubmitting}
                  />
                </div>
              </label>

              {error && <p className="login-error">{error}</p>}

              <button
                type="submit"
                className="login-admin-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? t.loggingIn : t.adminButton}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
