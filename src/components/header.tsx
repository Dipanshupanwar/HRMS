import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useAppDispatch } from "../store/hooks.ts";
import type { RootState } from "../store";
import { logout } from "../store/authSlice";
import { IMAGES } from "../assets/images/index.ts";
import { fetchProfile } from "../store/profileSlice.ts";
import {
  fetchNotifications,
  markAllRead,
} from "../store/notificationsSlice";
import { supabase } from "../supabase/supabaseClient";
import type { AttendanceRecord } from "../types";
import toast from "react-hot-toast";
import CloseIcon from "../assets/images/close-btn-icon.png";

interface HeaderViewProps {
  showBody: boolean;
  setShowBody: React.Dispatch<React.SetStateAction<boolean>>;
}

export const HeaderView: React.FC<HeaderViewProps> = ({
  showBody,
  setShowBody,
}) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Redux
  const auth = useSelector((state: RootState) => state.auth);
  const user = auth?.user;
  
  const profileState = useSelector((state: RootState) => state.profile);
  const profile = profileState?.profile;

  const notificationsState = useSelector((state: RootState) => state.notifications);
  const notifications = notificationsState?.items || [];

  // Attendance State
  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null);
  const [timer, setTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [showEndDayModal, setShowEndDayModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  
  // Inputs
  const [activityInput, setActivityInput] = useState("");
  const [endDayUpdateInput, setEndDayUpdateInput] = useState("");

  // Fetch notifications
  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);
  const unreadCount = notifications.filter((n) => n.status === "unread").length;

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchProfile(user.id));
    }
  }, [user?.id, dispatch]);

  const profileImg = profile?.profile_image_path || "";

  const [notificationShow, setNotification] = useState(false);
  const [profileDropDown, setProfileDropDown] = useState(false);

  const notificationRef = useRef<HTMLLIElement>(null);
  const profileRef = useRef<HTMLLIElement>(null);

  // Close dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setNotification(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileDropDown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("hrms_session");
    dispatch(logout());
    navigate("/");
  };

  // --- ATTENDANCE LOGIC ---

  const getISTDate = () => {
    const d = new Date();
    return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
  };

  const isPast7AM = () => {
    const now = new Date();
    const istTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    return istTime.getHours() >= 7;
  };

  // 🔹 Fetch Attendance Data
  const fetchAttendanceData = async (userId: string) => {
    setLoadingAttendance(true);
    const today = getISTDate();
    const { data, error } = await supabase
      .from("attendance")
      .select("*")
      .eq("employee_id", userId)
      .eq("date", today)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Error fetching attendance:", error);
    }
    return data;
  };

  // 🔹 Automatic Leave Reset Check (Triggered by ANY user)
  const checkAutoLeaveReset = async () => {
    // We try to call the secure RPC function. 
    // This function checks the date and policy internally, so it's safe to call often.
    // It will only execute the reset if conditions are met.
    try {
      const { error } = await supabase.rpc('reset_yearly_leaves');
      if (error) {
        // If RPC fails (e.g. function doesn't exist yet), we log it but don't crash.
        // This allows the app to work even if the user hasn't run the SQL script yet.
        console.warn("Auto Reset RPC failed (Function might not exist):", error.message);
      } else {
        console.log("Auto Reset Check Completed");
      }
    } catch (err) {
      console.error("Auto Reset Failed:", err);
    }
  };

  useEffect(() => {
    if (profile?.id) {
      checkAutoLeaveReset();
    }
  }, [profile?.id]);

  // 🔹 Helper: Update State & Timer
  const updateAttendanceState = (data: AttendanceRecord | null) => {
    if (data) {
      setAttendance(data);
      if (data.day_started && !data.clock_out) {
        if (data.on_break) {
          setTimer(data.total_work_seconds);
          setIsTimerRunning(false);
        } else {
          const now = new Date();
          const start = new Date(data.day_start_at!);
          const totalBreak = data.total_break_seconds || 0;
          const diffSeconds = Math.floor((now.getTime() - start.getTime()) / 1000);
          const calculatedWork = diffSeconds - totalBreak;
          setTimer(calculatedWork > 0 ? calculatedWork : 0);
          setIsTimerRunning(true);
        }
      } else if (data.clock_out) {
        setTimer(data.total_work_seconds);
        setIsTimerRunning(false);
      }
    } else {
      setAttendance(null);
      setTimer(0);
      setIsTimerRunning(false);
    }
    setLoadingAttendance(false);
  };

  // 🔹 Effect: Fetch on Profile Change (Race-Condition Safe)
  useEffect(() => {
    let isActive = true;

    if (profile?.id) {
      setLoadingAttendance(true);
      fetchAttendanceData(String(profile.id)).then((data) => {
        if (isActive) {
          updateAttendanceState(data);
        }
      });
    } else {
      setAttendance(null);
      setTimer(0);
    }

    return () => {
      isActive = false;
    };
  }, [profile?.id]);

  useEffect(() => {
    let interval: any;
    if (isTimerRunning && attendance?.day_start_at) {
      interval = setInterval(() => {
        // Recalculate based on timestamps to avoid drift in inactive tabs
        const now = new Date();
        const start = new Date(attendance.day_start_at!);
        const totalBreak = attendance.total_break_seconds || 0;
        const diffSeconds = Math.floor((now.getTime() - start.getTime()) / 1000);
        const calculatedWork = diffSeconds - totalBreak;
        
        setTimer(calculatedWork > 0 ? calculatedWork : 0);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, attendance]);

  // Persist timer every 30s
  useEffect(() => {
    if (!isTimerRunning || !attendance) return;

    const interval = setInterval(async () => {
      await supabase
        .from("attendance")
        .update({ total_work_seconds: timer })
        .eq("id", attendance.id);
    }, 30000);

    return () => clearInterval(interval);
  }, [isTimerRunning, attendance, timer]);

  const handleStartDay = async () => {
    if (!profile?.id) {
      console.error("Profile ID missing");
      return;
    }
    const today = getISTDate();
    const now = new Date().toISOString();

    try {
      // Check if already started to avoid duplicate key error
      const { data: existing } = await supabase
        .from("attendance")
        .select("id")
        .eq("employee_id", profile.id)
        .eq("date", today)
        .maybeSingle();

      if (existing) {
        console.log("Attendance record already exists for today");
        fetchAttendanceData(String(profile.id)).then(updateAttendanceState); // Refresh state
        return;
      }

      const newRecord = {
        employee_id: profile.id,
        date: today,
        day_started: true,
        day_start_at: now,
        clock_in: now,
        total_work_seconds: 0,
        total_break_seconds: 0,
        breaks_count: 0,
        on_break: false,
        // status: "P", // REMOVED: Status is calculated only on End Day or Midnight
      };

      const { data, error } = await supabase
        .from("attendance")
        .insert(newRecord)
        .select()
        .single();

      if (error) throw error;
      setAttendance(data);
      setTimer(0);
      setIsTimerRunning(true);
    } catch (err: any) {
      console.error("Error starting day:", err);
      toast.error(`Failed to start day: ${err.message || "Unknown error"}`);
    }
  };

  const handleBreak = async () => {
    if (!attendance) return;
    const now = new Date().toISOString();
    setIsTimerRunning(false);
    const currentTimer = timer;

    try {
      const { data, error } = await supabase
        .from("attendance")
        .update({
          on_break: true,
          last_break_start: now,
          breaks_count: (attendance.breaks_count || 0) + 1,
          total_work_seconds: currentTimer,
          break_logs: [...(attendance.break_logs || []), { start: now, end: null }]
        })
        .eq("id", attendance.id)
        .select()
        .single();

      if (error) throw error;
      setAttendance(data);
    } catch (err: any) {
      console.error("Error starting break:", err);
      toast.error("Failed to start break. Please contact admin.");
      setIsTimerRunning(true);
    }
  };

  const handleDesk = async () => {
    if (!attendance || !attendance.last_break_start) return;
    const now = new Date();
    const lastBreak = new Date(attendance.last_break_start);
    const breakDuration = Math.floor((now.getTime() - lastBreak.getTime()) / 1000);
    setIsTimerRunning(true);

    const currentLogs = attendance.break_logs ? [...attendance.break_logs] : [];
    if (currentLogs.length > 0) {
      // Create a new object for the last entry to avoid mutating state directly
      const lastLog = { ...currentLogs[currentLogs.length - 1] };
      lastLog.end = now.toISOString();
      currentLogs[currentLogs.length - 1] = lastLog;
    }

    try {
      const { data, error } = await supabase
        .from("attendance")
        .update({
          on_break: false,
          last_break_start: null,
          total_break_seconds: (attendance.total_break_seconds || 0) + breakDuration,
          break_logs: currentLogs
        })
        .eq("id", attendance.id)
        .select()
        .single();

      if (error) throw error;
      setAttendance(data);

      // Re-sync timer
      const start = new Date(data.day_start_at!);
      const totalBreak = data.total_break_seconds;
      const diffSeconds = Math.floor((now.getTime() - start.getTime()) / 1000);
      setTimer(diffSeconds - totalBreak);
    } catch (err) {
      console.error("Error returning to desk:", err);
      toast.error("Failed to end break. Please contact admin.");
      setIsTimerRunning(false);
    }
  };

  const handleAddActivity = async () => {
    if (!attendance || !activityInput.trim()) return;
    
    const newPlan = activityInput.trim();
    const updatedPlans = attendance.daily_plans 
      ? `${attendance.daily_plans}|||${newPlan}`
      : newPlan;

    try {
      const { data, error } = await supabase
        .from("attendance")
        .update({ daily_plans: updatedPlans })
        .eq("id", attendance.id)
        .select()
        .single();

      if (error) throw error;
      setAttendance(data);
      setActivityInput("");
      setShowActivityModal(false);
      toast.success("Activity added successfully!");
    } catch (err) {
      console.error("Error adding activity:", err);
      toast.error("Failed to add activity.");
    }
  };

  const handleEndDay = async () => {
    if (!attendance || !endDayUpdateInput.trim()) {
      toast.error("Please provide an update for the day.");
      return;
    }
    
    const now = new Date();
    const nowISO = now.toISOString();

    // 1. Calculate final work hours
    const finalSeconds = timer; // timer is current total_work_seconds
    const hours = finalSeconds / 3600;

    try {
        // --- DETERMINE STATUS ---
      let newStatus = "A"; // Default
      
      // 1. Fetch settings for work hours
      const { data: settingsData } = await supabase.from("settings").select("*").single();
      const minFullDay = settingsData?.min_full_day_hours || "09:00";
      const minHalfDay = settingsData?.min_half_day_hours || "05:00";

      // 2. Helper to parse "HH:MM" to decimal hours (e.g., "09:30" -> 9.5)
      const parseHours = (timeStr: string) => {
        const [h, m] = timeStr.split(":").map(Number);
        return h + m / 60;
      };

    const fullDayThreshold = parseHours(minFullDay);
    const halfDayThreshold = parseHours(minHalfDay);

    if (hours >= fullDayThreshold) {
      newStatus = "P";
    }
    else if (hours >= halfDayThreshold) { // Half Day
      newStatus = "HA"; // Always HA for half day, never HC automatically
    }
    else { // Absent (< halfDayThreshold)
       newStatus = "A"; // Always A, never C automatically
    }

    // --- UPDATE ATTENDANCE ---
    const { data, error } = await supabase
      .from("attendance")
      .update({
        clock_out: nowISO,
        day_started: true,
        status: newStatus,
        total_work_seconds: finalSeconds,
        daily_updates: endDayUpdateInput.trim()
      })
      .eq("id", attendance.id)
      .select()
      .single();

    if (error) throw error;
    
    // Auto-deduction removed per user request. "C" or "HC" must be marked manually by Admin.

    setAttendance(data);
    setIsTimerRunning(false);
    setShowEndDayModal(false);
    setEndDayUpdateInput("");
    
    toast.success(`Day ended. Status: ${newStatus}`);
  } catch (err: any) {
    console.error("Error ending day:", err);
    toast.error("Error ending day: " + err.message);
  }
};

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, "0");
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  // --- FETCH HOLIDAYS LOGIC ---
  const [todayHoliday, setTodayHoliday] = useState<{ title: string; type: string } | null>(null);
  const [isWeekendToday, setIsWeekendToday] = useState(false);

  useEffect(() => {
    const checkHolidayAndWeekend = async () => {
      const today = new Date();
      const todayStr = today.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
      
      // 1. Check Weekend (Sunday = 0)
      // You can add Saturday (6) if needed, currently assuming Sunday only as strict weekend logic from previous context
      const dayOfWeek = today.getDay();
      if (dayOfWeek === 0) { 
        setIsWeekendToday(true);
      } else {
        setIsWeekendToday(false);
      }

      // 2. Fetch Holiday
      // 2. Fetch Holiday
      const { data } = await supabase
        .from("holidays")
        .select("title, type")
        .eq("date", todayStr)
        .single();
      
      if (data) {
        setTodayHoliday(data);
      } else {
        setTodayHoliday(null);
      }
    };

    checkHolidayAndWeekend();
  }, []);

  return (
    <>
      <header>
        <div className="container-fluid">
          <nav className="navbar navbar-expand-md navbar-dark">
            <button
              className="navbar-toggler"
              type="button"
              data-toggle="collapse"
              data-target="#navbarCollapse"
              aria-controls="navbarCollapse"
              aria-expanded="false"
              aria-label="Toggle navigation"
            >
              <span className="navbar-toggler-icon"></span>
            </button>
            <button
              className="mainswichBg"
              onClick={() => setShowBody(!showBody)}
            >
              <img src={IMAGES.SwichRightIcon} alt="Switch Icon" />
            </button>

            <div className="collapse navbar-collapse" id="navbarCollapse">
              <ul className="navbar-nav ml-auto align-items-center">
                
                {/* --- NEW HEADER LAYOUT --- */}
                
                {/* Notification Dropdown */}
                {user?.role === "admin" && (
                  <li className="nav-item dropdown" ref={notificationRef}>
                    <button
                      className="nav-link dropdown-toggle dropdown-toggle1 position-relative"
                      id="navbarDropdownMenuLink"
                      data-toggle="dropdown"
                      aria-haspopup="true"
                      aria-expanded="false"
                      onClick={() => {
                        setNotification(!notificationShow);
                        if (unreadCount > 0) dispatch(markAllRead());
                      }}
                    >
                      <img src={IMAGES.NotificationIcon} />
                      {unreadCount > 0 && (
                        <span className="notificationCusBB">{unreadCount}</span>
                      )}
                    </button>

                    <div
                      className={
                        notificationShow
                          ? "dropdown-menu dropdown-notifications show"
                          : "dropdown-menu dropdown-notifications"
                      }
                      aria-labelledby="navbarDropdownMenuLink"
                    >
                      <h2>
                        Recent <span>Notifications</span>
                      </h2>

                      <div className="dropdown-noti" id="style-5">
                        {notifications.length === 0 ? (
                          <p className="text-center text-muted">No notifications</p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`notification-item ${
                                n.status === "unread" ? "fw-bold" : ""
                              }`}
                              onClick={() => {
                                setNotification(false);
                                navigate("/admin/notification");
                              }}
                              style={{ cursor: "pointer" }}
                            >
                              <strong>{n.title}</strong>
                              <p className="mb-0 mt-0">
                                {n.message.length > 50
                                  ? n.message.slice(0, 40) + "..."
                                  : n.message}
                              </p>
                              <p className="text-muted mt-0">
                                {new Date(n.created_at).toLocaleString()}
                              </p>
                            </div>
                          ))
                        )}
                      </div>

                      {notifications.length > 0 && (
                        <div className="all-noti-btn">
                          <button
                            onClick={() => {
                              setNotification(false);
                              navigate("/admin/notification");
                            }}
                          >
                            See All Notifications
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                )}

                {/* --- ATTENDANCE CONTROLS (Employees Only) --- */}
                {profile?.role === "employee" && (
                  <>
                    {/* Live Timer - Only show if day started AND NOT ended */}
                    {(attendance?.day_started && !attendance?.clock_out) && (
                      <li className="nav-item mx-3">
                        <span style={{ color: "red", fontWeight: "bold", fontSize: "1.3rem", minWidth: "80px", display: "inline-block", textAlign: "center" }}>
                          {formatTime(timer)}
                        </span>
                      </li>
                    )}

                    {/* Start Day Button OR Holiday/Weekend Message */}
                    {!attendance?.day_started && !attendance?.clock_out && (
                        <>
                           {todayHoliday ? (
                               <li className="nav-item mx-2">
                                  <span className="p-2" style={{fontSize: "1.2rem", color: "#17a2b8", fontWeight: "bold"}}>Holiday Today</span>
                               </li>
                           ) : isWeekendToday ? (
                               <li className="nav-item mx-2">
                                  <span className="p-2" style={{fontSize: "1.2rem", color: "#6f42c1", fontWeight: "bold"}}>Weekend Today</span>
                               </li>
                           ) : (
                               /* Standard Start Day Logic */
                               profile?.id && !loadingAttendance && isPast7AM() && (
                                <li className="nav-item mx-2">
                                  <button
                                    className="cusMainBTN px-3 py-2"
                                    onClick={handleStartDay}
                                    disabled={loadingAttendance}
                                  >
                                    Start Day
                                  </button>
                                </li>
                               )
                           )}
                        </>
                    )}

                    {/* Active Day Controls */}

                    {attendance?.day_started && !attendance?.clock_out && (
                      <>
                        <li className="nav-item mx-2 p-0">
                          <button
                            className="btn btn-info btn-sm text-white actiBreakHeadBTN"
                            onClick={() => setShowActivityModal(true)}
                          >
                            Add Activity
                          </button>
                        </li> 

                        <li className="nav-item mx-2 p-0">
                          {!attendance.on_break ? (
                            <button
                              className="btn btn-warning btn-sm text-white actiBreakHeadBTN"
                              onClick={handleBreak}
                            >
                              Start Break
                            </button>
                          ) : (
                            <button
                              className="btn btn-success btn-sm actiBreakHeadBTN"
                              onClick={handleDesk}
                            >
                              Stop Break
                            </button>
                          )}
                        </li>
                        <li className="nav-item mx-2 p-0">
                          <button
                            className="btn btn-danger btn-sm  actiBreakHeadBTN"
                            onClick={() => setShowEndDayModal(true)}
                          >
                            Leaving for the Day
                          </button>
                        </li>
                      </>
                    )}
                    
                    {/* Day Completed Message - Show ONLY this when day is ended */}
                    {attendance?.clock_out && (
                       <li className="nav-item mx-2 p-0">
                          <span className="p-2" style={{fontSize: "1.2rem", color: "#28a745", fontWeight: "bold"}}>Day Ended</span>
                       </li>
                    )}
                  </>
                )}

                {/* Profile Dropdown */}
                <li className="nav-item dropdown" ref={profileRef}>
                  <button
                    className="nav-link profile-droup dropdown-toggle"
                    id="navbarDropdownMenuLink"
                    data-toggle="dropdown"
                    aria-haspopup="true"
                    aria-expanded="false"
                    onClick={() => setProfileDropDown(!profileDropDown)}
                  >
                    <img
                      src={profileImg || IMAGES.ProfilePicUSER}
                      className="proImg"
                    />
                    <span>{profile?.first_name || "Employee"}</span>{" "}
                    <img src={IMAGES.DownArrow} className="right-doun" />
                  </button>
                  <div
                    className={
                      profileDropDown ? "dropdown-menu show" : "dropdown-menu"
                    }
                    aria-labelledby="navbarDropdownMenuLink"
                  >
                    <button
                      className="dropdown-item"
                      onClick={() => {
                        setProfileDropDown(false);
                        if (user?.role === "admin") {
                          navigate("/admin/profile");
                        } else {
                          navigate("/employee/profile");
                        }
                      }}
                    >
                      Profile
                    </button>

                    <button
                      className="dropdown-item"
                      onClick={() => {
                        setProfileDropDown(false);
                        if (user?.role === "admin") {
                          navigate("/admin/change-password");
                        } else {
                          navigate("/employee/change-password");
                        }
                      }}
                    >
                      Change Password
                    </button>

                    <hr />

                    <button
                      className="dropdown-item dropdown-item-no"
                      onClick={() => setShowDeleteModal(true)}
                    >
                      Sign out
                      <img src={IMAGES.LogOutIcon} alt="Logout Icon" />
                    </button>
                  </div>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      </header>

      {/* Logout Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="modal show d-block custu-modal-popup cusOverly"
          tabIndex={-1}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-body">
                <div className="p-4">
                  <img
                    src={IMAGES.DeleteIcon}
                    alt="Image"
                    className="text-center m-auto d-flex mb-4 pt-3"
                  />
                  <p className="d-flex align-items-center justify-content-center pb-1 text-center">
                    Are you sure you want to Logout?
                  </p>
                  <div className="modal-footer d-flex align-items-center justify-content-center flex-nowrap">
                    <button
                      type="button"
                      className="btn-secondary-cust w-100"
                      onClick={() => setShowDeleteModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-delete-cust w-100"
                      onClick={handleLogout}
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Activity Modal */}
      {showActivityModal && (
        <div className="modal show d-block custu-modal-popup cusOverly" tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content shadow-lg rounded-4 animate__animated animate__fadeInUp">
              <div className="modal-header">
                <h5 className="modal-title">Add Activity / Plan</h5>
                <button type="button" className="close" onClick={() => setShowActivityModal(false)}>
                  <img src={CloseIcon} alt="" />
                </button>
              </div>
              <div className="modal-body">
                <div className="p-4">
                  <div className="form-group">
                    <label>What are your plans?</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      value={activityInput}
                      onChange={(e) => setActivityInput(e.target.value)}
                      placeholder="Enter your activity or plan here..."
                    ></textarea>
                  </div>
                  <div className="modal-footer p-0">
                    <button
                      type="button"
                      className="btn-secondary-cust"
                      onClick={() => setShowActivityModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-primary-cust"
                      onClick={handleAddActivity}
                    >
                      Save Activity
                    </button>
                  </div>
                </div>
              </div>              
            </div>
          </div>
        </div>
      )}

      {/* End Day Confirmation Modal */}
      {showEndDayModal && (
        <div
          className="modal show d-block custu-modal-popup cusOverly"
          tabIndex={-1}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content shadow-lg rounded-4 animate__animated animate__fadeInUp">
              <div className="modal-header">
                <h5 className="modal-title">Leaving for the Day?</h5>
                <button type="button" className="close" onClick={() => setShowEndDayModal(false)}>
                  <img src={CloseIcon} alt="" />
                </button>
              </div>
              <div className="modal-body">
                <div className="p-4">
                  <p className="text-left mb-3">
                    Please provide your end-of-day update before leaving.
                  </p>
                  
                  <div className="form-group mb-4">
                    <textarea
                      className="form-control"
                      rows={4}
                      value={endDayUpdateInput}
                      onChange={(e) => setEndDayUpdateInput(e.target.value)}
                      placeholder="What did you accomplish today?"
                    ></textarea>
                  </div>

                  <div className="modal-footer p-0">
                    <button
                      type="button"
                      className="btn-secondary-cust"
                      onClick={() => setShowEndDayModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-delete-cust m-0"
                      onClick={handleEndDay}
                    >
                      Confirm & Leave
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
