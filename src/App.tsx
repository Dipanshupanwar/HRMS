
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "bootstrap/dist/css/bootstrap.min.css";
import ProtectedRoute from "./pages/ProtectedRoute";


// Auth pages
import { Login } from "./pages/login";
import { ForgotPassword } from "./pages/company/forgot-password";
import { ResetPassword } from "./pages/reset-password";
import { useEffect } from "react";
import { useAppDispatch } from "./store/hooks";
import { setUser } from "./store/authSlice";

// Company pages
import {
  Dashboard, OverviewPage,
  EmployeeManagmentPage,
  AttendanceManagmentPage,
  SalleryManagmentPage,
  Setting,
  LeaveManagementPage,
  CalendarManagePage,
  SupportPage,
  ProfilePage,
  ChangePasswordPage,
  EditProfilePage,
  NotificationPage
} from "./pages/company";

// Employee pages
import {
  EmployeeDashboard,
  EmployeeOverviewPage,
  EmployeeAttendancePage,
  EmployeeSalaryPage,
  EmployeeHolidayPage,
  EmployeeLeavesDocumentsPage,
  EmployeeSupport,
  EmployeeSetting

} from "./pages/employee";
import EmployeeQRPage from "./pages/employee/EmployeeQRPage";
import DocumentManagePage from "./pages/company/DocumentManageaPage";
import EmployeeDocumentPage from "./pages/employee/EmployeeDocumentPage";

function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const session = localStorage.getItem("hrms_session");
    if (session) {
      const parsed = JSON.parse(session);
      if (new Date().getTime() < parsed.expiry) {
        dispatch(setUser({ user: parsed.user, type: parsed.type }));
      } else {
        localStorage.removeItem("hrms_session");
      }
    }
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route path="/" element={<Login />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />

        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedFor="admin" />}>
          <Route element={<Dashboard />}>
            <Route path="/admin/dashboard" element={<OverviewPage />} />
            <Route path="/admin/attendance-management" element={<AttendanceManagmentPage />} />
            <Route path="/admin/employee-management" element={<EmployeeManagmentPage />} />
            <Route path="/admin/calendar-management" element={<CalendarManagePage />} />
            <Route path="/admin/sallery-management" element={<SalleryManagmentPage />} />
            <Route path="/admin/setting" element={<Setting />} />
            <Route path="/admin/support" element={<SupportPage />} />
            <Route path="/admin/leave-management" element={<LeaveManagementPage />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
            <Route path="/admin/change-password" element={<ChangePasswordPage />} />
            <Route path="/admin/edit-profile" element={<EditProfilePage />} />
            <Route path="/admin/notification" element={<NotificationPage />} />
            <Route path="/admin/document" element={<DocumentManagePage />} />


          </Route>
        </Route>

        {/* Employee Protected Routes */}
        <Route element={<ProtectedRoute allowedFor="employee" />}>
          <Route element={<EmployeeDashboard />}>
            <Route path="/employee/dashboard" element={<EmployeeOverviewPage />} />
            <Route path="/employee/attandance" element={<EmployeeAttendancePage />} />
            <Route path="/employee/salary" element={<EmployeeSalaryPage />} />
            <Route path="/employee/holiday" element={<EmployeeHolidayPage />} />
            <Route path="/employee/leaves-documents" element={<EmployeeLeavesDocumentsPage />} />
            <Route path="/employee/support" element={<EmployeeSupport />} />
            <Route path="/employee/setting" element={<EmployeeSetting />} />
            <Route path="/employee/profile" element={<ProfilePage />} />
            <Route path="/employee/change-password" element={<ChangePasswordPage />} />
            <Route path="/employee/edit-profile" element={<EditProfilePage />} />
            <Route path="/employee/qr" element={<EmployeeQRPage />} />
                <Route path="/employee/document" element={<EmployeeDocumentPage />} />

          </Route>
        </Route>
      </Routes>

      <Toaster position="top-right" reverseOrder={false} />
    </BrowserRouter>
  );
}

export default App;
