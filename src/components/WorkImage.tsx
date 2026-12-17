import { MdArrowOutward } from "react-icons/md";
import { safeHref } from "../lib/safeUrl";

interface Props {
  image: string;
  alt?: string;
  link?: string;
}

const WorkImage = ({ image, alt, link }: Props) => {
  const href = safeHref(link);

  return (
    <div className="work-image">
      {href ? (
        <a
          className="work-image-in"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="disable"
        >
          <div className="work-link">
            <MdArrowOutward />
          </div>
          <img
            src={image}
            alt={alt || "Project preview"}
            width={1024}
            height={640}
            loading="lazy"
            decoding="async"
          />
        </a>
      ) : (
        <div className="work-image-in">
          <img
            src={image}
            alt={alt || "Project preview"}
            width={1024}
            height={640}
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
    </div>
  );
};

export default WorkImage;
