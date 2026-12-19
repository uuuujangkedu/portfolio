import { useContent } from "../context/ContentProvider";

// Static portrait that replaces the old WebGL character: one image request,
// no main-thread rendering loop, so the hero stays smooth on every device.
const HeroPhoto = () => {
  const { heroPhoto, photo, firstName, lastName } = useContent().landing;
  const src = heroPhoto?.trim() || photo?.trim();
  if (!src) return null;

  return (
    <div className="hero-photo">
      <div className="hero-photo-glow" aria-hidden="true" />
      <div className="hero-photo-frame">
        <img
          src={src}
          alt={`Portrait of ${firstName} ${lastName}`}
          fetchPriority="high"
          decoding="async"
          draggable={false}
        />
      </div>
    </div>
  );
};

export default HeroPhoto;
