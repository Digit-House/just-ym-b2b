import { ChevronLeft } from "lucide-react";
import React from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

type Props = {
  route: string;
  title: string;
  preserveParams?: boolean;
  /** Go back in history when the app has any (keeps the list's filters); else follow the fixed route. */
  popHistory?: boolean;
};

const BackBtn = ({ route, title, preserveParams = false, popHistory = false }: Props) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { key } = useLocation();

  // Construct the destination URL with preserved parameters if needed
  const destinationUrl = preserveParams ? `${route}?${searchParams.toString()}` : route;

  return (
    <Link
      to={destinationUrl}
      onClick={(e) => {
        if (!popHistory || key === "default") return;
        e.preventDefault();
        navigate(-1);
      }}
      className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 transition-colors mb-6 text-sm font-bold group"
    >
      <ChevronLeft
        size={18}
        className="group-hover:-translate-x-1 transition-transform"
      />{" "}
      {title}
    </Link>
  );
};

export default BackBtn;
