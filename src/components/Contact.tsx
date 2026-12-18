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
          <button onClick={scrollToTop} className="back-to-top" data-cursor="disable">
            Back to top <MdArrowUpward />
          </button>
        </div>
        <div className="contact-flex">
          <div className="contact-box">
            <h3>{contact.connectHeading}</h3>
            <p>
              <a
                href={safeHref(contact.connectLink.url)}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="disable"
              >
                {contact.connectLink.label}
              </a>
            </p>
            <h3>{contact.educationHeading}</h3>
            {contact.education.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <h3>{contact.statusHeading}</h3>
            <p>{contact.status}</p>
          </div>
          <div className="contact-box">
            <h3>{contact.socialHeading}</h3>
            {contact.socials.map((item) => (
              <a
                key={item.label}
                href={safeHref(item.url)}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="disable"
                className="contact-social"
              >
                {item.label} <MdArrowOutward />
              </a>
            ))}
          </div>
          <div className="contact-box">
            <p className="contact-credit">
              Designed and Developed <br /> by{" "}
              <span>{contact.creditName}</span>
            </p>
            <p className="contact-year">
              <MdCopyright /> {contact.year}
            </p>
            {(siteUpdated || (social.showResume && resumeUpdated)) && (
              <div className="contact-updated">
                {siteUpdated && (
                  <span>Website updated · {siteUpdated}</span>
                )}
                {social.showResume && resumeUpdated && (
                  <a
                    href={safeHref(social.resume)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="disable"
                  >
                    CV / Resume updated · {resumeUpdated} <MdArrowOutward />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Contact;