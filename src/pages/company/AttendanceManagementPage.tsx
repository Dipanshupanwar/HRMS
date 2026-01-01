import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import type { RootState } from "../../store";
import {
  fetchAttendanceData,
  updateAttendance,
} from "../../store/attendanceSlice";
import { fetchSettings } from "../../store/settingsSlice";
import { Search } from "lucide-react";
import { IMAGES } from "../../assets/images/index.ts";
import { Oval } from "react-loader-spinner";
import { supabase } from "../../supabase/supabaseClient";
import Modals from "../../components/Modals";
import toast from "react-hot-toast";

const daysInMonth = (month: number, year: number) =>
  new Date(year, month + 1, 0).getDate();

function AttendanceManagmentPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const dispatch = useAppDispatch();

  const {
    items: employees,
    loading: empLoading,
    error: empError,
  } = useAppSelector((s: RootState) => s.employees);

  const { records, holidays, loading, error } =
    useAppSelector((s: RootState) => s.attendance);
  
  const { data: settings } = useAppSelector((state) => state.setting);

  // Manual Deduction Modal State
  const [showDeductModal, setShowDeductModal] = useState(false);
  const [deductFromPaidLeave, setDeductFromPaidLeave] = useState(true);
  const [deductionDetails, setDeductionDetails] = useState<{
    empId: number;
    day: number;
    year: number;
    month: number;
    status: string;
    monthlyLimit: number;
    monthlyUsed: number;
    monthlyBalance: number; // Add this
    yearlyBalance: number;
  } | null>(null);
  


  const month = currentDate.getMonth();
  const year = currentDate.getFullYear();
  const totalDays = daysInMonth(month, year);
  const today = new Date();

  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  useEffect(() => {
    if (employees.length === 0) return;
    dispatch(fetchAttendanceData({ month, year, totalDays }));
  }, [month, year, employees, totalDays, dispatch]);

  const handleAttendanceChange = async (
    empId: number,
    day: number,
    newValue: string
  ) => {
    // If Admin selects 'C' or 'HC', intercept for Manual Deduction Logic
    if (newValue === "C" || newValue === "HC") {
       try {
            // 1. Fetch Yearly AND Monthly Balance
            const { data: userData, error: userError } = await supabase
              .from("users")
              .select("leave_allowed, monthly_leave_allowed")
              .eq("id", empId)
              .single();
            
            if (userError) {
              console.error("Error fetching user leave balance:", userError);
              return;
            }

            const yearlyBalance = userData?.leave_allowed || 0;
            // Now using the dedicated DB column for monthly balance
            const monthlyBalance = userData?.monthly_leave_allowed || 0; 

            // Monthly Limit still fetched from settings for display or reference if needed, 
            // but strict balance is now separate.
            const monthlyLimit = settings?.paid_leave_per_month || 0;

            console.log("Deduction Check:", { yearlyBalance, monthlyBalance, monthlyLimit });

            setDeductionDetails({
              empId,
              day,
              year,
              month,
              status: newValue,
              monthlyLimit,
              monthlyUsed: 0, // Not needed for calculation anymore, balance is direct
              monthlyBalance: monthlyBalance, // Pass the direct balance
              yearlyBalance,
            });
            setDeductFromPaidLeave(true); // Default checked
            setShowDeductModal(true);

       } catch (err) {
           console.error("Error in deduction interception:", err);
       }
    } else {
        // Normal update for P, A, HA, etc.
        dispatch(updateAttendance({ empId, year, month, day, status: newValue }));
    }
  };

  const confirmDeduction = async () => {
    if (!deductionDetails) return;

    const { empId, day, year, month, status, yearlyBalance, monthlyBalance } = deductionDetails;
    
    // Explicitly cast to Number to ensure safety
    const currentYearly = Number(yearlyBalance);
    const currentMonthly = Number(monthlyBalance);
    
    // deductionAmount is 1.0 for 'C', 0.5 for 'HC'
    const deductionAmount = status === "C" ? 1.0 : 0.5;

    // Determine availability strictly from balances
    const yearlyAvailable = currentYearly >= deductionAmount;
    const monthlyAvailable = currentMonthly >= deductionAmount;

    // Logic:
    // If Checkbox Checked:
    //   - Try Deduct Yearly (If available).
    //   - Try Deduct Monthly (If available).
    //   - "Independent Check, Single Update"
    
    if (deductFromPaidLeave) {
        const updates: any = {};

        // 1. Prepare Yearly Deduction
        if (yearlyAvailable) {
             const newYearly = currentYearly - deductionAmount;
             updates.leave_allowed = newYearly;
        }

        // 2. Prepare Monthly Deduction
        if (monthlyAvailable) {
             const newMonthly = currentMonthly - deductionAmount;
             updates.monthly_leave_allowed = newMonthly;
        }
        
        // 3. Perform Single Atomic Update if there are changes
        if (Object.keys(updates).length > 0) {
             const { error } = await supabase
                .from("users")
                .update(updates)
                .eq("id", empId);
             
             if (error) {
                 console.error("Failed leave deduction update:", error);
                 toast.error(`Failed to update leave balance: ${error.message}`);
             } else {
                 console.log("Deducted leaves successfully:", updates);
                 toast.success("Leave balance updated!");
             }
        }
    }

    // Update Attendance Status (Always happens)
    dispatch(updateAttendance({ empId, year, month, day, status }));
    setShowDeductModal(false);
    setDeductionDetails(null);
  };
   
    const getWarningMessage = () => {
        if (!deductionDetails) return null;
        if (!deductFromPaidLeave) return null;

        const { yearlyBalance, monthlyBalance, status } = deductionDetails;
        const deductionAmount = status === "C" ? 1.0 : 0.5;

        // Check availability strictly against the amount needed
        const yearlyExhausted = yearlyBalance < deductionAmount;
        const monthlyExhausted = monthlyBalance < deductionAmount;

        // 1. Both Exhausted
        if (yearlyExhausted && monthlyExhausted) {
             return "Yearly and monthly paid leaves are not left so cannot deduct it.";
        }
        
        // 2. Yearly Exhausted, Monthly Remaining
         if (yearlyExhausted && !monthlyExhausted) {
             return "Yearly leave not remaining so only deducted from the monthly leave.";
        }
        
        // 3. Yearly Remaining, Monthly Exhausted
        if (!yearlyExhausted && monthlyExhausted) {
             return "Monthly leave not remaining so only deducted from the yearly leave.";
        }
        
        // 4. Both Remaining -> No Warning
        return null;
    };


  const truncate = (str: string, len: number) =>
    str.length > len ? str.substring(0, len) + "..." : str;

  const generateRecordKey = (
    empId: number,
    year: number,
    month: number,
    day: number
  ) => `${empId}-${year}-${month}-${day}`;

  const formatLocalDate = (date: Date) =>
    date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const isNextButtonVisible = month < currentMonth || year < currentYear;

  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timeout);
  }, [searchTerm]);

  const filteredEmployees = employees.filter((emp) =>
    `${emp.first_name} ${emp.last_name}`
      .toLowerCase()
      .includes(debouncedSearch.toLowerCase())
  );
  const [usersPerPage, setUsersPerPage] = useState(10); // default entries
const totalPages = Math.ceil(filteredEmployees.length / usersPerPage);
const startIndex = (currentPage - 1) * usersPerPage;

  const currentEmployees = filteredEmployees.slice(
    startIndex,
    startIndex + usersPerPage
  );

  const handleMonthChange = (newMonth: number) => {
    setCurrentDate(new Date(year, month + newMonth, 1)); // Corrected logic
    setCurrentPage(1);
  };

  const handleYearChange = (newYear: number) => {
    setCurrentDate(new Date(newYear, month, 1));
    setCurrentPage(1);
  };

  const [reporting_M, setReporting_M] = useState(false);
  const [reporting_Y, setReporting_Y] = useState(false);

  const capitalize = (str: any) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

  // ==========================================================
  // 🔹 VIEW PLAN & UPDATE LOGIC
  // ==========================================================
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedEmpForView, setSelectedEmpForView] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const [viewRecord, setViewRecord] = useState<any>(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Nested Modals State
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [showWorkLogModal, setShowWorkLogModal] = useState(false);
  const [showActivityViewModal, setShowActivityViewModal] = useState(false);
  const [showUpdateViewModal, setShowUpdateViewModal] = useState(false);


  // Helper Functions (Copied from EmployeeAttendancePage)
  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, "0");
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const formatTimeOnly = (dateStr?: string | null) => {
    if (!dateStr) return "N/A";
    const hasTimezone = /Z|[+-]\d{2}:?\d{2}$/.test(dateStr);
    const date = new Date(hasTimezone ? dateStr : `${dateStr}Z`);
    if (isNaN(date.getTime())) return "Invalid Date";
    return date.toLocaleTimeString("en-US", { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      timeZone: 'Asia/Kolkata' 
    });
  };

  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return "Ongoing";
    const hasTimezoneS = /Z|[+-]\d{2}:?\d{2}$/.test(start);
    const hasTimezoneE = /Z|[+-]\d{2}:?\d{2}$/.test(end);
    const startTime = new Date(hasTimezoneS ? start : `${start}Z`).getTime();
    const endTime = new Date(hasTimezoneE ? end : `${end}Z`).getTime();
    let diff = Math.floor((endTime - startTime) / 1000);
    if (diff < 0) diff = 0;
    return formatTime(diff);
  };

  const calculateWorkLogs = (record: any) => {
    if (!record?.day_start_at) return [];
    const logs: { start: string; end: string | null }[] = [];
    let currentStart = record.day_start_at;
    const breakLogs = record.break_logs && Array.isArray(record.break_logs) ? record.break_logs : [];

    breakLogs.forEach((breakLog: any) => {
      if (breakLog.start) {
        logs.push({ start: currentStart, end: breakLog.start });
        if (breakLog.end) {
          currentStart = breakLog.end;
        } else {
          currentStart = ""; 
        }
      }
    });

    if (currentStart) {
      logs.push({ start: currentStart, end: record.clock_out || null });
    }
    return logs;
  };

  const fetchViewRecord = async (empId: number, date: Date) => {
    setViewLoading(true);
    setViewRecord(null);
    try {
      const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .split("T")[0];

      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", empId)
        .eq("date", localDate)
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Error fetching view record:", error);
      }
      setViewRecord(data || null);
    } catch (err) {
      console.error("Fetch view error:", err);
    } finally {
      setViewLoading(false);
    }
  };

  const handleViewClick = (emp: any) => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    setSelectedEmpForView({
      id: emp.id,
      name: `${emp.first_name} ${emp.last_name}`,
    });
    setViewDate(yesterday);
    setShowViewModal(true);
    fetchViewRecord(emp.id, yesterday);
  };

  const handleViewDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedEmpForView) return;
    const newDate = new Date(e.target.value);
    setViewDate(newDate);
    fetchViewRecord(selectedEmpForView.id, newDate);
  };


  return (
    <>
      <div className="">
        <div className="main-heading">
          <div className="row">
            <div className="col-lg-12">
              <h1>Attendance </h1>
              <p>Daily attendance summary</p>
            </div>
          </div>
        </div>

        <div className="tableMain">
          {/* Top Controls */}
          <div className="row g-3 align-items-center custHeadingHead">
            <div className="col-auto d-flex gap-2 align-items-center justify-item-center">
              {/* Previous Button */}
              <button
                onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                className="preNXTBtnAtt"
              >
                <img src={IMAGES.PreviousArrow} alt="Previous" />
              </button>

              {/* Next Button */}
              {isNextButtonVisible ? (
                <button
                  onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                  className="preNXTBtnAtt"
                >
                  <img src={IMAGES.NextArrow} alt="Next" />
                </button>
              ) : (
                <div />
              )}

              {/* Current Month-Year */}
              <h2 className="fw-bold manthNameBx">
                {new Date(0, month).toLocaleString("default", {
                  month: "long",
                })}{" "}
                {year}
              </h2>
            </div>
             {/* PROCESS BUTTON */}
            <div className="col-auto">
                 
            </div>

            {/* mark */}
             <select
      id="entriesSelect"
      className="form-select form-select-sm"
      style={{ width: "80px" }}
      value={usersPerPage}
      onChange={(e) => {
        setUsersPerPage(Number(e.target.value));
        setCurrentPage(1); // reset to first page
      }}
    >
      <option value={5}>5</option>
      <option value={10}>10</option>
      <option value={25}>25</option>
      <option value={50}>50</option>
      <option value={100}>100</option>
    </select>
  
            

            {/* Right Controls */}
            <div className="col-auto ms-auto d-flex gap-2">
              {/* ✅ Custom Month Dropdown */}
              <div
                className={
                  reporting_M
                    ? "selectBox active form-control show"
                    : "selectBox active form-control"
                }
                onClick={() => setReporting_M(!reporting_M)}
              >
                {/* 👇 Month Name Show Karega (Number Nahi) */}
                <div className="selectBox__value">
                  {new Date(0, month).toLocaleString("default", {
                    month: "long",
                  })}
                </div>

                {reporting_M && (
                  <div className="dropdown-menu" id="style-5">
                    {Array.from({ length: 12 }, (_, i) => (
                      <button
                        type="button"
                        key={i}
                        value={i}
                        className={`dropdown-item ${
                          month === i ? "active" : ""
                        }`}
                        onClick={() => {
                          handleMonthChange(i);
                          setReporting_M(false); // close dropdown after select
                        }}
                      >
                        {new Date(0, i).toLocaleString("default", {
                          month: "long",
                        })}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* ✅ Year Dropdown */}

              {/* ✅ Custom Year Dropdown */}
              {/* ✅ Custom Year Dropdown */}
              <div
                className={
                  reporting_Y
                    ? "selectBox active form-control show"
                    : "selectBox active form-control"
                }
                onClick={() => setReporting_Y(!reporting_Y)}
              >
                {/* Selected Year Display */}
                <div className="selectBox__value">{year}</div>

                {reporting_Y && (
                  <div className="dropdown-menu" id="style-5">
                    {Array.from({ length: 6 }, (_, i) => {
                      const yr = currentYear - i;
                      return (
                        <button
                          type="button"
                          key={yr}
                          value={yr}
                          className={`dropdown-item ${
                            year === yr ? "active" : ""
                          }`}
                          onClick={() => {
                            handleYearChange(yr); // ✅ Year change
                            setReporting_Y(false); // ✅ Dropdown close after select
                          }}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Search Box */}
              <div className="position-relative">
                <Search
                  className="position-absolute top-50 translate-middle-y ms-2 text-secondary"
                  size={18}
                />
                <input
                  type="text"
                  placeholder=" Search employee..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="form-control input-search-box"
                />
              </div>
            </div>
          </div>

          {/* Table */}
          {empLoading && (     <div className="d-flex justify-content-center align-items-center py-5">
    <Oval
      height={50}
      width={50}
      color="#0d6efd"
      secondaryColor="#e0e0e0"
      strokeWidth={4}
      strokeWidthSecondary={4}
      visible={true}
      ariaLabel="loading"
    />
  </div>)}
          {empError && <p className="text-danger">Error: {empError}</p>}
          {loading && (
              <div className="d-flex justify-content-center align-items-center py-5">
    <Oval
      height={50}
      width={50}
      color="#0d6efd"
      secondaryColor="#e0e0e0"
      strokeWidth={4}
      strokeWidthSecondary={4}
      visible={true}
      ariaLabel="loading"
    />
  </div>
          )}
          {error && <p className="text-danger">Error: {error}</p>}

          {!empLoading && !empError && currentEmployees.length > 0 && (
            <div
              className="table-responsive rounded attendTable mb-4"
              id="style-5"
            >
              <table className="table table-bordered table-sm  text-center">
                <thead className="table-light sticky-top">
                  <tr>
                    <th
                      style={{
                        position: "sticky",
                        left: 0,
                        zIndex: 3,
                      }}
                    >
                      Sr No.
                    </th>
                    <th
                      style={{
                        position: "sticky",
                        left: "75px",
                        zIndex: 2,
                      }}
                    >
                      Employees Name
                    </th>
                    <th
                      className="text-center"
                      style={{
                        position: "sticky",
                        left: "235px", // 75 + 160 (Name width)
                        zIndex: 3,
                        minWidth: "50px",
                        maxWidth: "55px",
                        background: "#f8f9fa",
                        overflow: "revert",
                      }}
                    >
                      <img src={IMAGES.ViewDetailsIcon} alt="View" style={{ width: '21px', height: '21px' }} />
                    </th>
                    {Array.from({ length: totalDays }, (_, i) => {
                      const date = new Date(year, month, i + 1);
                      const weekday = date.toLocaleString("default", {
                        weekday: "short",
                      });
                      const dateStr = formatLocalDate(date);
                      const isHolidayOrWeekend = holidays.includes(dateStr);
                      return (
                        <th
                          key={i}
                          className={`text-center ${
                            isHolidayOrWeekend
                              ? "bg-danger-subtle text-danger"
                              : "bg-white1"
                          }`}
                        >
                          {i + 1}
                          <br />
                          <small className="text-muted">{weekday}</small>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {currentEmployees.map((emp, rowIdx) => (
                    <tr
                      key={emp.id}
                      className={rowIdx % 2 === 0 ? "bg-white" : "table-light"}
                    >
                      <td
                        className="fixed-col sticky-col"
                        style={{
                          left: 0,
                          zIndex: 3,
                          minWidth: "40px",
                          maxWidth: "40px",
                          textAlign: "center",
                          background: "#fff",
                        }}
                      >
                        {startIndex + rowIdx + 1}
                      </td>
                      <td
                        className="fixed-col sticky-col"
                        style={{
                          left: "75px", // offset by width of first column
                          zIndex: 2,
                          minWidth: "130px",
                          maxWidth: "160px",
                          textAlign: "left",
                          paddingLeft: "8px",
                          background: "#fff",
                        }}
                      >
                        {truncate(
                          `${capitalize(emp.first_name)} ${
                            emp.last_name
                          }`,
                          18
                        )}
                      </td>
                      <td
                        className="fixed-col sticky-col text-center"
                        style={{
                          left: "235px",
                          zIndex: 3,
                          minWidth: "55px",
                          maxWidth: "50px",
                          background: "#fff",
                          cursor: "pointer",
                        }}
                      >
                        <button
                          className="border-0 bg-transparent p-0"
                          onClick={() => handleViewClick(emp)}
                          title="View Plan & Update"
                        >
                          <img src={IMAGES.ViewDetailsIcon} alt="View" style={{ width: "21px", height: "21px" }} />
                        </button>
                      </td>
                      {Array.from({ length: totalDays }, (_, i) => {
                        const day = i + 1;
                        const key = generateRecordKey(emp.id, year, month, day);
                        const date = new Date(year, month, day);
                        const dateStr = formatLocalDate(date);
                        const disabled = date > today;
                        const isHolidayOrWeekend = holidays.includes(dateStr);

                        
                        // Defensive Coding: Check if records exist and is an object
                        const record = records && records[key] ? records[key] : null; 
                        // Handle legacy string state if Redux didn't clear
                        const statusValue = typeof record === 'object' ? record?.status : (typeof record === 'string' ? record : "");

                        const value =
                          statusValue ||
                          (isHolidayOrWeekend ? "H" : "");
                        
                        if (["H"].includes(value)) {
                            return (
                                <td key={i}>
                                    <select
                                        disabled
                                        className={`form-select form-select-sm ${
                                            value === "H" ? "bg-danger-subtle text-danger" : ""
                                        }`}
                                        value={value}
                                    >
                                        <option value={value}>{value}</option>
                                    </select>
                                </td>
                            )
                        }

                        return (
                          <td key={i}>
                            <select
                              disabled={disabled}
                              className={`form-select form-select-sm ${
                                value === "P"
                                  ? "bg-success-subtle text-success"
                                  : value === "A" || value === "HA"
                                  ? "bg-danger-subtle text-danger"
                                  : value === "C" || value === "HC"
                                  ? "bg-info-subtle text-info"
                                  : ""
                              }`}
                              value={value}
                              onChange={(e) => {
                                const newValue = e.target.value;
                                handleAttendanceChange(emp.id, day, newValue); // update Redux
                              }}
                            >
                              {!value && <option value="">-</option>}
                              <option value="P">P</option>
                              <option value="A">A</option>
                              <option value="C">C</option>
                              <option value="HA">HA</option>
                              <option value="HC">HC</option>
                            </select>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
         <div className="row align-items-center cusPaginationAtt">
  {/* Show entries selector */}
  <div className="col-auto d-flex align-items-center gap-2">
  
    <select
      id="entriesSelect"
      className="form-select form-select-sm"
      style={{ width: "80px" }}
      value={usersPerPage}
      onChange={(e) => {
        setUsersPerPage(Number(e.target.value));
        setCurrentPage(1); // reset to first page
      }}
    >
      <option value={5}>5</option>
      <option value={10}>10</option>
      <option value={25}>25</option>
      <option value={50}>50</option>
      <option value={100}>100</option>
    </select>
  </div>

  {/* Showing X–Y of Z entries */}
  <div className="col-auto d-flex gap-2">
    <p className="mb-0 showingP">
      Showing {startIndex + 1}–
      {Math.min(startIndex + usersPerPage, filteredEmployees.length)} of{" "}
      {filteredEmployees.length} entries
    </p>
  </div>

  {/* Pagination controls */}
  <div className="col-auto ms-auto d-flex gap-2">
    {totalPages > 0 && (
      <div className="d-flex justify-content-center align-items-center gap-3">
        <button
          className="preNXTBtnAtt"
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((p) => p - 1)}
        >
          <img src={IMAGES.PreviousArrow} alt="Previous Icon" />
        </button>
        <span>
          {currentPage} of {totalPages}
        </span>
        <button
          className="preNXTBtnAtt"
          disabled={currentPage === totalPages}
          onClick={() => setCurrentPage((p) => p + 1)}
        >
          <img src={IMAGES.NextArrow} alt="Next Icon" />
        </button>
      </div>
    )}
  </div>
</div>


          {!empLoading && !empError && filteredEmployees.length === 0 && (
            <p className="text-center text-muted mt-4">No employees found.</p>
          )}
        </div>
      </div>

      {/* MANUAL DEDUCTION CONFIRMATION MODAL */}
      <Modals
        open={showDeductModal}
        onClose={() => setShowDeductModal(false)}
        title="Confirm Paid Leave Deduction"
      >
        <div className="p-3">
             {deductionDetails && (
                 <>
                    <div className="form-check mb-3">
                        <input 
                            className="form-check-input" 
                            type="checkbox" 
                            id="deductCheck"
                            checked={deductFromPaidLeave}
                            onChange={(e) => setDeductFromPaidLeave(e.target.checked)}
                        />
                        <label className="form-check-label fw-bold" htmlFor="deductCheck">
                            Deduct from paid leave?
                        </label>
                    </div>

                    <div className="mb-3">
                         <div className="d-flex justify-content-between mb-1">
                             <span>Monthly Paid Leaves Left:</span>
                             <span className={deductionDetails.monthlyBalance <= 0 ? "text-danger fw-bold" : "text-success"}>
                                 {deductionDetails.monthlyBalance.toFixed(1)} / {deductionDetails.monthlyLimit}
                             </span>
                         </div>
                         <div className="d-flex justify-content-between">
                             <span>Yearly Paid Leaves Left:</span>
                             <span className={deductionDetails.yearlyBalance <= 0 ? "text-danger fw-bold" : "text-success"}>
                                 {deductionDetails.yearlyBalance.toFixed(1)}
                             </span>
                         </div>
                    </div>

                    {/* Dynamic Warning */}
                    {deductFromPaidLeave && getWarningMessage() && (
                         <div className="alert alert-warning p-2 mt-2" role="alert">
                             <small>
                                 <strong>Warning:</strong> {getWarningMessage()}
                             </small>
                         </div>
                    )}

                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <button className="btn btn-secondary btn-sm" onClick={() => setShowDeductModal(false)}>Cancel</button>
                        <button className="btn btn-primary btn-sm" onClick={confirmDeduction}>Confirm Update</button>
                    </div>
                 </>
             )}
        </div>
      </Modals>

      {/* VIEW PLAN & UPDATE MODAL */}
      <Modals
        open={showViewModal}
        onClose={() => setShowViewModal(false)}
        title={`Status: ${selectedEmpForView?.name || "Employee"}`}
      >
        <div className="p-3">
          {/* Date Selector */}
          <div className="d-flex justify-content-between align-items-center mb-4">
            <span className="fw-bold">Select Date:</span>
            <input
              type="date"
              className="form-control form-control-sm w-auto"
              value={viewDate.toISOString().split("T")[0]}
              max={new Date().toISOString().split("T")[0]}
              onChange={handleViewDateChange}
            />
          </div>
 
          {viewLoading ? (
            <div className="d-flex justify-content-center py-4">
              <Oval
                height={40}
                width={40}
                color="#0d6efd"
                secondaryColor="#e0e0e0"
                strokeWidth={4}
                strokeWidthSecondary={4}
                visible={true}
                ariaLabel="loading"
              />
            </div>
          ) : (
            <div className="p-1">
              {(() => {
                const formattedViewDate = viewDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
                const isViewDateHolidayOrWeekend =
                  holidays.includes(formattedViewDate) || viewDate.getDay() === 0;

                const hasLogs = viewRecord && (
                  viewRecord.day_start_at || ["P", "HA", "HC", "L"].includes(viewRecord.status)
                );

                if (hasLogs) {
                  const isPastDate = (d: Date) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    return d < today;
                  };

                  const isPastUnfinished = 
                    isPastDate(viewDate) && 
                    viewRecord.day_start_at && 
                    !viewRecord.clock_out;

                  return (
                    <div>
                      <div className="row mb-3">
                        <div className="col-6 ">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>Status:</strong>{" "}
                            <span
                              className={
                                viewRecord.status === "P"
                                  ? "text-success"
                                  : ["A", "HA"].includes(viewRecord.status)
                                  ? "text-danger"
                                  : "text-info"
                              }
                            >
                              {viewRecord.status || (viewRecord.clock_out ? "Present" : "Day not ended")}
                            </span>
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>Working Time:</strong>{" "}
                            <span className="d-flex justify-content-end align-items-center gap-1">
                              {viewRecord.day_start_at
                                ? viewRecord.clock_out
                                  ? formatTime(viewRecord.total_work_seconds)
                                  : isPastUnfinished ? (
                                      <span className="text-danger small fw-bold">Leaving for the day not clicked</span>
                                  ) : "Ongoing"
                                : formatTime(viewRecord.total_work_seconds || 0)}
                              <button
                                className="border-0 bg-transparent p-0"
                                onClick={() => {
                                  setShowWorkLogModal(true)
                                  setShowViewModal(false)
                                }}
                                title="View Work Details"
                              >
                                <img src={IMAGES.ViewDetailsIcon} alt="View" />
                              </button>
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="row mb-3">
                        <div className="col-6">
                            <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>Day Start Time:</strong>{" "}
                            {formatTimeOnly(viewRecord.day_start_at)}
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>Day End Time:</strong>{" "}
                            {viewRecord.day_start_at
                              ? viewRecord.clock_out
                                ? formatTimeOnly(viewRecord.clock_out)
                                : "Day Not Ended"
                              : "N/A"}
                          </div>  
                        </div>
                      </div>
                      <div className="row mb-3">
                        <div className="col-6">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>Breaks Taken:</strong> {viewRecord.breaks_count}
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>Total Break Time:</strong>{" "}
                            <span className="d-flex justify-content-end align-items-center gap-1">
                              {formatTime(viewRecord.total_break_seconds)}
                              {viewRecord.break_logs &&
                                Array.isArray(viewRecord.break_logs) &&
                                viewRecord.break_logs.length > 0 && (
                                  <button
                                    className="border-0 bg-transparent p-0"
                                    onClick={() => {setShowBreakModal(true)
                                      setShowViewModal(false)
                                    }}
                                    title="View Break Details"
                                  >
                                    <img src={IMAGES.ViewDetailsIcon} alt="View" />
                                  </button>
                                )}
                            </span>
                          </div>  
                        </div>
                      </div>
     
                      {/* Activity & Updates Section */}
                      <div className="row">
                        <div className="col-6">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>View Activity:</strong>
                            <button
                              className="border-0 bg-transparent p-0"
                              onClick={() => {setShowActivityViewModal(true)
                                setShowViewModal(false)
                              }}
                              title="View Activities"
                            >
                              <img src={IMAGES.ViewDetailsIcon} alt="View" />
                            </button>
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                            <strong>View Updates:</strong>
                            <button
                              className="border-0 bg-transparent p-0"
                              onClick={() => {setShowUpdateViewModal(true)
                                setShowViewModal(false)
                              }}
                              title="View Daily Updates"
                            >
                              <img src={IMAGES.ViewDetailsIcon} alt="View" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  // Fallback Messages
                  
                  // Helper to compare dates (ignoring time)
                  const sameDay = (d1: Date, d2: Date) => 
                      d1.getFullYear() === d2.getFullYear() &&
                      d1.getMonth() === d2.getMonth() &&
                      d1.getDate() === d2.getDate();

                  const isViewDateToday = sameDay(viewDate, new Date());

                  return (
                    <div className="text-center">
                      {isViewDateHolidayOrWeekend ? (
                        <h3 className="text-primary fs-5 m-0 alert alert-primary py-2 w-50 m-auto">
                          {viewDate.getDay() === 0 ? "Weekend" : "Holiday"}
                        </h3>
                      ) : viewRecord?.status === "C" ? (
                        <h3 className="text-info font-size-large fs-5 m-0 alert alert-info py-2 w-50 m-auto">
                          Casual Leave for the day
                        </h3>
                      ) : isViewDateToday ? (
                        <h3 className="text-secondary fs-5 m-0 alert alert-secondary py-2 w-50 m-auto">
                           Day Not Started
                        </h3>
                      ) : (
                        <h3 className="text-danger fs-5 m-0 alert alert-danger py-2 w-50 m-auto">
                          Absent for the day
                        </h3>
                      )}
                    </div>
                  );
                }
              })()}
            </div>
          )}
        </div>
      </Modals>
 
      {/* Break Details Modal */}
      <Modals
        open={showBreakModal}
        onClose={() => {
          setShowBreakModal(false)
          setShowViewModal(true)}}
        title="Break Details"
        disableBackdropClick={false}
      >
        <div className="p-0 tableMain m-3">
          {viewRecord?.break_logs &&
          Array.isArray(viewRecord.break_logs) &&
          viewRecord.break_logs.length > 0 ? (
            <div className="table-responsive rounded attendTable mb-2 mt-2">
              <table className="table table-bordered mb-0 table-sm text-center employeeTble">
                <thead className="bg-light">
                  <tr>
                    <th>Break No.</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {viewRecord.break_logs.map((log: any, index: number) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{formatTimeOnly(log.start)}</td>
                      <td>
                        {log.end ? (
                          formatTimeOnly(log.end)
                        ) : (
                          <span className="text-warning fw-bold">Ongoing</span>
                        )}
                      </td>
                      <td>{calculateDuration(log.start, log.end)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-muted">
              No detailed logs available.
            </p>
          )}
        </div>
      </Modals>
 
      {/* Work Log Details Modal */}
      <Modals
        open={showWorkLogModal}
        onClose={() => {
          setShowWorkLogModal(false)
          setShowViewModal(true)
        }}
        title="Work Log Details"
        disableBackdropClick={false}
      >
        <div className="p-0 tableMain m-3">
          {viewRecord ? (
            <div className="table-responsive rounded attendTable mb-2 mt-2">
              <table className="table table-bordered mb-0 table-sm text-center employeeTble">
                <thead className="bg-light">
                  <tr>
                    <th>Segment No.</th>
                    <th>Start Time</th>
                    <th>End Time</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {calculateWorkLogs(viewRecord).map((log, index) => {
                    const isPastDate = (d: Date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return d < today;
                    };
                    const isPastUnfinished = 
                      viewRecord &&
                      isPastDate(viewDate) && 
                      viewRecord.day_start_at && 
                      !viewRecord.clock_out;

                    return (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{formatTimeOnly(log.start)}</td>
                      <td>
                        {log.end ? (
                          formatTimeOnly(log.end)
                        ) : isPastUnfinished ? (
                          <span className="text-danger">Not calculated</span>
                        ) : (
                          <span className="text-success fw-bold">Ongoing</span>
                        )}
                      </td>
                      <td>
                        {log.end 
                          ? calculateDuration(log.start, log.end) 
                          : isPastUnfinished 
                          ? "Not calculated" 
                          : calculateDuration(log.start, log.end)}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-muted">No details available.</p>
          )}
        </div>
      </Modals>
 
      {/* View Activity Modal */}
      <Modals
        open={showActivityViewModal}
        onClose={() => {setShowActivityViewModal(false)
          setShowViewModal(true)
        }}
        title="Daily Activities"
        disableBackdropClick={false}
      >
        <div className="p-3">
          {viewRecord?.daily_plans ? (
            <div
              className="d-flex flex-column gap-3"
              style={{ maxHeight: "60vh", overflowY: "auto" }}
            >
              {viewRecord.daily_plans
                .split("|||")
                .map((plan: string, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 border rounded bg-light position-relative"
                  >
                    <span
                      className="position-absolute top-0 start-0 text-white d-flex justify-content-center align-items-center"
                      style={{
                        width: "24px",
                        height: "24px",
                        borderRadius: "6px 0 6px 0",
                        fontSize: "12px",
                        fontWeight: "bold",
                        background: "#08a8a8",
                      }}
                    >
                      {idx + 1}
                    </span>
                    <div
                      style={{
                        whiteSpace: "pre-wrap",
                        marginTop: "10px",
                        wordBreak: "break-word",
                      }}
                    >
                      {plan}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-4 bg-light rounded">
              <h5 className="text-muted mb-0">Empty Activity</h5>
            </div>
          )}
        </div>
      </Modals>
 
      {/* View Updates Modal */}
      <Modals
        open={showUpdateViewModal}
        onClose={() => {setShowUpdateViewModal(false)
          setShowViewModal(true)
        }}
        title="Daily Updates"
        disableBackdropClick={false}
      >
        <div className="p-3">
          {viewRecord?.daily_updates ? (
            <div className="p-3 bg-light rounded border">
              <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>
                {viewRecord.daily_updates}
              </p>
            </div>
          ) : (
            <div className="text-center py-4 bg-light rounded">
              <h5 className="text-muted mb-0">Empty Update</h5>
            </div>
          )}
        </div>
      </Modals>
    </>
  );
}

export default AttendanceManagmentPage;
