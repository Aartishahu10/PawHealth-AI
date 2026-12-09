import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Pets from "./pages/Pets";
import AddPet from "./pages/AddPet";
import PetDetails from "./pages/PetDetails";
import AIAnalysis from "./pages/AIAnalysis";
import Predictions from "./pages/Predictions";
import PredictionDetails from "./pages/PredictionDetails";
import UrgencyScreen from "./pages/UrgencyScreen";
import VetFinder from "./pages/VetFinder";
import VetProfile from "./pages/VetProfile";
import VetChat from "./pages/VetChat";
import Appointments from "./pages/Appointments";
import BookAppointment from "./pages/BookAppointment";
import Vaccinations from "./pages/Vaccinations";
import AddVaccination from "./pages/AddVaccination";
import MedicalRecords from "./pages/MedicalRecords";
import AddMedicalRecord from "./pages/AddMedicalRecord";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["pet_owner"]}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/dashboard"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="/pets" element={<ProtectedRoute><Pets /></ProtectedRoute>} />
          <Route path="/pets/add" element={<ProtectedRoute><AddPet /></ProtectedRoute>} />
          <Route path="/pets/:id/edit" element={<ProtectedRoute><PetDetails edit /></ProtectedRoute>} />
          <Route path="/pets/:id" element={<ProtectedRoute><PetDetails /></ProtectedRoute>} />
          <Route path="/ai-analysis" element={<ProtectedRoute><AIAnalysis /></ProtectedRoute>} />
          <Route path="/urgency" element={<ProtectedRoute><UrgencyScreen /></ProtectedRoute>} />
          <Route path="/vets" element={<ProtectedRoute><VetFinder /></ProtectedRoute>} />
          <Route path="/vets/:id" element={<ProtectedRoute><VetProfile /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><VetChat /></ProtectedRoute>} />
          <Route path="/appointments" element={<ProtectedRoute><Appointments /></ProtectedRoute>} />
          <Route path="/appointments/book" element={<ProtectedRoute><BookAppointment /></ProtectedRoute>} />
          <Route path="/vaccinations" element={<ProtectedRoute><Vaccinations /></ProtectedRoute>} />
          <Route path="/vaccinations/add" element={<ProtectedRoute><AddVaccination /></ProtectedRoute>} />
          <Route path="/vaccinations/:id/edit" element={<ProtectedRoute><AddVaccination /></ProtectedRoute>} />
          <Route path="/medical-records" element={<ProtectedRoute><MedicalRecords /></ProtectedRoute>} />
          <Route path="/medical-records/add" element={<ProtectedRoute><AddMedicalRecord /></ProtectedRoute>} />
          <Route path="/medical-records/:id/edit" element={<ProtectedRoute><AddMedicalRecord /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/predictions" element={<ProtectedRoute><Predictions /></ProtectedRoute>} />
          <Route path="/predictions/:id" element={<ProtectedRoute><PredictionDetails /></ProtectedRoute>} />
          <Route path="/prediction-history" element={<ProtectedRoute><Predictions /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
