import { Navigate } from "react-router-dom";
import { useUser } from "@/provider/UserProvider";
import { homePage } from "@/lib/home";
import Insights from "@/pages/admin/insights/Insights";
import MySales from "./MySales";

const Home = () => {
  const { user } = useUser();
  switch (homePage(user?.type)) {
    case "owner":
      return <Insights />;
    case "reseller":
      return <MySales />;
    case "editor":
      return <Navigate to="/content-tickets" replace />;
    case "none":
      return <p className="pt-10 text-gray-600">There is no dashboard for this account.</p>;
  }
};

export default Home;
