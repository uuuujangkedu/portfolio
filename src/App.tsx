import { lazy, Suspense, useEffect, useState } from "react";
import "./App.css";
import MainContainer from "./components/MainContainer";
import { LoadingProvider } from "./context/LoadingProvider";

const CharacterModel = lazy(() => import("./components/Character"));

const DISABLE_3D = false;

const App = () => {
  const [mount3D, setMount3D] = useState(false);

  useEffect(() => {
    if (DISABLE_3D) return;
    let active = true;
    const trigger = () => {
      if (active) setMount3D(true);
    };
    const events = ["pointermove", "pointerdown", "scroll", "touchstart", "keydown"] as const;
    events.forEach((ev) => window.addEventListener(ev, trigger, { once: true, passive: true }));
    const timer = window.setTimeout(trigger, 3500);
    return () => {
      active = false;
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, trigger));
    };
  }, []);

  return (
    <LoadingProvider>
      <MainContainer>
        {!DISABLE_3D && mount3D && (
          <Suspense fallback={null}>
            <CharacterModel />
          </Suspense>
        )}
      </MainContainer>
    </LoadingProvider>
  );
};

export default App;
