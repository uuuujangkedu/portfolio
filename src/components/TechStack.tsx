import { useContent } from "../context/ContentProvider";

const LABELS: Record<string, string> = {
  react: "React",
  next: "Next.js",
  node: "Node.js",
  express: "Express",
  mongo: "MongoDB",
  mysql: "MySQL",
  typescript: "TypeScript",
  javascript: "JavaScript",
};

const labelFor = (src: string) => {
  const name = (src.split("/").pop() ?? "")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/\d+$/, "")
    .toLowerCase();
  return LABELS[name] ?? name.charAt(0).toUpperCase() + name.slice(1);
};

const TechStack = () => {
  const { techStack } = useContent();
  if (!techStack.images?.length) return null;

  return (
    <section className="techstack" aria-labelledby="techstack-title">
      <h2 id="techstack-title">{techStack.title}</h2>
      <ul className="techstack-grid">
        {techStack.images.map((src) => (
          <li className="techstack-item" key={src}>
            <img
              src={src}
              alt=""
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
            />
            <span>{labelFor(src)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default TechStack;
