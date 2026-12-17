import type { Certificate } from "../lib/content";
import { safeHref } from "../lib/safeUrl";
import "./styles/CertCard.css";

const CertCard = ({ cert }: { cert: Certificate }) => {
  const href = safeHref(cert.url);
  const body = (
    <>
      {cert.image ? <img src={cert.image} alt={cert.title} loading="lazy" decoding="async" /> : null}
      <div className="info-card-body">
        <span className="info-card-tag">{cert.year}</span>
        <h4>{cert.title}</h4>
        <h5>{cert.issuer}</h5>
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
