import { Routes, Route } from "react-router-dom";

import MainLayout from "./components/layout/Layout";

import HomePage from "./pages/HomePage";
import ExplorePage from "./pages/ExplorePage";
import SurprisePage from "./pages/SurprisePage";

import BusinessProfilePage from "./pages/BusinessProfilePage";

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/surprise" element={<SurprisePage />} />
        <Route
          path="/businesses/:id"
          element={<BusinessProfilePage />}
        />
      </Route>
    </Routes>
  );
}

export default App;
