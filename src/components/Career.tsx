import { useContent } from "../context/ContentProvider";
import "./styles/Career.css";

const Career = () => {
  const { career } = useContent();
  return (
    <div className="career-section section-container">
      <div className="career-container">
        <h2>
          My career <span>&</span>
          <br /> experience
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          {career.map((job) => (
            <div className="career-info-box" key={job.company + job.period}>
              <div className="career-info-in">
                <div className="career-role">
                  <h3>{job.role}</h3>
                  <p className="career-company">{job.company}</p>
                </div>
                <span className="career-period">{job.period}</span>
              </div>
              <p>{job.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Career;