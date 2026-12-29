import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { UserProvider } from "./provider/UserProvider";
import { StepUpProvider } from "@/provider/StepUpProvider";
import { useEffect } from "react";

import AuthLayout from "./layouts/AuthLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

import Login from "./pages/auth/Login";
import Reports from "./pages/web/Reports";
import KYCWizard from "./pages/web/KYCWizard";
import UserTickets from "./pages/web/ticket/Tickets";
import Hotels from "./pages/web/hotel/Hotels";
import HotelDetail from "./pages/web/hotel/detail/HotelDetail";
import HotelBooking from "./pages/web/hotel/booking/HotelBooking";
import HotelCheckout from "./pages/web/hotel/checkout/HotelCheckout";
import HotelBookingConfirmation from "./pages/web/hotel/checkout/HotelBookingConfirmation";
import Settings from "./pages/web/Settings";
import TicketDetailPage from "./pages/web/ticket/detail/TicketDetail";
import Bookings from "./pages/web/booking/Bookings";
import HeldBookings from "./pages/web/booking/HeldBookings";
import BookingDetail from "./pages/web/booking/detail/BookingDetail";
import HotelBookingDetail from "./pages/web/booking/hotelDetail/HotelBookingDetail";
import UsersManagement from "./pages/web/user/Users";
import Cart from "./pages/web/cart/Cart";
import Countries from "./pages/admin/countries/Countries";
import Cities from "./pages/admin/cities/Cities";
import Categories from "./pages/admin/categories/Categories";
import Wallet from "./pages/web/wallet/Wallet";
import Topup from "./pages/web/wallet/topup/Topup";
import TopUp from "./pages/admin/topUp/TopUp";
import Resellers from "./pages/admin/reseller/Resellers";
import Roles from "./pages/admin/role/Roles";
import PaymentMethods from "./pages/admin/paymentMethods/PaymentMethods";
import ContentTickets from "./pages/content/ContentTickets";
import ContentTicketEdit from "./pages/content/ContentTicketEdit";
import AuditLog from "./pages/admin/audit/AuditLog";
import AdminTicketEdit from "./pages/admin/tickets/edit/[id]/TicketEdit";
import TicketSaveDiff from "./pages/admin/tickets/edit/[id]/TicketSaveDiff";
import UserInfoPage from "./pages/web/ticket/userInfo/UserInfo";
import CurrencyRate from "./pages/admin/currencyRate/CurrencyRate";
import PushNotification from "./pages/admin/pushNotification/PushNotification";
import HotelMarkup from "./pages/admin/hotelMarkup/HotelMarkup";
import BookingSettings from "./pages/admin/bookingSettings/BookingSettings";
import BookingSecurity from "./pages/admin/bookingSecurity/BookingSecurity";
import Insights from "./pages/admin/insights/Insights";
import PaymentReview from "./pages/admin/paymentReview/PaymentReview";
import Checkout from "./pages/web/cart/checkout/Checkout";
import Preview from "./pages/web/cart/preview/Preview";
import Vouchers from "./pages/admin/vouchers/Vouchers";
import CreateVoucher from "./pages/admin/vouchers/create/CreateVoucher";
import EditVoucher from "./pages/admin/vouchers/edit/EditPage";
import ErrorPage from "./pages/web/ErrorPage";
import { shouldRedirectToErrorPage, setErrorRedirected } from "@/util/errorHandler";
import Transactions from "./pages/admin/transactions/Transactions";

// Error Redirect Component - checks if we should redirect to error page
const ErrorRedirectHandler = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Only check for redirect if we're not already on the error page
    if (location.pathname !== "/error" && shouldRedirectToErrorPage()) {
      setErrorRedirected();
      navigate("/error", { replace: true });
    }
  }, [location.pathname, navigate]);

  return null;
};

const App = () => {
  return (
    <UserProvider>
      <Router>
        <StepUpProvider>
        <ErrorRedirectHandler />
        <Routes>
          {/* 🔓 Public */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
          </Route>

          {/* 🔐 Protected */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<Reports />} />
              <Route path="tickets" element={<UserTickets />} />
              <Route path="tickets/:id" element={<TicketDetailPage />} />
              <Route path="tickets/user-info" element={<UserInfoPage />} />
              <Route path="hotels" element={<Hotels />} />
              <Route path="hotels/:id" element={<HotelDetail />} />
              <Route path="hotels/:id/booking" element={<HotelBooking />} />
              <Route path="hotels/:id/checkout" element={<HotelCheckout />} />
              <Route
                path="hotels/booking/confirmation/:id"
                element={<HotelBookingConfirmation />}
              />
              <Route path="bookings" element={<Bookings />} />
              <Route path="bookings/held" element={<HeldBookings />} />
              <Route path="users" element={<UsersManagement />} />
              <Route path="bookings/:id" element={<BookingDetail />} />
              <Route
                path="bookings/hotel/:id"
                element={<HotelBookingDetail />}
              />
              <Route path="cart" element={<Cart />} />
              <Route path="cart/checkout" element={<Checkout />} />
              <Route path="cart/preview/:id" element={<Preview />} />
              <Route path="wallet" element={<Wallet />} />
              <Route path="wallet/topup" element={<Topup />} />

              <Route path="settings">
                <Route index element={<Navigate to="general" replace />} />
                <Route path="general" element={<Settings />} />
                <Route path="kyc" element={<KYCWizard />} />
              </Route>

              {/* ADMIN Routes */}
              <Route path="countries" element={<Countries />} />
              <Route path="cities" element={<Cities />} />
              <Route path="categories" element={<Categories />} />
              <Route path="topup" element={<TopUp />} />
              <Route path="resellers" element={<Resellers />} />
              <Route path="transactions" element={<Transactions />} />
              <Route path="roles" element={<Roles />} />
              <Route path="paymentMethods" element={<PaymentMethods />} />
              <Route path="currencyRate" element={<CurrencyRate />} />
              <Route path="hotelMarkup" element={<HotelMarkup />} />
              <Route path="bookingSettings" element={<BookingSettings />} />
              <Route path="bookingSecurity" element={<BookingSecurity />} />
              <Route path="insights" element={<Insights />} />
              <Route path="paymentReview" element={<PaymentReview />} />
              <Route path="pushNotification" element={<PushNotification />} />
             
              <Route path="vouchers" element={<Vouchers />} />
              <Route path="admin-vouchers/create" element={<CreateVoucher />} />
              <Route path="admin-vouchers/:id" element={<EditVoucher />} />
              <Route path="content-tickets" element={<ContentTickets />} />
              <Route path="content-tickets/:id" element={<ContentTicketEdit />} />
              <Route path="audit-log" element={<AuditLog />} />
              <Route
                path="admin-tickets/edit/:id"
                element={<AdminTicketEdit />}
              />
              <Route
                path="admin-tickets/edit/:id/save/:saveId"
                element={<TicketSaveDiff />}
              />
            </Route>
          </Route>

          {/* Error Route */}
          <Route path="/error" element={<ErrorPage />} />

          {/* fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </StepUpProvider>
      </Router>
    </UserProvider>
  );
};

export default App;
