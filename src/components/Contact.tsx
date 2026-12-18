import { MdArrowOutward, MdCopyright, MdArrowUpward } from "react-icons/md";
import { useContent } from "../context/ContentProvider";
import { getSiteUpdatedLabel } from "../lib/content";
import { safeHref } from "../lib/safeUrl";
import "./styles/Contact.css";

const Contact = () => {
  const { contact, social } = useContent();
  const siteUpdated = getSiteUpdatedLabel(contact.siteUpdated);
  const resumeUpdated = social.resumeUpdated?.trim();
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="contact-section section-container" id="contact">
      <div className="contact-container">
        <div className="contact-top-row">
          <h2>{contact.heading}</h2>
          <button
            type="button"
            onClick={scrollToTop}
            className="back-to-top"
            data-cursor="disable"
          >
            Back to top <MdArrowUpward aria-hidden="true" />
          </button>
        </div>

        <div className="contact-grid">
          <div className="contact-col">
            <div className="contact-group">
              <h3>{contact.connectHeading}</h3>
              <p className="contact-primary-link">
                <a
                  href={safeHref(contact.connectLink.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="disable"
                >
                  {contact.connectLink.label} <MdArrowOutward aria-hidden="true" />
                </a>
              </p>
            </div>
            <div className="contact-group">
              <h3>{contact.statusHeading}</h3>
              <p className="contact-status">
                <span className="contact-status-dot" aria-hidden="true" />
                <span>{contact.status}</span>
              </p>
            </div>
          </div>

          <div className="contact-col">
            <div className="contact-group">
              <h3>{contact.educationHeading}</h3>
              {contact.education.map((line) => (
                <p key={line} className="contact-text">
                  {line}
                </p>
              ))}
            </div>
          </div>

          <div className="contact-col">
            <div className="contact-group">
              <h3>{contact.socialHeading}</h3>
              <div className="contact-social-list">
                {contact.socials.map((item) => (
                  <a
                    key={item.label}
                    href={safeHref(item.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="disable"
                    className="contact-social"
                  >
                    <span>{item.label}</span>
                    <MdArrowOutward aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="contact-bottom">
          <p className="contact-credit">
            Designed &amp; developed by <span>{contact.creditName}</span>
            <span className="contact-sep" aria-hidden="true">·</span>
            <span className="contact-year">
              <MdCopyright aria-hidden="true" /> {contact.year}
            </span>
          </p>

          {(siteUpdated || (social.showResume && resumeUpdated)) && (
            <div className="contact-updated">
              {siteUpdated && <span>Website updated · {siteUpdated}</span>}
              {siteUpdated && social.showResume && resumeUpdated && (
                <span className="contact-sep" aria-hidden="true">·</span>
              )}
              {social.showResume && resumeUpdated && (
                <a
                  href={safeHref(social.resume)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="disable"
                >
                  CV / Resume · {resumeUpdated} <MdArrowOutward aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};

export default Contact;