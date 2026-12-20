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
import PhotosTab from "./pages/dashboard/PhotosTab";

import ProfileLayout from "./pages/profile/ProfileLayout";
import SavedTab from "./pages/profile/SavedTab";
import CheckInsTab from "./pages/profile/CheckInsTab";
import MyReviewsTab from "./pages/profile/MyReviewsTab";
import SettingsTab from "./pages/profile/SettingsTab";

import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminBusinesses from "./pages/admin/AdminBusinesses";
import AdminBusinessDetail from "./pages/admin/AdminBusinessDetail";
import AdminBusinessNew from "./pages/admin/AdminBusinessNew";
import AdminBusinessEdit from "./pages/admin/AdminBusinessEdit";
import AdminDetailsTab from "./pages/admin/AdminDetailsTab";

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

        {/* Any logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfileLayout />}>
            <Route index element={<SavedTab />} />
            <Route path="check-ins" element={<CheckInsTab />} />
            <Route path="reviews" element={<MyReviewsTab />} />
            <Route path="settings" element={<SettingsTab />} />
          </Route>
        </Route>
      </Route>

      {/* Logged-out only */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Handles its own "already logged in" check (see the file) */}
      <Route path="/register/business" element={<BusinessRegisterPage />} />

      {/* Business owners only */}
      <Route element={<ProtectedRoute roles={["BUSINESS_OWNER"]} />}>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<OverviewTab />} />
          <Route path="business" element={<BusinessInfoTab />} />
          <Route path="menu" element={<MenuTab />} />
          <Route path="photos" element={<PhotosTab />} />
          <Route path="reviews" element={<ReviewsTab />} />
        </Route>
      </Route>

      {/* Administrators only */}
      <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="businesses" element={<AdminBusinesses />} />
          <Route path="businesses/new" element={<AdminBusinessNew />} />
          <Route path="businesses/:id" element={<AdminBusinessDetail />} />
          <Route path="businesses/:id/edit" element={<AdminBusinessEdit />}>
            <Route index element={<AdminDetailsTab />} />
            <Route path="menu" element={<MenuTab />} />
            <Route path="photos" element={<PhotosTab />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
