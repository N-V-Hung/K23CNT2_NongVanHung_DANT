
import React from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import SearchPage from "./pages/Search";
import Devices from "./pages/Devices";
import Categories from "./pages/Categories";
import UsersPage from "./pages/Users";
import Rentals from "./pages/Rentals";
import Maintenance from "./pages/Maintenance";
import Payments from "./pages/Payments";
import Notifications from "./pages/Notifications";
import Cart from "./pages/customer/Cart";
import Orders from "./pages/customer/Orders.js";
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerPayments from "./pages/customer/CustomerPayments";

// CUSTOMER
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import EquipmentList from "./pages/customer/EquipmentList";

// ================================
// PROTECTED ROUTE
// ================================
function ProtectedRoute({ children, allowedRoles }) {
  const token = sessionStorage.getItem("token");

  let user = {};

  try {
    user = JSON.parse(sessionStorage.getItem("user") || "{}");
  } catch (error) {
    user = {};
  }

  // Chưa đăng nhập
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Kiểm tra quyền
  const role = (user.role || "").toLowerCase();

  if (
    allowedRoles &&
    !allowedRoles.map(r => r.toLowerCase()).includes(role)
  ) {
    // Điều hướng theo quyền người dùng
    if (role === "customer") {
      return <Navigate to="/customer/equipment" replace />;
    }

    return <Navigate to="/login" replace />;
  }

  return children;
}

// ================================
// APP
// ================================
function App() {

  console.log("KIỂM TRA COMPONENT:");
  console.log("Login:", Login);
  console.log("Register:", Register);
  console.log("Dashboard:", Dashboard);
  console.log("SearchPage:", SearchPage);
  console.log("Devices:", Devices);
  console.log("Categories:", Categories);
  console.log("UsersPage:", UsersPage);
  console.log("Rentals:", Rentals);
  console.log("Maintenance:", Maintenance);
  console.log("Cart:", Cart);
  console.log("Orders:", Orders);
  console.log("CustomerDashboard:", CustomerDashboard);
  console.log("EquipmentList:", EquipmentList);
  console.log("Orders:", Orders);
  console.log("Kiểu Orders:", typeof Orders);

  return (
    <BrowserRouter>
      <Routes>

        {/* LOGIN */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* REGISTER */}
        <Route
          path="/register"
          element={<Register />}
        />

        {/* =====================
            ADMIN / MANAGER
        ====================== */}

        {/* TRANG CHỦ QUẢN TRỊ (ADMIN / MANAGER) */}
        <Route
          path="/home"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "manager"]}
            >
              <Home />
            </ProtectedRoute>
          }
        />

        {/* DASHBOARD */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "manager"]}
            >
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* SEARCH */}
        <Route
          path="/search"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "manager", "staff"]}
            >
              <SearchPage />
            </ProtectedRoute>
          }
        />

        {/* DEVICES */}
        <Route
          path="/devices"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "manager"]}
            >
              <Devices />
            </ProtectedRoute>
          }
        />

        {/* CATEGORIES */}
        <Route
          path="/categories"
          element={
            <ProtectedRoute
              allowedRoles={["admin"]}
            >
              <Categories />
            </ProtectedRoute>
          }
        />

        {/* USERS */}
        <Route
          path="/users"
          element={
            <ProtectedRoute
              allowedRoles={["admin"]}
            >
              <UsersPage />
            </ProtectedRoute>
          }
        />

        {/* QUẢN LÝ PHÂN CÔNG */}
        <Route
          path="/rentals"
          element={
            <ProtectedRoute
              allowedRoles={["manager"]}
            >
              <Rentals />
            </ProtectedRoute>
          }
        />

        {/* QUẢN LÝ BẢO TRÌ */}
        <Route
          path="/maintenance"
          element={
            <ProtectedRoute
              allowedRoles={["manager"]}
            >
              <Maintenance />
            </ProtectedRoute>
          }
        />

        {/* QUẢN LÝ THANH TOÁN */}
        <Route
          path="/payments"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "manager"]}
            >
              <Payments />
            </ProtectedRoute>
          }
        />

        {/* THÔNG BÁO (ADMIN / MANAGER) */}
        <Route
          path="/notifications"
          element={
            <ProtectedRoute
              allowedRoles={["admin", "manager"]}
            >
              <Notifications />
            </ProtectedRoute>
          }
        />

        {/* =====================
            CUSTOMER
        ====================== */}

        {/* CUSTOMER DASHBOARD */}
        <Route
          path="/customer/dashboard"
          element={
            <ProtectedRoute
              allowedRoles={["customer"]}
            >
              <CustomerDashboard />
            </ProtectedRoute>
          }
        />

        {/* CUSTOMER EQUIPMENT */}
        <Route
          path="/customer/equipment"
          element={
            <ProtectedRoute
              allowedRoles={["customer"]}
            >
              <EquipmentList />
            </ProtectedRoute>
          }
        />

        {/* CUSTOMER DEFAULT */}
        <Route
          path="/customer"
          element={
            <Navigate to="/customer/dashboard" replace />
          }
        />

        {/* TRANG MẶC ĐỊNH */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* ROUTE KHÔNG TỒN TẠI */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
        {/* GIỎ HÀNG */}
        <Route
          path="/customer/cart"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <Cart />
            </ProtectedRoute>
          }
        />

        {/* ĐƠN THUÊ CỦA TÔI */}
        <Route
          path="/customer/orders"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <Orders />
            </ProtectedRoute>
          }
        />

        {/* LỊCH SỬ THANH TOÁN */}
        <Route
          path="/customer/payments"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <CustomerPayments />
            </ProtectedRoute>
          }
        />

        {/* THÔNG BÁO (CUSTOMER) */}
        <Route
          path="/customer/notifications"
          element={
            <ProtectedRoute allowedRoles={["customer"]}>
              <Notifications />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customer/profile"
          element={<CustomerProfile />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
