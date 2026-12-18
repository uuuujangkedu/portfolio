import type { Content } from "../lib/content";
import { safeHref } from "../lib/safeUrl";
import "../components/styles/CertCard.css";

type Project = Content["work"][number];

const ProjectCard = ({ project }: { project: Project }) => {
  const href = safeHref(project.link);
  const body = (
    <>
      <img src={project.image} alt={project.title} loading="lazy" decoding="async" />
      <div className="info-card-body">
        <span className="info-card-tag">{project.category}</span>
        <h2>{project.title}</h2>
        <p className="info-card-sub">{project.tools}</p>
        {href ? <em className="info-card-link">View project ↗</em> : null}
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

export default ProjectCard;
