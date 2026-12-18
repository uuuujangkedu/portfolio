import { SplitText } from "gsap/SplitText";
import gsap from "gsap";
import { smoother } from "../Navbar";

export function initialFX() {
  document.body.style.overflowY = "auto";
  smoother?.paused(false);
  const mainEl = document.getElementsByTagName("main")[0];
  if (mainEl) mainEl.classList.add("main-active");

  const navFade = document.querySelector(".nav-fade") as HTMLElement | null;
  if (navFade) navFade.style.opacity = "1";

  const TextProps = {
    type: "chars,words,lines",
    linesClass: "split-h2",
    wordsClass: "split-word",
    aria: "none",
  } as SplitText.Vars;

  const createCleanSplit = (selector: string) => {
    const split = new SplitText(selector, TextProps);
    document.querySelectorAll(selector).forEach((el) => {
      el.removeAttribute("aria-label");
      el.querySelectorAll("[aria-hidden='true']").forEach((child) => {
        child.removeAttribute("aria-hidden");
      });
    });
    return split;
  };

  var landingText2 = createCleanSplit(".landing-h2-info");
  var landingText3 = createCleanSplit(".landing-h2-info-1");
  var landingText4 = createCleanSplit(".landing-h2-1");
  var landingText5 = createCleanSplit(".landing-h2-2");

  // Keep secondary rotating words hidden until LoopText animates them in.
  gsap.set([landingText3.chars, landingText5.chars], { opacity: 0, y: 80 });

  LoopText(landingText2, landingText3);
  LoopText(landingText4, landingText5);
}

function LoopText(Text1: SplitText, Text2: SplitText) {
  var tl = gsap.timeline({ repeat: -1, repeatDelay: 1 });
  const delay = 4;
  const delay2 = delay * 2 + 1;

  tl.fromTo(
    Text2.chars,
    { opacity: 0, y: 80 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power3.inOut",
      y: 0,
      stagger: 0.1,
      delay: delay,
    },
    0
  )
    .fromTo(
      Text1.chars,
      { y: 80 },
      {
        duration: 1.2,
        ease: "power3.inOut",
        y: 0,
        stagger: 0.1,
        delay: delay2,
      },
      1
    )
    .fromTo(
      Text1.chars,
      { y: 0 },
      {
        y: -80,
        duration: 1.2,
        ease: "power3.inOut",
        stagger: 0.1,
        delay: delay,
      },
      0
    )
    .to(
      Text2.chars,
      {
        y: -80,
        duration: 1.2,
        ease: "power3.inOut",
        stagger: 0.1,
        delay: delay2,
      },
      1
    );
}
