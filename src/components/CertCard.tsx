import { getCertificateUploadedLabel, type Certificate } from "../lib/content";
import { safeHref } from "../lib/safeUrl";
import "./styles/CertCard.css";

const CertCard = ({ cert }: { cert: Certificate }) => {
  const href = safeHref(cert.url);
  const uploaded = getCertificateUploadedLabel(cert);
  const body = (
    <>
      {cert.image ? <img src={cert.image} alt={cert.title} loading="lazy" decoding="async" /> : null}
      <div className="info-card-body">
        <div className="info-card-meta">
          <span className="info-card-tag">{cert.year}</span>
          {uploaded ? <span className="info-card-date">Uploaded {uploaded}</span> : null}
        </div>
        <h2>{cert.title}</h2>
        <p className="info-card-sub">{cert.issuer}</p>
        {href ? <em className="info-card-link">View credential ↗</em> : null}
      </div>
    </>
  );

  return href ? (
    <a className="info-card" href={href} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <div className="info-card">{body}</div>
  );
};

export default CertCard;
