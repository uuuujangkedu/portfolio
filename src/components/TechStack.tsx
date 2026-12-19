import type { ComponentType } from "react";
import {
  SiExpress,
  SiJavascript,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNodedotjs,
  SiReact,
  SiTypescript,
} from "react-icons/si";
import { useContent } from "../context/ContentProvider";

const BUILTIN_ICONS: Record<
  string,
  { label: string; Icon: ComponentType<{ className?: string }>; color: string }
> = {
  react2: { label: "React", Icon: SiReact, color: "#61dafb" },
  next2: { label: "Next.js", Icon: SiNextdotjs, color: "#ffffff" },
  node2: { label: "Node.js", Icon: SiNodedotjs, color: "#5fa04e" },
  express: { label: "Express", Icon: SiExpress, color: "#eae5ec" },
  mongo: { label: "MongoDB", Icon: SiMongodb, color: "#47a248" },
  mysql: { label: "MySQL", Icon: SiMysql, color: "#4479a1" },
  typescript: { label: "TypeScript", Icon: SiTypescript, color: "#3178c6" },
  javascript: { label: "JavaScript", Icon: SiJavascript, color: "#f7df1e" },
};

const keyFor = (src: string) =>
  (src.split("/").pop() ?? "").replace(/\.[a-z0-9]+$/i, "").toLowerCase();

const TechStack = () => {
  const { techStack } = useContent();
  if (!techStack.images?.length) return null;

  return (
    <section className="techstack" aria-labelledby="techstack-title">
      <h2 id="techstack-title">{techStack.title}</h2>
      <ul className="techstack-grid">
        {techStack.images.map((src) => {
          const key = keyFor(src);
          const builtin = src.startsWith("/images/") ? BUILTIN_ICONS[key] : undefined;
          const label =
            builtin?.label ??
            key.replace(/\d+$/, "").replace(/^./, (c) => c.toUpperCase());

          return (
            <li className="techstack-item" key={src}>
              {builtin ? (
                <span
                  className="techstack-icon"
                  style={{ color: builtin.color }}
                  aria-hidden="true"
                >
                  <builtin.Icon />
                </span>
              ) : (
                <img
                  src={src}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  decoding="async"
                />
              )}
              <span>{label}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default TechStack;
