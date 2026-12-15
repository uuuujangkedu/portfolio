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
          <img src={image} alt={alt} loading="lazy" />
        </a>
      ) : (
        <div className="work-image-in">
          <img src={image} alt={alt} loading="lazy" />
        </div>
      )}
    </div>
  );
};

export default WorkImage;
