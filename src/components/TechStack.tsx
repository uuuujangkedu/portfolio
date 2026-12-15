import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useContent } from "../context/ContentProvider";

const TechStackCanvas = lazy(() => import("./TechStackCanvas"));

const TechStack = () => {
  const { techStack } = useContent();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [shouldMount, setShouldMount] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(
    typeof document === "undefined" ? true : !document.hidden
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldMount(true);
      setIsVisible(true);
      return;
    }

    // Mount the 3D physics canvas only when the user scrolls near this section,
    // keeping initial page load free of Rapier WASM + R3F + second WebGL context.
    const mountObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMount(true);
          mountObserver.disconnect();
        }
      },
      { rootMargin: "350px 0px" }
    );

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { rootMargin: "100px 0px" }
    );

    mountObserver.observe(el);
    visibilityObserver.observe(el);

    const onVisibilityChange = () => setIsPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      mountObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const isActive = isVisible && isPageVisible;

  return (
    <div className="techstack" ref={sectionRef}>
      <h2> {techStack.title}</h2>
      {shouldMount && (
        <Suspense fallback={null}>
          <TechStackCanvas images={techStack.images} isActive={isActive} />
        </Suspense>
      )}
    </div>
  );
};

export default TechStack;
