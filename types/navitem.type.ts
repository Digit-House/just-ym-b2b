import {
  Atom,
  BarChart3,
  Building2,
  ChartBarStacked,
  CreditCard,
  Currency,
  DollarSign,
  FileText,
  HatGlasses,
  History,
  Home,
  Bell,
  Hotel,
  LayoutGrid,
  Percent,
  ShieldAlert,
  ClipboardCheck,
  Settings,
  Ticket,
  TrendingUp,
  UserPlus,
  UserRoundCog,
  Users2,
  Wallet,
} from "lucide-react";
import { USER_TYPE } from "./role.type";

export type NavItem = {
  label: string;
  path?: string;
  icon?: any;
  types: USER_TYPE[] | "ALL";
  children?: NavItem[];
};

export const NAV_CONFIG: NavItem[] = [
  {
    label: "Dashboard",
    path: "/",
    icon: BarChart3,
    types: "ALL",
  },
  {
    label: "Insights",
    path: "/insights",
    icon: TrendingUp,
    types: ["OWNER"],
  },
  {
    label: "Categories",
    path: "/categories",
    icon: ChartBarStacked,
    types: ["OWNER"],
  },
  {
    label: "Countries",
    path: "/countries",
    icon: Atom,
    types: ["OWNER", "CONTENT_EDITOR"],
  },
  {
    label: "Cities",
    path: "/cities",
    icon: Building2,
    types: ["OWNER", "CONTENT_EDITOR"],
  },
  {
    label: "Tickets",
    path: "/tickets",
    icon: Ticket,
    types: "ALL",
  },
  {
    label: "Tickets",
    path: "/content-tickets",
    icon: Ticket,
    types: ["CONTENT_EDITOR"],
  },
  {
    label: "Hotels",
    path: "/hotels",
    icon: Hotel,
    types: "ALL",
  },
  {
    label: "My Bookings",
    path: "/bookings",
    icon: FileText,
    types: "ALL",
  },
   {
    label: "Transactions",
    path: "/transactions",
    icon: DollarSign,
    types: ["OWNER"],
  },
  {
    label: "Vouchers",
    path: "/vouchers",
    icon: Ticket,
    types: ["OWNER"],
  },
  {
    label: "Wallet",
    path: "/wallet",
    icon: Wallet,
    types: ["RESELLER"],
  },
  {
    label: "Currency Rate",
    path: "/currencyRate",
    icon: Currency,
    types: ["OWNER"],
  },
  {
    label: "Push Notifications",
    path: "/pushNotification",
    icon: Bell,
    types: ["OWNER"],
  },
  {
    label: "Hotel Markup",
    path: "/hotelMarkup",
    icon: Percent,
    types: ["OWNER"],
  },
  {
    label: "Booking Settings",
    path: "/bookingSettings",
    icon: Settings,
    types: ["OWNER"],
  },
  {
    label: "Booking security",
    path: "/bookingSecurity",
    icon: ShieldAlert,
    types: ["OWNER"],
  },
  {
    label: "Payment review",
    path: "/paymentReview",
    icon: ClipboardCheck,
    types: ["OWNER"],
  },
  {
    label: "Resellers",
    path: "/resellers",
    icon: UserPlus,
    types: ["OWNER"],
  },
  {
    label: "Topup",
    path: "/topup",
    icon: DollarSign,
    types: ["OWNER"],
  },
  {
    label: "Payment",
    path: "/paymentMethods",
    icon: CreditCard,
    types: ["OWNER"],
  },
  {
    label: "Roles",
    path: "/roles",
    icon: UserRoundCog,
    types: ["OWNER"],
  },
  {
    label: "Users Management",
    path: "/users",
    icon: Users2,
    types: "ALL",
  },
  {
    label: "Audit log",
    path: "/audit-log",
    icon: History,
    types: ["OWNER"],
  },
  {
    label: "Setting",
    path: "/settings/general",
    icon: Settings,
    types: ["OWNER", "RESELLER", "CONTENT_EDITOR"],
  },
];
