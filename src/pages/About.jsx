import { translations } from '../i18n/translations';

export default function About({ language }) {
  const { title, description } = translations[language].pages.about;

  return (
    <section className="page-card">
      <h1 className="page-title">{title}</h1>
      <p className="page-description">{description}</p>
    </section>
  );
}
