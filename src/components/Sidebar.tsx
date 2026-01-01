// Sidebar.tsx
import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { IMAGES } from "../assets/images";

export const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <>
    <div className="side">
      <div className="toggle-wrap">
        <span className="toggle-bar"></span>
      </div>
      <aside>
        <div className="logoSecCss">
          <button onClick={() => navigate("/admin/dashboard")}>
            <img src={IMAGES.LogoIcon} alt="Logo" />
            <img src={IMAGES.LogoText} alt="Logo" className="drowerHiide" />
          </button>
        </div>

        <ul id="style-5">
          <li className={location.pathname === "/admin/dashboard" ? "active" : ""}>
            <button onClick={() => navigate("/admin/dashboard")}>
              <img src={IMAGES.DashboardIcon} alt="Dashboard" />
              <span>Dashboard</span>
            </button>
          </li>
          <li className={location.pathname === "/admin/attendance-management" ? "active" : ""}>
            <button onClick={() => navigate("/admin/attendance-management")}>
              <img src={IMAGES.AttendanceIcon} alt="Attendance" />
              <span>Attendance</span>
            </button>
          </li>
          <li className={location.pathname === "/admin/employee-management" ? "active" : ""}>
            <button onClick={() => navigate("/admin/employee-management")}>
              <img src={IMAGES.UserIcon} alt="Employee" />
              <span>Employees</span>
            </button>
          </li>
          <li className={location.pathname === "/admin/calendar-management" ? "active" : ""}>
            <button onClick={() => navigate("/admin/calendar-management")}>
              <img src={IMAGES.CalendarIcon} alt="Calendar" />
              <span>Calendar</span>
            </button>
          </li>

          <li className={location.pathname === "/admin/sallery-management" ? "active" : ""}>
            <button onClick={() => navigate("/admin/sallery-management")}>
              <img src={IMAGES.SalaryIcon} alt="Salary" />
              <span>Salary</span>
            </button>
          </li>

          <li className={location.pathname === "/admin/leave-management" ? "active" : ""}>
            <button onClick={() => navigate("/admin/leave-management")}>
              <img src={IMAGES.LeaveIcon} alt="Leave" />
              <span>Leaves</span>
            </button>
          </li>
          <li className={location.pathname === "/admin/support" ? "active" : ""}>
            <button onClick={() => navigate("/admin/support")}>
              <img src={IMAGES.FeedbackIcon} alt="support" />
              <span>Support</span>
            </button>
          </li>
           <li className={location.pathname === "/admin/document" ? "active" : ""}>
            <button onClick={() => navigate("/admin/document")}>
              <img src={IMAGES.DocumentIcon} alt="document" />
              <span>Document</span>
            </button>
          </li>
          <li className={location.pathname === "/admin/setting" ? "active" : ""}>
            <button onClick={() => navigate("/admin/setting")}>
              <img src={IMAGES.SettingIcon} alt="Settings" />
              <span>Settings</span>
            </button>
          </li>  
        </ul>
      </aside>
      </div>
    </>
  );
};
