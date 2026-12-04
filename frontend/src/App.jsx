import { Routes, Route } from "react-router-dom";

import MainLayout from "./components/layout/Layout";

import HomePage from "./pages/HomePage";
import ExplorePage from "./pages/ExplorePage";
import MapPage from "./pages/MapPage";
import SurprisePage from "./pages/SurprisePage";

import BusinessProfilePage from "./pages/BusinessProfilePage";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import BusinessRegisterPage from "./pages/BusinessRegisterPage";

import ProtectedRoute from "./components/routes/ProtectedRoute";
import GuestRoute from "./components/routes/GuestRoute";

import DashboardLayout from "./pages/dashboard/DashboardLayout";
import OverviewTab from "./pages/dashboard/OverviewTab";
import BusinessInfoTab from "./pages/dashboard/BusinessInfoTab";
import MenuTab from "./pages/dashboard/MenuTab";
import ReviewsTab from "./pages/dashboard/ReviewsTab";

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/surprise" element={<SurprisePage />} />
        <Route
          path="/businesses/:id"
          element={<BusinessProfilePage />}
        />
      </Route>

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route path="/register/business" element={<BusinessRegisterPage />} />

      <Route element={<ProtectedRoute roles={["BUSINESS_OWNER"]} />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<OverviewTab />} />
          <Route path="business" element={<BusinessInfoTab />} />
          <Route path="menu" element={<MenuTab />} />
          <Route path="reviews" element={<ReviewsTab />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
