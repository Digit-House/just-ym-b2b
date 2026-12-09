import ChangeCard from "./ChangeCard";
import { useChangeReview } from "./context";

/** H1: the old-vs-new thumbnail cards of the cover image and gallery, drawn above their upload controls on the Media tab. */
const ImageChangeCards = ({ ids }: { ids: string[] }) => {
  const review = useChangeReview();
  const items = ids.map((id) => review?.find(id)).filter((x): x is NonNullable<typeof x> => !!x);
  if (!items.length) return null;
  return (
    <div className="space-y-4">
      {items.map((it) => (
        <ChangeCard key={it.id} item={it} />
      ))}
    </div>
  );
};

export default ImageChangeCards;
