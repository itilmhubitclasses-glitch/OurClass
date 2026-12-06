import { Link } from 'react-router-dom';
import { students, toLatin } from '../data/students';
import { translations } from '../i18n/translations';
import './Students.css';

export default function Students({ language, searchQuery }) {
  const t = translations[language].pages.students;
  const query = searchQuery.trim().toLowerCase();
  const latinQuery = toLatin(query);

  const filteredStudents = query
    ? students.filter(
        (student) =>
          student.fullName.toLowerCase().includes(query) ||
          `${student.lastName} ${student.firstName}`.toLowerCase().includes(query) ||
          student.latinSearchText.includes(latinQuery),
      )
    : students;

  return (
    <section className="students-section">
      <div className="students-header">
        <div>
          <h1 className="page-title">{t.title}</h1>
          <p className="page-description">{t.description}</p>
        </div>
        <span className="students-count">
          {filteredStudents.length} {t.countLabel}
        </span>
      </div>

      {filteredStudents.length === 0 ? (
        <div className="page-card students-empty">
          <p className="page-description">{t.emptySearch}</p>
        </div>
      ) : (
        <div className="students-grid">
          {filteredStudents.map((student) => (
            <Link
              key={student.id}
              to={`/students/${student.id}`}
              className="student-card"
            >
              <div className="student-photo-wrap">
                <img
                  src={student.photo}
                  alt={student.fullName}
                  className="student-photo"
                  loading="lazy"
                />
              </div>

              <div className="student-info">
                <h2 className="student-name">{student.fullName}</h2>
                <span className="student-badge">{t.classBadge}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
