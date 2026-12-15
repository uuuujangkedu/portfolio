import { useEffect, useRef } from "react";
import "./styles/Cursor.css";
import gsap from "gsap";

const Cursor = () => {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let hover = false;
    let rafId = 0;
    const mousePos = { x: 0, y: 0 };
    const cursorPos = { x: 0, y: 0 };

    const loop = () => {
      rafId = 0;
      if (hover) return;

      const dx = mousePos.x - cursorPos.x;
      const dy = mousePos.y - cursorPos.y;
      cursorPos.x += dx / 6;
      cursorPos.y += dy / 6;
      cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)`;

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const scheduleLoop = () => {
      if (!rafId && !hover) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      mousePos.x = e.clientX;
      mousePos.y = e.clientY;
      scheduleLoop();
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });

    const cursorTargets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-cursor]")
    );
    const cleanups: Array<() => void> = [];

    cursorTargets.forEach((element) => {
      const onOver = (e: MouseEvent) => {
        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();

        if (element.dataset.cursor === "icons") {
          cursor.classList.add("cursor-icons");
          hover = true;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          gsap.to(cursor, { x: rect.left, y: rect.top, duration: 0.1 });
          cursor.style.setProperty("--cursorH", `${rect.height}px`);
        }
        if (element.dataset.cursor === "disable") {
          cursor.classList.add("cursor-disable");
        }
      };

      const onOut = () => {
        cursor.classList.remove("cursor-disable", "cursor-icons");
        hover = false;
        scheduleLoop();
      };

      element.addEventListener("mouseover", onOver);
      element.addEventListener("mouseout", onOut);
      cleanups.push(() => {
        element.removeEventListener("mouseover", onOver);
        element.removeEventListener("mouseout", onOut);
      });
    });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("mousemove", onMouseMove);
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return <div className="cursor-main" ref={cursorRef}></div>;
};

export default Cursor;
