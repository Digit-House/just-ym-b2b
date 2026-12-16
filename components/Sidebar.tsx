import { useResize } from "@/hooks/useResizer";
import { useUser } from "@/provider/UserProvider";
import useAuthStore from "@/store/useAuthStore";
import { useSidebarStore } from "@/store/useSidebarStore";
import { NAV_CONFIG, NavItem } from "@/types/navitem.type";
import { USER_TYPE } from "@/types/role.type";
import { ChevronDown, ChevronUp, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { logoutSession } from "@/graphql/session";
import { useReviewCount } from "@/hooks/useReviewCount";
import { useManualConfirmCount } from "@/hooks/useManualConfirmCount";
import { useLowCreditHoldCount } from "@/hooks/useLowCreditHoldCount";
import { useSupplierAttentionCount } from "@/hooks/useSupplierAttentionCount";

const Sidebar = () => {
  const location = useLocation();
  const { user } = useUser();
  const navigate = useNavigate();
  const { setToken } = useAuthStore();
  const { isOpen, toggleSidebar } = useSidebarStore();
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);
  const isDesktop = useResize();
  // Below the overlay breakpoint (useResize, 1024px) the sidebar must not stay open after a live resize or a navigation.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    // Close only on a crossing into mobile width: plain mobile resizes (address bar, keyboard) must not close it.
    let wasMobile = false;
    const close = () => {
      if (mq.matches && !wasMobile && useSidebarStore.getState().isOpen) toggleSidebar();
      wasMobile = mq.matches;
    };
    close();
    mq.addEventListener("change", close);
    window.addEventListener("resize", close); // fallback: same event useResize uses, in case "change" is not delivered
    return () => {
      mq.removeEventListener("change", close);
      window.removeEventListener("resize", close);
    };
  }, [toggleSidebar]);
  // isDesktop is the state that renders the overlay; closing on its flip keeps store and layout in step.
  useEffect(() => {
    if (!isDesktop && useSidebarStore.getState().isOpen) toggleSidebar();
  }, [isDesktop, toggleSidebar]);
  const TYPE = user?.type as USER_TYPE;
  const counts = useReviewCount(TYPE === "OWNER" || TYPE === "CONTENT_EDITOR");
  const manualConfirmCount = useManualConfirmCount(TYPE === "OWNER");
  const lowCreditHoldCount = useLowCreditHoldCount(TYPE === "OWNER");
  const attentionCount = useSupplierAttentionCount(TYPE === "OWNER");
  const isTicketsItem = (path?: string) => path === "/tickets" || path === "/content-tickets";

  const isActive = (path: string) => {
    // The held-bookings page has its own item, so it must not light up My Bookings too.
    if (path === "/bookings" && location.pathname.startsWith("/bookings/held")) return false;
    const active =
      location.pathname === path ||
      (path === "/" && location.pathname === "") ||
      (path !== "/" && location.pathname.startsWith(path));

    return active;
  };

  // path === "/"
  //   ? location.pathname === "/"
  //   : location.pathname.startsWith(path);

  const navItemClass = (path: string) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg text-md transition-colors ${
      isActive(path)
        ? "text-indigo-600 bg-indigo-50 font-medium"
        : "text-gray-600 hover:bg-gray-100"
    }`;

  const subNavItemClass = (path: string) =>
    `block pl-12 pr-4 py-2 text-sm ${
      isActive(path)
        ? "text-indigo-600 font-medium"
        : "text-gray-500 hover:text-gray-800"
    }`;

  const canShow = (roles: NavItem["types"]) =>
    roles === "ALL" ? TYPE !== "CONTENT_EDITOR" : roles.includes(TYPE);

  return (
    <>
      {/* Overlay — only on mobile when sidebar is open */}
      {isOpen && !isDesktop && (
        <div
          className="fixed inset-0 z-30 bg-black/30"
          onClick={toggleSidebar}
        />
      )}

      <aside
        className={`
          h-screen bg-white border-r flex flex-col z-40 top-0 left-0 w-64
          transition-transform duration-300 ease-in-out
          ${isDesktop ? "fixed" : "fixed"}
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* LOGO */}
        <div className="px-4 py-5 flex items-center justify-center border-b">
          <img
            src="/img/logo.png"
            alt="Logo"
            className="w-14 h-14 object-contain"
          />
        </div>

        {/* NAV */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-hide">
          {NAV_CONFIG.map((item) => {
            if (!canShow(item.types)) return null;

            if (item.children) {
              return (
                <div key={item.label}>
                  <button
                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-100 transition-all duration-200"
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={20} />
                      <span>{item.label}</span>
                    </div>
                    {isSettingsOpen ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </button>

                  {isSettingsOpen &&
                    item.children.map(
                      (sub) =>
                        canShow(sub.types) && (
                          <NavLink
                            key={sub.path}
                            to={sub.path!}
                            className={subNavItemClass(sub.path!)}
                          >
                            {sub.label}
                          </NavLink>
                        ),
                    )}
                </div>
              );
            }

            const countable = isTicketsItem(item.path) && (TYPE === "OWNER" || TYPE === "CONTENT_EDITOR");
            const rows = [
              { label: "In review", status: "READY_FOR_REVIEW", n: counts.readyForReview, cls: "bg-blue-100 text-blue-800" },
              { label: "Sent back", status: "SENT_BACK", n: counts.sentBack, cls: "bg-amber-100 text-amber-800" },
              { label: "In progress", status: "IN_PROGRESS", n: counts.inProgress, cls: "bg-gray-200 text-gray-700" },
            ];
            const query = new URLSearchParams(location.search);
            const currentReview = query.get("review");
            const attentionOn = isActive(item.path!) && query.get("attention") === "1" && TYPE === "OWNER";
            // Counts sit inside the Tickets container: the container carries the background, the link row only hover.
            return (
              <div
                key={item.path}
                className={countable && isActive(item.path!) ? "rounded-lg bg-indigo-50" : "rounded-lg"}
              >
                <NavLink
                  to={item.path!}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
                    isActive(item.path!)
                      ? `text-indigo-600 font-medium ${countable ? "" : "bg-indigo-50"}`
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <item.icon size={20} />
                  <span>{item.label}</span>
                </NavLink>
                {item.path === "/bookings" && TYPE === "OWNER" && manualConfirmCount > 0 && (
                  <NavLink
                    to="/bookings?confirm=1"
                    title="This product needs you to confirm the booking with the supplier by hand."
                    aria-label={`Needs confirmation, ${manualConfirmCount} ${manualConfirmCount === 1 ? "booking" : "bookings"}`}
                    className="ml-10 mb-2 mr-2 flex min-h-11 items-center justify-between rounded-md px-2 py-1 text-sm text-gray-600 hover:bg-gray-100 lg:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
                  >
                    <span>Needs confirmation</span>
                    <span className="min-w-[1.5rem] rounded-full bg-amber-100 px-2 py-0.5 text-center text-xs font-semibold text-amber-800">
                      {manualConfirmCount}
                    </span>
                  </NavLink>
                )}
                {item.path === "/bookings" && TYPE === "OWNER" && (
                  <NavLink
                    to="/bookings/held"
                    aria-label={`Held bookings, ${lowCreditHoldCount} ${lowCreditHoldCount === 1 ? "booking" : "bookings"}`}
                    title="Paid bookings not sent to the supplier because supplier credit was low."
                    className={({ isActive: on }) =>
                      `ml-10 mb-2 mr-2 flex min-h-11 items-center justify-between rounded-md px-2 py-1 text-sm lg:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
                        on ? "bg-indigo-100 font-semibold text-indigo-700" : "text-gray-600 hover:bg-gray-100"
                      }`
                    }
                  >
                    <span>Held bookings</span>
                    <span
                      className={`min-w-[1.5rem] rounded-full px-2 py-0.5 text-center text-xs font-semibold ${
                        lowCreditHoldCount > 0 ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {lowCreditHoldCount}
                    </span>
                  </NavLink>
                )}
                {countable && (
                  <div className="space-y-0.5 pb-2 pr-2">
                    {item.path === "/tickets" && TYPE === "OWNER" && attentionCount > 0 && (
                      <NavLink
                        to="/tickets?attention=1"
                        aria-label={`Needs attention, ${attentionCount} ${attentionCount === 1 ? "ticket" : "tickets"}`}
                        className={`ml-10 flex min-h-11 items-center justify-between rounded-md px-2 py-1 text-sm hover:bg-indigo-100/70 lg:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
                          attentionOn ? "bg-indigo-100 font-semibold text-indigo-700" : "text-gray-600"
                        }`}
                      >
                        <span>Needs attention</span>
                        <span className="min-w-[1.5rem] rounded-full bg-red-600 px-2 py-0.5 text-center text-xs font-semibold text-white">
                          {attentionCount}
                        </span>
                      </NavLink>
                    )}
                    {rows.map((x) => {
                      const on = isActive(item.path!) && !attentionOn && currentReview === x.status;
                      return (
                        <NavLink
                          key={x.status}
                          to={`${item.path}?review=${x.status}`}
                          aria-label={`${x.label}, ${x.n} ${x.n === 1 ? "ticket" : "tickets"}`}
                          className={`ml-10 flex min-h-11 items-center justify-between rounded-md px-2 py-1 text-sm hover:bg-indigo-100/70 lg:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
                            on ? "bg-indigo-100 font-semibold text-indigo-700" : "text-gray-600"
                          }`}
                        >
                          <span>{x.label}</span>
                          <span
                            className={`min-w-[1.5rem] rounded-full px-2 py-0.5 text-center text-xs font-semibold ${
                              x.n > 0 ? x.cls : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {x.n}
                          </span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* LOGOUT */}
        <div className="p-4 border-t">
          <button
            onClick={async () => {
              // revoke the server-side session; still sign out locally if the call fails
              await logoutSession().catch(() => {});
              setToken("");
              navigate("/login");
            }}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 transition-all duration-200"
          >
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
