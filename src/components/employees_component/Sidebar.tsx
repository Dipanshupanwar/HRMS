// Sidebar.tsx
import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { IMAGES } from "../../assets/images";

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
            <button onClick={() => navigate("/employee/dashboard")}>
              <img src={IMAGES.LogoIcon} alt="Logo" />
              <img src={IMAGES.LogoText} alt="Logo" className="drowerHiide" />
            </button>
          </div>

          <ul id="style-5">
           
            <li
              className={
                location.pathname === "/employee/dashboard" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/dashboard")}>
                <img src={IMAGES.DashboardIcon} alt="Dashboard" />
                <span>Dashboard</span>
              </button>
            </li>

            <li
              className={
                location.pathname === "/employee/attandance" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/attandance")}>
                <img src={IMAGES.AttendanceIcon} alt="attendance" />
                <span>My Attendance</span>
              </button>
            </li>

            <li
              className={
                location.pathname === "/employee/salary" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/salary")}>
                <img src={IMAGES.SalaryIcon} alt="salary" />
                <span>My Salary</span>
              </button>
            </li>

            <li
              className={
                location.pathname === "/employee/holiday" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/holiday")}>
                <img src={IMAGES.CalendarIcon} alt="Calendar" />
                <span>Holidays</span>
              </button>
            </li>

            <li
              className={
                location.pathname === "/employee/leaves-documents"
                  ? "active"
                  : ""
              }
            >
              <button onClick={() => navigate("/employee/leaves-documents")}>
                <img src={IMAGES.LeaveIcon} alt="leaves-documents" />
                <span>Leaves </span>
              </button>
            </li>

            <li
              className={
                location.pathname === "/employee/support" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/support")}>
                <img src={IMAGES.FeedbackIcon} alt="support" />
                <span>Support</span>
              </button>
            </li>

             <li  
              className={
                location.pathname === "/employee/document" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/document")}>
                <img src={IMAGES.DocumentIcon} alt="document" />
                <span>Document</span>
              </button>
            </li>

            <li
              className={
                location.pathname === "/employee/setting" ? "active" : ""
              }
            >
              <button onClick={() => navigate("/employee/setting")}>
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
