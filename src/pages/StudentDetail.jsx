import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { students } from '../data/students';
import { translations } from '../i18n/translations';
import './Students.css';

export default function StudentDetail({ language }) {
  const { id } = useParams();
  const t = translations[language].pages.students;
  const student = students.find((item) => item.id === id);

  if (!student) {
    return (
      <section className="student-detail-section">
        <Link to="/students" className="student-back-btn">
          <FiArrowLeft size={18} />
          <span>{t.backButton}</span>
        </Link>

        <div className="page-card">
          <h1 className="page-title">{t.notFoundTitle}</h1>
          <p className="page-description">{t.notFoundDesc}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="student-detail-section">
      <Link to="/students" className="student-back-btn">
        <FiArrowLeft size={18} />
        <span>{t.backButton}</span>
      </Link>

      <div className="student-detail-card">
        <div className="student-detail-photo-wrap">
          <img
            src={student.photo}
            alt={student.fullName}
            className="student-photo"
          />
        </div>

        <div className="student-detail-info">
          <span className="student-badge">{t.classBadge}</span>
          <h1 className="student-detail-name">{student.fullName}</h1>
        </div>
      </div>
    </section>
  );
}
