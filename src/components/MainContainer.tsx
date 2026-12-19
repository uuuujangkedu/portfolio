import { useEffect } from "react";
import About from "./About";
import Career from "./Career";
import Certificates from "./Certificates";
import Contact from "./Contact";
import Skills from "./Skills";
import Cursor from "./Cursor";
import Landing from "./Landing";
import Navbar from "./Navbar";
import SocialIcons from "./SocialIcons";
import TechStack from "./TechStack";
import WhatIDo from "./WhatIDo";
import Work from "./Work";
import setSplitText from "./utils/splitText";
import { setAllTimeline, setLandingTimeline } from "./utils/GsapScroll";

const MainContainer = () => {
  useEffect(() => {
    // Navbar (a child) creates the ScrollSmoother first, so triggers bind to it.
    setLandingTimeline();
    setAllTimeline();
  }, []);

  useEffect(() => {
    const resizeHandler = () => setSplitText();
    resizeHandler();
    window.addEventListener("resize", resizeHandler);
    return () => window.removeEventListener("resize", resizeHandler);
  }, []);

  return (
    <div className="container-main">
      <Cursor />
      <Navbar />
      <SocialIcons />
      <div id="smooth-wrapper">
        <div id="smooth-content">
          <div className="container-main">
            <main>
              <Landing />
              <About />
              <WhatIDo />
              <Career />
              <Work />
              <Certificates />
              <Skills />
              <TechStack />
            </main>
            <Contact />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainContainer;
