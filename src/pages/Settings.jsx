import { FiLogOut, FiMoon, FiShield, FiSun, FiUser } from 'react-icons/fi';
import { LANGUAGES, translations } from '../i18n/translations';
import './Settings.css';

export default function Settings({
  auth,
  theme,
  onToggleTheme,
  language,
  onChangeLanguage,
  onLogout,
}) {
  const t = translations[language].pages.settings;
  const isAdmin = auth?.role === 'admin';

  return (
    <section className="settings-section">
      <div className="settings-header">
        <h1 className="page-title">{t.title}</h1>
        <p className="page-description">{t.description}</p>
      </div>

      <div className="settings-grid">
        <article className="page-card settings-card">
          <h2 className="settings-card-title">{t.accountTitle}</h2>

          <div className="settings-rows">
            <div className="settings-row">
              <span className="settings-row-label">{t.roleLabel}</span>
              <span className="settings-role-pill">
                {isAdmin ? <FiShield size={15} /> : <FiUser size={15} />}
                <span>{isAdmin ? t.adminRole : t.guestRole}</span>
              </span>
            </div>

            {isAdmin && auth?.username && (
              <div className="settings-row">
                <span className="settings-row-label">{t.usernameLabel}</span>
                <span className="settings-row-value">{auth.username}</span>
              </div>
            )}
          </div>

          <p className="settings-logout-desc">{t.logoutDesc}</p>

          <button
            type="button"
            className="settings-logout-btn"
            onClick={onLogout}
          >
            <FiLogOut size={16} />
            <span>{t.logoutButton}</span>
          </button>
        </article>

        <article className="page-card settings-card">
          <h2 className="settings-card-title">{t.appearanceTitle}</h2>

          <div className="settings-rows">
            <div className="settings-row">
              <span className="settings-row-label">{t.themeLabel}</span>
              <button
                type="button"
                className="settings-theme-btn"
                onClick={onToggleTheme}
              >
                {theme === 'dark' ? <FiMoon size={16} /> : <FiSun size={16} />}
                <span>{theme === 'dark' ? t.darkTheme : t.lightTheme}</span>
              </button>
            </div>

            <div className="settings-row">
              <span className="settings-row-label">{t.languageLabel}</span>
              <div className="lang-switcher" role="group" aria-label={t.languageLabel}>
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
        </article>
      </div>
    </section>
  );
}
