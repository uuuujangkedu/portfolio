import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import HoverLinks from "./HoverLinks";
import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { useContent } from "../context/ContentProvider";
import { isFramed } from "../lib/embed";
import { safeHref } from "../lib/safeUrl";
import { HiMenuAlt3, HiX } from "react-icons/hi";
import { FaGithub, FaInstagram, FaLinkedinIn, FaSpotify, FaStrava, FaYoutube } from "react-icons/fa6";
import { TbNotes } from "react-icons/tb";
import "./styles/Navbar.css";

const icons: Record<string, any> = {
  github: FaGithub,
  linkedin: FaLinkedinIn,
  instagram: FaInstagram,
  youtube: FaYoutube,
  spotify: FaSpotify,
  strava: FaStrava,
};

const iconLabels: Record<string, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  youtube: "YouTube",
  spotify: "Spotify",
  strava: "Strava",
};

gsap.registerPlugin(ScrollSmoother, ScrollTrigger);
export let smoother: ScrollSmoother;

const Navbar = () => {
  const { navbar, social } = useContent();
  const [isOpen, setIsOpen] = useState(false);
  const fxStarted = useRef(false);

  useEffect(() => {
    smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 1.7,
      speed: 1.7,
      effects: true,
      autoResize: true,
      ignoreMobileResize: true,
    });

    smoother.scrollTop(0);
    smoother.paused(true);

    // The admin preview frame skips the loader, so the entrance FX has to be
    // started here — right after the smoother exists — or it targets nothing.
    if (isFramed() && !fxStarted.current) {
      fxStarted.current = true;
      import("./utils/initialFX").then((module) => module.initialFX());
    }

    let links = document.querySelectorAll(".header ul a, .nav-menu-links a");
    links.forEach((elem) => {
      let element = elem as HTMLAnchorElement;
      element.addEventListener("click", (e) => {
        setIsOpen(false);
        if (window.innerWidth > 1024 || element.classList.contains("nav-link-item")) {
          if (window.innerWidth > 1024) {
            e.preventDefault();
            let elem = e.currentTarget as HTMLAnchorElement;
            let section = elem.getAttribute("data-href");
            if (section) smoother.scrollTo(section, true, "top top");
          }
        }
      });
    });
    window.addEventListener("resize", () => {
      ScrollSmoother.refresh(true);
    });
  }, []);

  // Admin preview frame asks the page to jump to the section being edited.
  useEffect(() => {
    const ALLOWED_ANCHORS = new Set([
      "#landingDiv",
      "#about",
      ".whatIDO",
      ".career-section",
      "#work",
      "#certificates",
      "#skills",
      ".techstack",
      "#contact",
      "#social",
    ]);
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; anchor?: string };
      if (
        data?.type !== "portfolio:preview-anchor" ||
        !data.anchor ||
        !ALLOWED_ANCHORS.has(data.anchor)
      ) {
        return;
      }
      // scrollTo(selector) is inert here; offset() + scrollTop(pos) lands it.
      const pos = smoother?.offset(data.anchor, "top top");
      if (pos != null) smoother.scrollTop(pos);
      else
        document
          .querySelector(data.anchor)
          ?.scrollIntoView({ block: "start" });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <>
      {!isFramed() && (
        <button
          type="button"
          className="corner-admin-trigger"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => window.location.assign("/admin")}
        />
      )}
      <header className="header">
        <a href="/#" className="navbar-title" data-cursor="disable">
          {navbar.initials}
        </a>
        <button
          className="menu-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
          aria-expanded={isOpen}
          data-cursor="disable"
        >
          {isOpen ? <HiX /> : <HiMenuAlt3 />}
        </button>
        <div className={isOpen ? "nav-overlay nav-open" : "nav-overlay"}>
          <div className="nav-menu-content">
            <nav aria-label="Mobile navigation" style={{ width: "100%" }}>
              <ul className="nav-menu-links">
                {navbar.links.map((link) => (
                  <li key={link.href}>
                    <a className="nav-link-item" data-href={link.href} href={link.href} onClick={() => setIsOpen(false)}>
                      <HoverLinks text={link.label} />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="nav-menu-footer">
              <div className="nav-social-icons">
                {social.icons.map((item) => {
                  const Icon = icons[item.icon] ?? FaGithub;
                  const label = iconLabels[item.icon] ?? item.icon;
                  return (
                    <a key={item.url} href={safeHref(item.url)} target="_blank" rel="noopener noreferrer" aria-label={label}>
                      <Icon />
                    </a>
                  );
                })}
              </div>
              {social.showResume && (
                <a
                  className="nav-resume-button"
                  href={safeHref(social.resume)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>
                    RESUME
                    {social.resumeUpdated ? ` · ${social.resumeUpdated}` : ""}
                  </span>
                  <TbNotes />
                </a>
              )}
            </div>
          </div>
        </div>
        <nav aria-label="Primary">
          <ul className={isOpen ? "nav-open" : ""}>
            {navbar.links.map((link) => (
              <li key={link.href}>
                <a data-href={link.href} href={link.href}>
                  <HoverLinks text={link.label} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="landing-circle1"></div>
      <div className="landing-circle2"></div>
      <div className="nav-fade"></div>
    </>
  );
};

export default Navbar;
