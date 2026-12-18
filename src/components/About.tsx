import { useContent } from "../context/ContentProvider";
import "./styles/About.css";

const About = () => {
  const { about } = useContent();
  return (
    <div className="about-section" id="about">
      <div className="about-me">
        <h2 className="title">{about.title}</h2>
        <p className="para">{about.paragraph}</p>
      </div>
    </div>
  );
};

export default About;