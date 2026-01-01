import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addLeave, fetchLeaves } from "../../store/leaveSlice";
import type { RootState } from "../../store";
import Modals from "../../components/Modals";
import { IMAGES } from "../../assets/images";
import { supabase } from "../../supabase/supabaseClient";

import toast from "react-hot-toast";


interface LeaveDate {
  date: string;
  is_half_day: boolean;
}



const EmployeeLeavesDocumentsPage = () => {
  const dispatch = useDispatch<any>();
  const { user } = useSelector((state: RootState) => state.auth);
  const { leaves, loading } = useSelector((state: RootState) => state.leave);

  const [openLeaveModal, setOpenLeaveModal] = useState(false);
  const [leaveType, setLeaveType] = useState("");
  const [reason, setReason] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [leaveDates, setLeaveDates] = useState<LeaveDate[]>([]);
  const [selectedLeave, setSelectedLeave] = useState<any | null>(null);
  const [rejectedReason, setRejectedReason] = useState("");

  const [markedDays, setMarkedDays] = useState<number[]>([]); // day.id store karega jo cancel mark kiya
  const [restrictedDates, setRestrictedDates] = useState<string[]>([]);
  // Pagination states
const [currentPage, setCurrentPage] = useState(1);
const [itemsPerPage] = useState(5); // show 5 rows per page


  useEffect(() => {
    const fetchRestrictedDates = async () => {
      if (!leaveDates.length) return;

      // 1️⃣ Get active rule
      const { data: rules } = await supabase
        .from("restricted_leave_rules")
        .select("*")
        .is("effective_to", null)
        .limit(1);

      if (!rules?.length) return;
      const rule = rules[0];

      // 2️⃣ Get all holidays
      const { data: holidays } = await supabase
        .from("holidays")
        .select("date, type");

      if (!holidays) return;

      // 3️⃣ Check each leave date against restricted rule
      const restricted: string[] = [];

      leaveDates.forEach((ld) => {
        const dateObj = new Date(ld.date);

        holidays.forEach((h) => {
          const holidayDate = new Date(h.date);

          // Agar khud hi holiday hai → skip restriction
          if (dateObj.toDateString() === holidayDate.toDateString()) {
            return;
          }

          // Check day before or after
          const dayBefore = new Date(holidayDate);
          dayBefore.setDate(holidayDate.getDate() - 1);

          const dayAfter = new Date(holidayDate);
          dayAfter.setDate(holidayDate.getDate() + 1);

          // Leave date is one day before/after holiday
          const isNearHoliday =
            dateObj.toDateString() === dayBefore.toDateString() ||
            dateObj.toDateString() === dayAfter.toDateString();

          if (!isNearHoliday) return;

          // ✅ Extra check: ensure this "side day" is not itself a holiday
          const isSideDayHoliday = holidays.some(
            (hh) => new Date(hh.date).toDateString() === dateObj.toDateString()
          );
          if (isSideDayHoliday) return;

          // Rule checks
          if (
            rule.rule_type === "NEAR_HOLIDAY" &&
            (h.type === "public" || h.type === "optional")
          ) {
            restricted.push(ld.date);
          } else if (rule.rule_type === "NEAR_HOLIDAY_WEEKEND") {
            // Restrict near public/optional/weekend
            restricted.push(ld.date);
          }
        });
      });

      setRestrictedDates(restricted);
    };

    fetchRestrictedDates();
  }, [leaveDates]);


  const today = new Date();
const formatDate = (d: Date) => d.toISOString().split("T")[0];

let minDate = formatDate(today); // Default for Sick Leave
if (leaveType === "Casual") {
  const casualStart = new Date();
  casualStart.setDate(today.getDate() + 7);
  minDate = formatDate(casualStart);
}



  const capitialize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

  useEffect(() => {
    if (user?.id) dispatch(fetchLeaves(user.id));
  }, [user, dispatch]);

  const [totalAllowedLeaves, setTotalAllowedLeaves] = useState(0);
  const [userRemainingLeaves, setUserRemainingLeaves] = useState(0);

  // ✅ Fetch Settings & User Data
  useEffect(() => {
    const fetchData = async () => {
      if (!user?.id) return;

      // 1. Get Common Total Leaves from Settings (Current Year's Value)
      const { data: settings } = await supabase
        .from("settings")
        .select("common_leaves_allowed_this_year")
        .eq("id", 1)
        .single();

      if (settings) {
        setTotalAllowedLeaves(settings.common_leaves_allowed_this_year || 0);
      }

      // 2. Get User's Specific Remaining Leaves
      const { data: userData } = await supabase
        .from("users")
        .select("leave_allowed")
        .eq("id", user.id)
        .single();

      if (userData) {
        setUserRemainingLeaves(userData.leave_allowed);
      }
    };

    fetchData();
  }, [user]);

  // ✅ Calculate Consumed Leaves
  const consumedLeaves = useMemo(() => {
    let consumed = 0;
    leaves.forEach((leave: any) => {
      if (leave.status === "approved") {
        leave.leave_days.forEach((day: any) => {
          consumed += day.is_half_day ? 0.5 : 1;
        });
      }
    });
    return consumed;
  }, [leaves]);

  // Generate dates between fromDate and toDate
  useEffect(() => {
    if (!fromDate || !toDate) {
      setLeaveDates([]);
      return;
    }

   


    const start = new Date(fromDate);
    const end = new Date(toDate);
    const dates: LeaveDate[] = [];
    let current = new Date(start);

    while (current <= end) {
      dates.push({
        date: current.toISOString().split("T")[0],
        is_half_day: false,
      });
      current.setDate(current.getDate() + 1);
    }

    setLeaveDates(dates);
  }, [fromDate, toDate]);

  // ✅ Cancel All
  const handleCancelAll = async (leave: any) => {
    if (!user) return;
    const today = new Date();

    // future ke din filter karo
    const futureIds = leave.leave_days
      .filter((d: any) => new Date(d.date) >= today)
      .map((d: any) => d.id);

    if (futureIds.length === 0) {
      alert("No future leave days to cancel.");
      return;
    }

    // sab days cancel
    const { error: dayError } = await supabase
      .from("leave_days")
      .update({ leave_status: "cancelled" })
      .in("id", futureIds);

    if (dayError) {
      console.error(dayError);
      return;
    }

    // application bhi cancel ho jaye
    const { error: appError } = await supabase
      .from("leave_applications")
      .update({ status: "cancelled" })
      .eq("id", leave.id);

    if (appError) {
      console.error(appError);
      return;
    }

    // UI update
    dispatch(fetchLeaves(user.id));
    setSelectedLeave(null);
  };

  // const handleCancelDay = async (day: any, leaveId: number) => {
  //   const today = new Date();

  //   if (new Date(day.date) < today) {
  //     alert("Cannot cancel past days");
  //     return;
  //   }

  //   const { error } = await supabase
  //     .from("leave_days")
  //     .update({ leave_status: "cancelled" })
  //     .eq("id", day.id);

  //   if (error) {
  //     console.error(error);
  //     return;
  //   }

  //   // Sirf day cancel hoga, application ka status change nahi karna
  //   dispatch(fetchLeaves(user.id));
  // };

  const toggleHalfDay = (index: number) => {
    setLeaveDates((prev) =>
      prev.map((d, i) =>
        i === index ? { ...d, is_half_day: !d.is_half_day } : d
      )
    );
  };
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);
  const handleCloseLeaveModal = () => {
    setOpenLeaveModal(false);
    setLeaveType("");
    setReason("");
    setFromDate("");
    setToDate("");
    setLeaveDates([]);
    setFeedback(null); // clear messages
  };

  const handleSubmitLeave = async () => {

     const from = new Date(fromDate);
  const to = new Date(toDate);

  if (leaveType === "Casual") {
    const minCasual = new Date();
    minCasual.setDate(today.getDate() + 7);
    if (from < minCasual) {
      return toast.error("For Casual Leave, you can only apply from 7 days after today.");
    }
  } else if (leaveType === "Sick") {
    if (from < today) {
      return toast.error("For Sick Leave, past dates cannot be applied.");
    }
  }

  if (to < from) return toast.error("End date cannot be before start date");
    if (!leaveType || !fromDate || !toDate || !reason) {
      setFeedback({
        type: "error",
        msg: "Please fill all fields before submitting.",
      });
      return;
    }

    try {
      const result = await dispatch(
        addLeave({
          employee_id: user?.id,
          leave_type: leaveType,
          reason,
          dates: leaveDates,
          
        }) as any
      );

      if (result.error) {
        setFeedback({ type: "error", msg: "Something went wrong." });
      } else {
        setFeedback({
          type: "success",
          msg: "Leave submitted successfully ✅",
        });

        // 2 sec baad modal band & reset
        setTimeout(() => {
          handleCloseLeaveModal();
        }, 2000);
      }
    } catch (err: any) {
      setFeedback({ type: "error", msg: "Unexpected error: " + err.message });
    }
  };

   useEffect(() => {
  window.scrollTo({ top: 0, behavior: "smooth" });
}, [currentPage]);

  return (
    <>
      <div className="main-heading">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 mb-4">
          <div>
            <h1>Leave Management</h1>
            <p>Track salary reports and updates</p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              className="cusMainBTN px-3"
              onClick={() => setOpenLeaveModal(true)}
            >
              <img src={IMAGES.PlusButtonIcon} alt="Plus Icon" /> &nbsp; Request
              Leave
            </button>
          </div>
        </div>
      </div>

      <div className="ser-part mb-3">
        <div className="row">
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  {totalAllowedLeaves} <span>Total Leaves</span>
                </h2>
                <div className="img-bg ml-auto">
                  <img src={IMAGES.TotalLeaveIcon} alt="" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box totalholidayBg">
              <div className="head-sec">
                <h2>
                  {userRemainingLeaves} <span>Remaining</span>
                </h2>
                <div className="img-bg img-totalholiday ml-auto">
                  <img src={IMAGES.ClockRemainingIcon} alt="" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box img-PresentBg">
              <div className="head-sec">
                <h2>
                  {consumedLeaves} <span>Consumed</span>
                </h2>
                <div className="img-bg img-Present ml-auto">
                  <img src={IMAGES.ConsumedTickIcon} alt="" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leave History Table */}
      <div className="tableMain">
        <div className="table-responsive rounded mb-4 attendTable" id="style-5">
          <table className="table table-bordered mb-0">
            <thead className="table-light">
              <tr>
                <th>Type</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Applied On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
            {leaves.length > 0 ? (
  leaves
    .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
    .map((leave: any, idx: number) => {
      const formattedDate = leave.applied_at
        ? new Date(leave.applied_at).toLocaleDateString()
        : "-";

      return (
        <tr
          key={leave.id}
          className={idx % 2 === 0 ? "" : "table-light"}
        >
          <td className="fw-semibold">{leave.leave_type}</td>

          <td className="text-truncate" style={{ maxWidth: "200px" }}>
            {leave.reason.length > 50 ? (
              <>
                {capitialize(leave.reason.slice(0, 50))}...
                <button
                  className="btn btn-link p-0 ms-1 text-primary"
                  style={{ fontSize: "0.85rem" }}
                  onClick={() => {
                    setSelectedLeave(leave);
                    setRejectedReason(leave.rejected_reason || "");
                  }}
                >
                  Read more
                </button>
              </>
            ) : (
              capitialize(leave.reason)
            )}
          </td>

          <td
            className={
              leave.status === "awaiting"
                ? "text-danger fw-bold"
                : leave.status === "partiallyApproved"
                ? "text-warning fw-bold"
                : leave.status === "approved"
                ? "text-success fw-bold"
                : "text-secondary fw-bold"
            }
          >
            {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
          </td>

          <td>
            {new Date(formattedDate).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </td>

          <td>
            <button
              className="border-0 bg-transparent"
              onClick={() => {
                setSelectedLeave(leave);
                setRejectedReason(leave.rejected_reason || "");
              }}
            >
              <img src={IMAGES.ViewDetailsIcon} alt="Eye Icon" />
            </button>
          </td>
        </tr>
      );
    })
) : (
  <tr>
    <td colSpan={5} className="text-center text-muted">
      No leave applications found.
    </td>
  </tr>
)}

            </tbody>
          </table>
        </div>
        {/* Pagination */}
    {/* Pagination */}
{leaves.length > 0 && (
  <div className="row align-items-center cusPaginationAtt mt-3">
    <div className="col-auto">
      <p className="mb-0 showingP">
        Showing{" "}
        {(currentPage - 1) * itemsPerPage + 1}–
        {Math.min(currentPage * itemsPerPage, leaves.length)} of {leaves.length} entries
      </p>
    </div>

    <div className="col-auto ms-auto d-flex gap-2">
      <div className="d-flex justify-content-center align-items-center gap-3">
        <button
          className="preNXTBtnAtt"
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((prev) => prev - 1)}
        >
          <img src={IMAGES.PreviousArrow} alt="Previous Icon" />
        </button>
        <span>
          {currentPage} of {Math.ceil(leaves.length / itemsPerPage)}
        </span>
        <button
          className="preNXTBtnAtt"
          disabled={currentPage === Math.ceil(leaves.length / itemsPerPage)}
          onClick={() => setCurrentPage((prev) => prev + 1)}
        >
          <img src={IMAGES.NextArrow} alt="Next Icon" />
        </button>
      </div>
    </div>
  </div>
)}

      </div>

      {/* Leave Request Modal */}

      <Modals
        open={openLeaveModal}
        onClose={handleCloseLeaveModal}
        title="Request Leave"
      >
        <div className="p-4">
          {/* ✅ Feedback message */}
          {feedback && (
            <div
              className={`alert ${
                feedback.type === "success" ? "alert-success" : "alert-danger"
              } mt-2`}
            >
              {feedback.msg}
            </div>
          )}

          <div className="row g-4">
            <div className="col-12">
              <label>Select Leave</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="form-control"
              >
                <option value="">Select Leave Type</option>
                <option value="Casual">Casual</option>
                <option value="Sick">Sick</option>
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">From</label>
              <input
                type="date"
                className="form-control"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                 min={minDate}  // ✅ restrict past/early dates
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">To</label>
              <input
                type="date"
                className="form-control"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                    min={minDate} // ✅ restrict past/early dates
              />
            </div>
            <div className="col-12">
              <label className="form-label">Reason</label>
              <textarea
                placeholder="Enter Your Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="form-control"
                rows={3}
                maxLength={150}
              />
            </div>

            {leaveDates.length > 0 && (
              <div className="border p-3 rounded">
                <h6 className="font-semibold">Selected Dates:</h6>
                {leaveDates.length > 0 && (
                  <div className="border p-3 rounded">
                    <h6 className="font-semibold">Selected Dates:</h6>

                    {/* ✅ Show only non-restricted dates */}
                    {leaveDates
                      .filter((d) => !restrictedDates.includes(d.date))
                      .map((d, i) => (
                        <div
                          key={i}
                          className="d-flex justify-content-between align-items-center p-2 rounded mt-2 border success"
                        >
                          <span className="text-black">
                            {new Date(d.date).toLocaleDateString()}
                          </span>
                          <button
                            className={`btn btn-sm ${
                              d.is_half_day
                                ? "btn-warning"
                                : "btn-outline-secondary"
                            }`}
                            onClick={() => toggleHalfDay(i)}
                          >
                            {d.is_half_day ? "Half Day" : "Full Day"}
                          </button>
                        </div>
                      ))}

                    {/* ✅ Show restricted dates separately as error message */}
                    {restrictedDates.length > 0 && (
                      <div className="alert alert-danger mt-4">
                        <strong>⚠ Restricted Dates:</strong>
                        <p className="mb-1">
                          You cannot apply leave on these days:
                        </p>
                        <ul className="mb-0">
                          {restrictedDates.map((rd, idx) => (
                            <li key={idx}>
                              {new Date(rd).toLocaleDateString()}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="modal-footer mt-0">
              <button
                onClick={handleSubmitLeave}
                className="btn-primary-cust mt-2"
                disabled={loading}
              >
                {loading ? "Submitting..." : "Submit Leave"}
              </button>
            </div>
        
          </div>
        </div>
      </Modals>

      {/* View Leave Modal */}
      <Modals
        open={!!selectedLeave}
        onClose={() => setSelectedLeave(null)}
        title="Leave Details"
      >
        {selectedLeave && (
          <div className="p-4">
            <div className="row g-4">
              <div className="col-12 col-md-12">
                <div className="p-2 rounded border bg-light">
                  <small className="text-muted d-block">Type:</small>
                  <div className="fw-semibold text-theme-primary">
                    {selectedLeave.leave_type.charAt(0).toUpperCase() +
                      selectedLeave.leave_type.slice(1)}
                  </div>
                </div>
              </div>
              <div className="col-12 col-md-6">
                <div className="p-2 rounded border bg-light">
                  <small className="text-muted d-block">Status:</small>
                  <div className="fw-semibold text-theme-primary">
                    {selectedLeave.status.charAt(0).toUpperCase() +
                      selectedLeave.status.slice(1)}
                  </div>
                </div>
              </div>
              <div className="col-12 col-md-6">
                <div className="p-2 rounded border bg-light">
                  <small className="text-muted d-block">Applied On:</small>
                  <div className="fw-semibold text-theme-primary">
                    {new Date(selectedLeave.applied_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="col-12 col-md-12">
                <div className="p-2 rounded border bg-light">
                  <small className="text-muted d-block">Reason:</small>
                  <div className="fw-semibold text-theme-primary">
                    {selectedLeave.reason}
                  </div>
                </div>
              </div>
            </div>

            {/* Leave Days Table */}
            {selectedLeave.leave_days?.length > 0 ? (
              <div className="table-responsive mt-4 p-4 pb-2 rounded proviewSalaryBg">
                <table className="table setSalary ">
                  <thead className="table-light">
                    <tr>
                      <th>Date</th>
                      <th>Half Day</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedLeave.leave_days.map((day: any, i: number) => {
                      const isFuture = new Date(day.date) >= new Date();
                      return (
                        <tr key={i}>
                          <td>{new Date(day.date).toLocaleDateString()}</td>
                          <td>{day.is_half_day ? "Yes" : "No"}</td>
                          <td
                            className={
                              day.leave_status === "awaiting"
                                ? "text-danger fw-bold"
                                : day.leave_status === "partiallyApproved"
                                ? "text-warning fw-bold"
                                : day.leave_status === "approved"
                                ? "text-success fw-bold"
                                : day.leave_status === "cancelled"
                                ? "text-secondary fw-bold"
                                : "text-secondary fw-bold"
                            }
                          >
                            {day.leave_status.charAt(0).toUpperCase() +
                              day.leave_status.slice(1)}
                          </td>
                          <td>
                            {isFuture && day.leave_status !== "cancelled" && (
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => {
                                  if (markedDays.includes(day.id)) {
                                    // already marked → unmark
                                    setMarkedDays((prev) =>
                                      prev.filter((id) => id !== day.id)
                                    );
                                  } else {
                                    setMarkedDays((prev) => [...prev, day.id]);
                                  }
                                }}
                              >
                                {markedDays.includes(day.id)
                                  ? "Undo Cancel"
                                  : "Mark Cancel"}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted">No leave day details found.</p>
            )}

            {/* Reject Reason */}
            {selectedLeave.status === "declined" && rejectedReason && (
              <div className="alert alert-danger mt-3">
                <strong>Rejected Reason:</strong> {rejectedReason}
              </div>
            )}
            {selectedLeave.leave_days?.some(
              (d: any) =>
                new Date(d.date) >= new Date() && d.leave_status !== "cancelled"
            ) && (
              <div className="text-end mt-3">
                <button
                  className="btn btn-danger"
                  onClick={() => handleCancelAll(selectedLeave)}
                >
                  Cancel All
                </button>
              </div>
            )}
            {markedDays.length > 0 && (
              <div className="text-end mt-3">
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    const today = new Date();

                    // 1) Marked days ko cancel kar do
                    const { error: dayError } = await supabase
                      .from("leave_days")
                      .update({ leave_status: "cancelled" })
                      .in("id", markedDays);

                    if (dayError) {
                      console.error(dayError);
                      return;
                    }

                    // 2) Check agar sare future days cancel ho gaye
                    const allFutureCancelled = selectedLeave.leave_days.every(
                      (d: any) =>
                        new Date(d.date) < today || // past hai to ignore
                        markedDays.includes(d.id) || // abhi cancel mark kiya
                        d.leave_status === "cancelled"
                    );

                    if (allFutureCancelled) {
                      await supabase
                        .from("leave_applications")
                        .update({ status: "cancelled" })
                        .eq("id", selectedLeave.id);
                    }

                    // 3) Refresh
                    setMarkedDays([]);
                    if (user?.id) dispatch(fetchLeaves(user.id));
                    setSelectedLeave(null);
                  }}
                >
                  Done
                </button>
              </div>
            )}
          </div>
        )}
      </Modals>
    </>
  );
};

export default EmployeeLeavesDocumentsPage;
