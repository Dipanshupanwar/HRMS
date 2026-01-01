import React, { useEffect, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import { useAppSelector } from "../../store/hooks";

import { IMAGES } from "../../assets/images";
import { useMemo } from "react";
import { fetchDeletedEmployees } from "../../store/employeesSlice";
import { useAppDispatch } from "../../store/hooks";
import { Oval } from "react-loader-spinner";


// import { Eye } from "lucide-react";

interface LeaveApplication {
  id: string;
  employee_id: number;
  reason: string;
  leave_type: string;
  status: string;
  applied_at: string;
  approved_at: string | null;
  approved_by: number | null;
  reject_reason?: string;
}

interface LeaveDay {
  id: string;
  leave_id: string;
  date: string;
  is_half_day: boolean;
  leave_status: string; // approved / declined / awaiting
}



const LeaveManagementPage: React.FC = () => {
  const [applications, setApplications] = useState<LeaveApplication[]>([]);
  const [selectedLeave, setSelectedLeave] = useState<LeaveApplication | null>(
    null
  );
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveDays, setLeaveDays] = useState<LeaveDay[]>([]);
  const [loadingDays, setLoadingDays] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);


  const [showReasonModal, setShowReasonModal] = useState(false);
  const [currentAction, setCurrentAction] = useState<
    "done" | "reject_all" | "cancel_all" | null
  >(null);
  const [reasonText, setReasonText] = useState("");
  const [restrictedDates, setRestrictedDates] = useState<string[]>([]);
    const dispatch = useAppDispatch();

  const employees = useAppSelector((state) => state.employees.deletedItems);

     useEffect(() => {
     dispatch(fetchDeletedEmployees()).then((res) => {
       console.log("Deleted employees fetched:", res);
     });
   }, [dispatch]);
    

   
  console.log("emppp dd dfsdf ddddfdfdfdfpp", employees)

  const getEmployeeInfo = (id: number) => {
    const emp = employees.find((e) => e.id === id);
    if (!emp) return { id, name: "Unknown" };

    const fullName = emp.first_name + " " + emp.last_name;

    return { id: emp.employee_id, name: fullName };
  };

  const fetchLeaveDays = async (leaveId: string) => {
    setLoadingDays(true);

    // 1️⃣ Fetch leave days
    const { data: days, error: daysError } = await supabase
      .from("leave_days")
      .select("*")
      .eq("leave_id", leaveId);

    if (!daysError && days) {
      const sortedDays = days.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      setLeaveDays(sortedDays);

      // 2️⃣ Fetch holidays and active restriction rule
      const { data: holidays } = await supabase
        .from("holidays")
        .select("date,type");
      const { data: rules } = await supabase
        .from("restricted_leave_rules")
        .select("*")
        .is("effective_to", null)
        .limit(1);

      const restricted: string[] = [];

      if (rules?.length) {
        const rule = rules[0];

        sortedDays.forEach((ld: LeaveDay) => {
          const dateObj = new Date(ld.date);

          holidays?.forEach((h) => {
            const holidayDate = new Date(h.date);

            if (dateObj.toDateString() === holidayDate.toDateString()) return;

            const dayBefore = new Date(holidayDate);
            dayBefore.setDate(holidayDate.getDate() - 1);

            const dayAfter = new Date(holidayDate);
            dayAfter.setDate(holidayDate.getDate() + 1);

            const isNearHoliday =
              dateObj.toDateString() === dayBefore.toDateString() ||
              dateObj.toDateString() === dayAfter.toDateString();

            if (!isNearHoliday) return;

            // extra check: ensure this "side day" is not itself a holiday
            const isSideDayHoliday = holidays.some(
              (hh) =>
                new Date(hh.date).toDateString() === dateObj.toDateString()
            );
            if (isSideDayHoliday) return;

            if (
              rule.rule_type === "NEAR_HOLIDAY" &&
              (h.type === "public" || h.type === "optional")
            ) {
              restricted.push(ld.date);
            } else if (rule.rule_type === "NEAR_HOLIDAY_WEEKEND") {
              restricted.push(ld.date);
            }
          });
        });
      }

      setRestrictedDates(restricted);
    }

    setLoadingDays(false);
  };



useEffect(() => {
  const fetchApplications = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("leave_applications")
      .select("*")
      .order("applied_at", { ascending: false });
    if (!error && data) setApplications(data);
    setLoading(false);
  };
  fetchApplications();
}, []);


  // const fetchLeaveDays = async (leaveId: string) => {
  //   setLoadingDays(true);
  //   const { data, error } = await supabase
  //     .from("leave_days")
  //     .select("*")
  //     .eq("leave_id", leaveId);
  //   if (!error && data) {
  //     const sorted = data.sort(
  //       (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  //     );
  //     setLeaveDays(sorted);
  //   }
  //   setLoadingDays(false);
  // };

  const openModal = (leave: LeaveApplication) => {
    setSelectedLeave(leave);
    fetchLeaveDays(leave.id);
    setShowLeaveModal(true);
  };

  const closeModal = () => {
    setSelectedLeave(null);
    setLeaveDays([]);
    setShowReasonModal(false);
    setReasonText("");
    setCurrentAction(null);
  };

  const handleDayStatus = (
    dayId: string,
    status: "approved" | "declined" | "cancelled"
  ) => {
    setLeaveDays((prev) =>
      prev.map((d) => (d.id === dayId ? { ...d, leave_status: status } : d))
    );
  };


  const handleApproveAll = async () => {
    if (!selectedLeave) return;

    // 1️⃣ Separate normal and restricted days
    const normalDays = leaveDays.filter(
      (d) => !restrictedDates.includes(d.date)
    );
    const restrictedDays = leaveDays.filter((d) =>
      restrictedDates.includes(d.date)
    );

    // Check for Paid Leave Balance (Yearly & Monthly)
    if (selectedLeave.leave_type === "Paid Leave") {
      const { data: employeeData, error: empError } = await supabase
        .from("users")
        .select("leave_allowed")
        .eq("id", selectedLeave.employee_id)
        .single();

      if (empError || !employeeData) {
        alert("Failed to fetch employee leave balance.");
        return;
      }

      // 1. Yearly Check
      const currentYearlyBalance = employeeData.leave_allowed || 0;
      const daysToApprove = normalDays.length;

      if (currentYearlyBalance < daysToApprove) {
        alert(`Insufficient yearly paid leave balance. Current balance: ${currentYearlyBalance}, Required: ${daysToApprove}`);
        return;
      }

      // 2. Monthly Check
      const { data: settings } = await supabase.from("settings").select("paid_leave_per_month").single();
      const monthlyLimit = settings?.paid_leave_per_month || 0;

      // Calculate leaves taken in this month
      const currentMonth = new Date(selectedLeave.applied_at).getMonth();
      const currentYear = new Date(selectedLeave.applied_at).getFullYear();
      

       
       // Simplified Monthly Check:
       // Fetch all approved paid leave applications for this user in this month
       const { data: userMonthApps } = await supabase
        .from("leave_applications")
        .select("id")
        .eq("employee_id", selectedLeave.employee_id)
        .eq("leave_type", "Paid Leave")
        .eq("status", "approved")
        .gte("applied_at", new Date(currentYear, currentMonth, 1).toISOString())
        .lt("applied_at", new Date(currentYear, currentMonth + 1, 1).toISOString());
        
       let usedMonthlyLeaves = 0;
       if (userMonthApps && userMonthApps.length > 0) {
          const appIds = userMonthApps.map(a => a.id);
          const { data: usedDays } = await supabase
            .from("leave_days")
            .select("id")
            .in("leave_id", appIds)
            .eq("leave_status", "approved");
          usedMonthlyLeaves = usedDays?.length || 0;
       }

       if (usedMonthlyLeaves + daysToApprove > monthlyLimit) {
         alert(`Insufficient monthly paid leave balance. Monthly Limit: ${monthlyLimit}, Used: ${usedMonthlyLeaves}, Required: ${daysToApprove}`);
         return;
       }

      // Deduct Yearly Balance
      const { error: updateError } = await supabase
        .from("users")
        .update({ leave_allowed: currentYearlyBalance - daysToApprove })
        .eq("id", selectedLeave.employee_id);

      if (updateError) {
        console.error("Error updating leave balance:", updateError);
        alert("Failed to update leave balance.");
        return;
      }
    }

    try {
      // 2️⃣ Update normal days → approved
      if (normalDays.length > 0) {
        const normalIds = normalDays.map((d) => d.id);
        const { error: normalError } = await supabase
          .from("leave_days")
          .update({ leave_status: "approved" })
          .in("id", normalIds);
        if (normalError)
          console.error("Error approving normal days:", normalError);
      }

      // 3️⃣ Update restricted days → restricted
      if (restrictedDays.length > 0) {
        const restrictedIds = restrictedDays.map((d) => d.id);
        const { error: restrictedError } = await supabase
          .from("leave_days")
          .update({ leave_status: "restricted" }) // custom status
          .in("id", restrictedIds);
        if (restrictedError)
          console.error("Error marking restricted days:", restrictedError);
      }

      // 4️⃣ Update leave application status
      // Agar sabhi normal days approved hain aur restricted days exist karte hain → partially_approved
      let newStatus = "approved";
      if (restrictedDays.length > 0) {
        newStatus = "partially_approved";
      }

      const { error: appError } = await supabase
        .from("leave_applications")
        .update({
          status: newStatus,
          approved_at: new Date().toISOString(),
          approved_by: 1,
        })
        .eq("id", selectedLeave.id);
      if (appError)
        console.error("Error updating leave application:", appError);

      // 5️⃣ Update local state
      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedLeave.id ? { ...a, status: newStatus } : a
        )
      );

      // 6️⃣ Refresh leave days from DB
      await fetchLeaveDays(selectedLeave.id);

      // 7️⃣ Close modal
      closeModal();
    } catch (err) {
      console.error("Error in handleApproveAll:", err);
    }
  };

  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

  const handleRejectAll = () => {
    if (!selectedLeave) return;
    setCurrentAction("reject_all");
    setShowReasonModal(true);
    setShowLeaveModal(false);
  };
  const handleCancelAll = () => {
    if (!selectedLeave) return;
    setCurrentAction("cancel_all");
    setShowReasonModal(true);
    setShowLeaveModal(false);
  };

  const handleDone = () => {
    console.log("handle done is here ");
    const daysToUpdate = leaveDays.filter(
      (d) => d.leave_status && d.leave_status !== "awaiting"
    );
    console.log(daysToUpdate);
    if (daysToUpdate.length === 0) return alert("No days selected");

    setCurrentAction("done");
    setShowReasonModal(true);
    setShowLeaveModal(false);
  };

  const submitReason = async () => {
    if (!selectedLeave || !currentAction) return;
    console.log("this is done area ");
    if (currentAction === "done") {
      const daysToUpdate = leaveDays.filter(
        (d) => d.leave_status && d.leave_status !== "awaiting"
      );
      if (daysToUpdate.length === 0) return alert("No days selected");

      // Check for Paid Leave Balance if approving days
      const approvedDays = daysToUpdate.filter(d => d.leave_status === "approved");
      if (selectedLeave.leave_type === "Paid Leave" && approvedDays.length > 0) {
        const { data: employeeData, error: empError } = await supabase
          .from("users")
          .select("leave_allowed")
          .eq("id", selectedLeave.employee_id)
          .single();

        if (empError || !employeeData) {
          alert("Failed to fetch employee leave balance.");
          return;
        }

        // 1. Yearly Check
        const currentYearlyBalance = employeeData.leave_allowed || 0;
        const daysToApprove = approvedDays.length;

        if (currentYearlyBalance < daysToApprove) {
          alert(`Insufficient yearly paid leave balance. Current balance: ${currentYearlyBalance}, Required: ${daysToApprove}`);
          return;
        }

        // 2. Monthly Check
        const { data: settings } = await supabase.from("settings").select("paid_leave_per_month").single();
        const monthlyLimit = settings?.paid_leave_per_month || 0;

        // Calculate leaves taken in this month
        const currentMonth = new Date(selectedLeave.applied_at).getMonth();
        const currentYear = new Date(selectedLeave.applied_at).getFullYear();
        
        // Fetch all approved paid leave applications for this user in this month
        const { data: userMonthApps } = await supabase
          .from("leave_applications")
          .select("id")
          .eq("employee_id", selectedLeave.employee_id)
          .eq("leave_type", "Paid Leave")
          .eq("status", "approved")
          .gte("applied_at", new Date(currentYear, currentMonth, 1).toISOString())
          .lt("applied_at", new Date(currentYear, currentMonth + 1, 1).toISOString());
          
        let usedMonthlyLeaves = 0;
        if (userMonthApps && userMonthApps.length > 0) {
            const appIds = userMonthApps.map(a => a.id);
            const { data: usedDays } = await supabase
              .from("leave_days")
              .select("id")
              .in("leave_id", appIds)
              .eq("leave_status", "approved");
            usedMonthlyLeaves = usedDays?.length || 0;
        }

        if (usedMonthlyLeaves + daysToApprove > monthlyLimit) {
          alert(`Insufficient monthly paid leave balance. Monthly Limit: ${monthlyLimit}, Used: ${usedMonthlyLeaves}, Required: ${daysToApprove}`);
          return;
        }

        // Deduct Yearly Balance
        const { error: updateError } = await supabase
          .from("users")
          .update({ leave_allowed: currentYearlyBalance - daysToApprove })
          .eq("id", selectedLeave.employee_id);

        if (updateError) {
          console.error("Error updating leave balance:", updateError);
          alert("Failed to update leave balance.");
          return;
        }
      }

      for (const day of daysToUpdate) {
        const { error } = await supabase
          .from("leave_days")
          .update({ leave_status: day.leave_status })
          .eq("id", day.id);
        if (error) console.error(error);
      }

      const approvedCount = leaveDays.filter(
        (d) => d.leave_status === "approved"
      ).length;
      const declinedCount = leaveDays.filter(
        (d) => d.leave_status === "declined"
      ).length;
      const cancelledCount = leaveDays.filter(
        (d) => d.leave_status === "cancelled"
      ).length;

      let newStatus: string;
      if (approvedCount === leaveDays.length) newStatus = "approved";
      else if (declinedCount === leaveDays.length) newStatus = "declined";
      else if (cancelledCount === leaveDays.length) newStatus = "cancelled";
      else newStatus = "partially_approved";

      await supabase
        .from("leave_applications")
        .update({
          status: newStatus,
          approved_at: new Date().toISOString(),
          approved_by: 1,
          reject_reason: reasonText,
        })
        .eq("id", selectedLeave.id);

      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedLeave.id
            ? { ...a, status: newStatus, reject_reason: reasonText }
            : a
        )
      );

      await fetchLeaveDays(selectedLeave.id);
      setShowReasonModal(false);
      setReasonText("");
      setCurrentAction(null);
      closeModal();
    } else if (currentAction === "reject_all") {
      const allIds = leaveDays.map((d) => d.id);
      const { error } = await supabase
        .from("leave_days")
        .update({ leave_status: "declined" })
        .in("id", allIds);
      if (error) console.error(error);

      await supabase
        .from("leave_applications")
        .update({
          status: "declined",
          approved_at: new Date().toISOString(),
          approved_by: 1,
          reject_reason: reasonText,
        })
        .eq("id", selectedLeave.id);

      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedLeave.id
            ? { ...a, status: "declined", reject_reason: reasonText }
            : a
        )
      );

      await fetchLeaveDays(selectedLeave.id);
    } else if (currentAction === "cancel_all") {
      const allIds = leaveDays.map((d) => d.id);
      const { error } = await supabase
        .from("leave_days")
        .update({ leave_status: "cancelled" })
        .in("id", allIds);
      if (error) console.error(error);

      await supabase
        .from("leave_applications")
        .update({
          status: "cancelled",
          approved_at: new Date().toISOString(),
          approved_by: 1,
          reject_reason: reasonText,
        })
        .eq("id", selectedLeave.id);

      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedLeave.id
            ? { ...a, status: "cancelled", reject_reason: reasonText }
            : a
        )
      );

      await fetchLeaveDays(selectedLeave.id);
    }
    setShowReasonModal(false);
    setReasonText("");
    setCurrentAction(null);
    closeModal();
  };

  // Pagination state
  const [rowsPerPage, setRowsPerPage] = useState(10); // default 10

  // Total pages based on selected size
  const totalPages = Math.ceil(applications.length / rowsPerPage);

  // Paginated data
  const paginatedApplications = useMemo(
    () =>
      applications.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
      ),
    [applications, currentPage, rowsPerPage]
  );

    const handleSubmit = () => {
    setSubmitted(true); // mark as submitted once user clicks
    if (reasonText.trim() === "" || reasonText.length > 250) return;
    submitReason();
  };

  const [userBalances, setUserBalances] = useState<Record<number, number>>({});

  useEffect(() => {
    const fetchBalances = async () => {
      const { data } = await supabase.from("users").select("id, leave_allowed");
      if (data) {
        const balances: Record<number, number> = {};
        data.forEach((u) => {
          balances[u.id] = u.leave_allowed;
        });
        setUserBalances(balances);
      }
    };
    fetchBalances();
  }, [applications]); // Refresh when applications change (e.g. after approval)

  return (
    <>
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Leave Applications</h1>
            <p>Summary of applied leaves</p>
          </div>
        </div>
      </div>

      <div className="tableMain">
        <div className="table-responsive rounded mb-4 attendTable">
          <table className="table table-bordered mb-0">
            <thead className="table-light">
              <tr>
                <th>Sr. No.</th>
                <th>ID</th>
                <th>Employee</th>
                <th>Type</th>
                <th>Status</th>
                <th>Applied At</th>
                <th className="text-center">Leaves Left</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
           <tbody>
  {loading ? (
    <tr>
      <td colSpan={9} className="text-center py-5">
        <div className="d-flex justify-content-center align-items-center">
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
      </td>
    </tr>
  ) : paginatedApplications.length > 0 ? (
    paginatedApplications.map((app, idx) => {
      const emp = getEmployeeInfo(app.employee_id);
      const formattedDate = new Date(app.applied_at).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      const reason = app.reject_reason
        ? app.reject_reason.charAt(0).toUpperCase() + app.reject_reason.slice(1)
        : "---";

      const MAX_LENGTH = 30;
      const isLong = reason.length > MAX_LENGTH;
      const shortReason = isLong ? reason.slice(0, MAX_LENGTH) + "..." : reason;

      return (
        <tr key={app.id} className={idx % 2 === 0 ? "" : "table-light"}>
          <td>{idx + 1}</td>
          <td>{emp?.id}</td>
          <td>{capitalize(emp?.name)}</td>
          <td>
            {app.leave_type.charAt(0).toUpperCase() + app.leave_type.slice(1)}
          </td>
          <td
            className={
              app.status === "awaiting"
                ? "text-danger fw-bold"
                : app.status === "partiallyApproved"
                ? "text-warning fw-bold"
                : "text-success fw-bold"
            }
          >
            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
          </td>
          <td>{formattedDate}</td>
          <td className="text-center">{userBalances[app.employee_id] ?? "-"}</td>
          <td className="tableDescriptionCotnet">
            {capitalize(shortReason)}
            {isLong && (
              <button
                className="btn btn-link p-0 ms-1 text-primary"
                style={{ fontSize: "0.85rem" }}
                onClick={() => openModal(app)}
              >
                Read more
              </button>
            )}
          </td>
          <td>
            <button
              className="border-0 bg-transparent"
              onClick={() => openModal(app)}
            >
              <img src={IMAGES.ViewDetailsIcon} alt="View" />
            </button>
          </td>
        </tr>
      );
    })
  ) : (
    <tr>
      <td colSpan={8} className="text-center py-4 text-muted">
        No leave applications found
      </td>
    </tr>
  )}
</tbody>

          </table>
        </div>

        <div className="row align-items-center cusPaginationAtt">
          {/* Show entries selector */}
          <div className="col-auto d-flex align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: "80px" }}
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1); // reset page when size changes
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
          <div className="col-auto d-flex gap-2 mt-3">
            <p>
              Showing {(currentPage - 1) * rowsPerPage + 1}–
              {Math.min(currentPage * rowsPerPage, applications.length)} of{" "}
              {applications.length} entries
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
      </div>

      {/* Leave Modal */}
   {showLeaveModal && selectedLeave && (
  <div
    className="modal show d-block cusOverly custu-modal-popup"
    tabIndex={-1}
  >
    <div className="modal-dialog modal-dialog-centered">
      <div className="modal-content">

          {/* Header */}
            <div className="modal-header">
              <h5 className="modal-title">
                {getEmployeeInfo(selectedLeave.employee_id)?.name}{" "}
                {selectedLeave.leave_type}
              </h5>
              <button type="button" className="close" onClick={closeModal}>
                <img alt="Close Icon" src={IMAGES.CloseButtonIcon} />
              </button>
            </div>

        {/* Loader State */}
        {loadingDays ? (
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
        ) : leaveDays.length > 0 ? (
          <>
          
            {/* Body */}
            <div className="modal-body">
              <div className="p-4">
                <p>
                  <strong>Reason:</strong>{" "}
                  {capitalize(selectedLeave.reason)}
                </p>

                <h6>Leave Dates:</h6>

                <ul className="list-group">
                  {leaveDays
                    .filter((day) => !restrictedDates.includes(day.date))
                    .map((day) => (
                      <li
                        key={day.id}
                        className="list-group-item d-flex justify-content-between align-items-center"
                      >
                        <span>
                          {new Date(day.date).toLocaleDateString()}{" "}
                          {day.is_half_day && "(Half Day)"}
                          <span className="ms-2 text-muted">
                            ({day.leave_status || "awaiting"})
                          </span>
                        </span>

                        <div className="btn-group btn-group-sm cusLeaveAppBtn">
                          <button
                            className={`${
                              day.leave_status === "approved"
                                ? "btn-successCusOvely"
                                : "btn-successCus"
                            }`}
                            onClick={() =>
                              handleDayStatus(day.id, "approved")
                            }
                          >
                            Approve
                          </button>
                          <button
                            className={`${
                              day.leave_status === "declined"
                                ? "btn-rejectCusOvely"
                                : "btn-rejectCus"
                            }`}
                            onClick={() =>
                              handleDayStatus(day.id, "declined")
                            }
                          >
                            Reject
                          </button>
                          <button
                            className={`${
                              day.leave_status === "cancelled"
                                ? "btn-rejectCusOvely"
                                : "btn-rejectCus"
                            }`}
                            onClick={() =>
                              handleDayStatus(day.id, "cancelled")
                            }
                          >
                            Cancel
                          </button>
                        </div>
                      </li>
                    ))}

                  {restrictedDates.length > 0 && (
                    <div className="alert alert-danger mt-3">
                      <strong>⚠ Restricted Dates:</strong>
                      <p className="mb-1">
                        You cannot approve leave on these days:
                      </p>
                      <ul className="mb-0">
                        {restrictedDates.map((rd) => (
                          <li key={rd}>
                            {new Date(rd).toLocaleDateString()}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </ul>

                {/* Footer Buttons */}
                <div className="modal-footer p-0 mt-3">
                  <div className="d-flex w-100 justify-content-between gap-3">
                    <button
                      className="btn btn-success w-100"
                      onClick={handleApproveAll}
                    >
                      Approve All
                    </button>

                    <button
                      className="btn-delete-cust w-100 m-0"
                      onClick={handleRejectAll}
                    >
                      Reject All
                    </button>
                  </div>

                  <div className="d-flex w-100 justify-content-between gap-3 mt-2">
                    <button
                      className="btn-secondary-cust w-50 m-0"
                      onClick={handleCancelAll}
                    >
                      Cancel All
                    </button>

                    <button
                      className="btn-primary-cust w-50"
                      onClick={() => {
                        handleDone();
                        setShowReasonModal(true);
                        setShowLeaveModal(false);
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="nodateFound text-center py-4">
            No leave days found
          </p>
        )}
      </div>
    </div>
  </div>
)}


      {/* Reason Modal */}
      {showReasonModal && (
   <div
      className="modal show d-block cusOverly custu-modal-popup"
      tabIndex={-1}
    >
      <div className="modal-dialog modal-dialog-centered ">
        <div className="modal-content">
          {/* Header */}
          <div className="modal-header">
            <h5 className="modal-title">Provide Reason</h5>
            <button
              type="button"
              className="close"
              onClick={() => setShowReasonModal(false)}
            >
              <img alt="Close Icon" src={IMAGES.CloseButtonIcon} />
            </button>
          </div>

          {/* Body */}
          <div className="modal-body">
            <div className="p-4">
              <label
                htmlFor="reasonTextarea"
                className="form-label fw-semibold"
              >
                Reason
              </label>

              <textarea
                id="reasonTextarea"
                className={`form-control ${
                  submitted && (reasonText.trim() === "" || reasonText.length > 250)
                    ? "is-invalid"
                    : reasonText.trim() !== ""
                    ? "is-valid"
                    : ""
                }`}
                rows={4}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder="Enter reason"
              ></textarea>

              {/* Validation only after submit click */}
              {submitted && reasonText.trim() === "" && (
                <div className="invalid-feedback">Reason is required.</div>
              )}
              {submitted && reasonText.length > 250 && (
                <div className="invalid-feedback">
                  Reason cannot exceed 250 characters.
                </div>
              )}

              {/* Footer */}
              <div className="modal-footer p-0 mt-3 d-flex flex-row justify-content-between">
                <button
                  type="button"
                  className="btn-secondary-cust"
                  style={{ flex: 1, marginRight: "8px" }}
                  onClick={() => setShowReasonModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="btn-primary-cust"
                  style={{ flex: 1 }}
                  onClick={handleSubmit}
                >
                  Submit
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

export default LeaveManagementPage;
