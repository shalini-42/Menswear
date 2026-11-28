
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";


import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/customer/Home";
import CustomerLogin from "./pages/auth/CustomerLogin";
import CustomerRegister from "./pages/auth/CustomerRegister";
import AdminLogin from "./pages/auth/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";

import "./App.css";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminSubCategories from "./pages/admin/AdminSubCategories";
import AdminProducts from "./pages/admin/AdminProducts";
import ProductDetails from "./pages/customer/ProductDetails";
import Shop from "./pages/customer/Shop";
import Cart from "./pages/customer/Cart";
import CustomerNavbar from "./components/CustomerNavbar";
import Checkout from "./pages/customer/Checkout";
import MyOrders from "./pages/customer/MyOrders";
import Profile from "./pages/customer/Profile";
import OrderDetails from "./pages/customer/OrderDetails";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminReviews from "./pages/admin/AdminReviews";
import Wishlist from "./pages/customer/Wishlist";


// ===============================
// STORE FOOTER
// ===============================

function Footer() {
  return (
    <footer className="store-footer">

      <div>
        <Link to="/" className="brand-logo">
          ÉLAN<span>.</span>
        </Link>

        <p>THE ART OF MODERN MENSWEAR.</p>
      </div>

      <div className="footer-links">
        <Link to="/shop">Shop</Link>
        <Link to="/profile">My account</Link>
        <Link to="/admin/login">Admin</Link>
      </div>

      <span className="footer-copy">
        © {new Date().getFullYear()} ÉLAN MENSWEAR.
        ALL RIGHTS RESERVED.
      </span>

    </footer>
  );
}

// ===============================
// STORE LAYOUT
// ===============================

function StoreLayout({ children }) {
  return (
    <>
      <CustomerNavbar/>

      {children}

      <Footer />
    </>
  );
}

// ===============================
// PLACEHOLDER PAGE
// ===============================

function Placeholder({ title }) {
  return (
    <div className="placeholder-page">

      <span className="eyebrow">
        ÉLAN MENSWEAR
      </span>

      <h1>{title}</h1>

      <p>
        This section is being built.
      </p>

      <Link to="/" className="hero-button">
        BACK TO HOME
      </Link>

    </div>
  );
}

// ===============================
// APPLICATION ROUTES
// ===============================

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>

      {/* HOME */}

      <Route
        path="/"
        element={
          <StoreLayout>
            <Home />
          </StoreLayout>
        }
      />

     {/* SHOP */}

<Route
  path="/shop"
  element={
    <StoreLayout>
      <Shop/>
    </StoreLayout>
  }
/>

{/* PRODUCT DETAILS */}

<Route
  path="/product/:slug"
  element={
    <StoreLayout>
      <ProductDetails />
    </StoreLayout>
  }
/>

      {/* CUSTOMER LOGIN */}

      <Route
        path="/login"
        element={
          user ? (
            <Navigate
              to={
                user.role === "admin"
                  ? "/admin/dashboard"
                  : "/"
              }
              replace
            />
          ) : (
            <CustomerLogin />
          )
        }
      />

      {/* CUSTOMER REGISTER */}

      <Route
        path="/register"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <CustomerRegister />
          )
        }
      />

      {/* ADMIN LOGIN */}

      <Route
        path="/admin/login"
        element={
          user ? (
            <Navigate
              to={
                user.role === "admin"
                  ? "/admin/dashboard"
                  : "/"
              }
              replace
            />
          ) : (
            <AdminLogin />
          )
        }
      />

      {/* ADMIN PROTECTED ROUTES */}

      <Route element={<ProtectedRoute allowedRole="admin" />}>

        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />

        <Route
  path="/admin/categories"
  element={<AdminCategories/>}/>

       <Route
  path="/admin/subcategories"
  element={<AdminSubCategories/>}/>

        <Route
  path="/admin/products"
  element={<AdminProducts/>}/>
        <Route
  path="/admin/orders"
  element={<AdminOrders/>}/>

        <Route
          path="/admin/customers"
          element={
            <AdminCustomers/>
          }
        />

        <Route
          path="/admin/reviews"
          element={
            <AdminReviews/>
          }
        />

        <Route
          path="/admin/settings"
          element={
            <Placeholder title="Store settings" />
          }
        />

      </Route>

      {/* CUSTOMER PROTECTED ROUTES */}

      <Route element={<ProtectedRoute allowedRole="customer" />}>

        <Route
          path="/profile"
          element={
            <StoreLayout>
              <Profile/>
            </StoreLayout>
          }
        />

        <Route
          path="/cart"
          element={
            <StoreLayout>
              <Cart/>
            </StoreLayout>
          }
        />
        <Route
  path="/checkout"
  element={
    <StoreLayout>
      <Checkout/>
    </StoreLayout>
  }
/>

<Route
  path="/my-orders"
  element={
    <StoreLayout>
      <MyOrders/>
    </StoreLayout>
  }
/>

  <Route
  path="/my-orders/:id"
  element={
    <StoreLayout>
      <OrderDetails/>
    </StoreLayout>
  }
/>

  <Route
  path="/wishlist"
  element={
    <StoreLayout>
      <Wishlist/>
    </StoreLayout>
  }
/>

      </Route>

      {/* 404 PAGE */}

      <Route
        path="*"
        element={
          <StoreLayout>
            <Placeholder title="Page not found" />
          </StoreLayout>
        }
      />

    </Routes>
  );
}

// ===============================
// MAIN APP
// ===============================

export default function App() {
  return (
    <BrowserRouter>

      <AuthProvider>

        <AppRoutes />

      </AuthProvider>

    </BrowserRouter>
  );
}
