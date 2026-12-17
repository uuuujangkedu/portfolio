import {
  FaGithub,
  FaInstagram,
  FaLinkedinIn,
  FaSpotify,
  FaStrava,
  FaYoutube,
} from "react-icons/fa6";
import type { ComponentType } from "react";
import "./styles/SocialIcons.css";
import { TbNotes } from "react-icons/tb";
import { useEffect } from "react";
import HoverLinks from "./HoverLinks";
import { useContent } from "../context/ContentProvider";
import { safeHref } from "../lib/safeUrl";

const icons: Record<string, ComponentType> = {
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

const SocialIcons = ({ isMobileInline = false }: { isMobileInline?: boolean }) => {
  const { social } = useContent();
  useEffect(() => {
    if (isMobileInline) return;
    const social = document.getElementById("social") as HTMLElement;
    if (!social) return;

    social.querySelectorAll("span").forEach((item) => {
      const elem = item as HTMLElement;
      const link = elem.querySelector("a") as HTMLElement;

      const rect = elem.getBoundingClientRect();
      let mouseX = rect.width / 2;
      let mouseY = rect.height / 2;
      let currentX = 0;
      let currentY = 0;

      const updatePosition = () => {
        currentX += (mouseX - currentX) * 0.1;
        currentY += (mouseY - currentY) * 0.1;

        link.style.setProperty("--siLeft", `${currentX}px`);
        link.style.setProperty("--siTop", `${currentY}px`);

        requestAnimationFrame(updatePosition);
      };

      const onMouseMove = (e: MouseEvent) => {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (x < 40 && x > 10 && y < 40 && y > 5) {
          mouseX = x;
          mouseY = y;
        } else {
          mouseX = rect.width / 2;
          mouseY = rect.height / 2;
        }
      };

      document.addEventListener("mousemove", onMouseMove);

      updatePosition();

      return () => {
        elem.removeEventListener("mousemove", onMouseMove);
      };
    });
  }, [isMobileInline]);

  return (
    <div className={isMobileInline ? "icons-inline-mobile" : "icons-section"}>
      <div className="social-icons" data-cursor="icons" id={isMobileInline ? "social-inline" : "social"}>
        {social.icons.map((item) => {
          const Icon = icons[item.icon] ?? FaGithub;
          const label = iconLabels[item.icon] ?? item.icon;
          return (
            <span key={item.url}>
              <a
                href={safeHref(item.url)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
              >
                <Icon />
              </a>
            </span>
          );
        })}
      </div>
      {social.showResume && (
        <>
          <a
            className="resume-button"
            href={safeHref(social.resume)}
            target="_blank"
            rel="noopener noreferrer"
            title={
              social.resumeUpdated
                ? `CV / Resume · Updated ${social.resumeUpdated}`
                : "CV / Resume"
            }
          >
            <HoverLinks text="RESUME" />
            <span>
              <TbNotes />
            </span>
          </a>
          {!isMobileInline && social.resumeUpdated && (
            <span className="resume-updated">
              Updated {social.resumeUpdated}
            </span>
          )}
        </>
      )}
    </div>
  );
};

export default SocialIcons;