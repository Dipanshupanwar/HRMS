import { useNavigate } from "react-router-dom";
import { IMAGES } from "../../assets/images";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import { fetchAttendanceData } from "../../store/attendanceSlice";
import { fetchUpcomingLeaves } from "../../store/leaveSlice";
import { Eye } from "lucide-react";
import Modals from "../../components/Modals";

function OverviewPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [holidays, setHolidays] = useState<any[]>([]);
  const employees = useAppSelector((s) => s.employees?.items || []);
  const { records } = useAppSelector((s) => s.attendance || {});
  const leaves = useAppSelector((s) => s.leave?.upcomingLeaves || []);

  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [showPresentModal, setShowPresentModal] = useState(false);







  // ✅ Pagination for leaves
const [leavePage, setLeavePage] = useState(1);
const [leavePageSize, setLeavePageSize] = useState(5); // default 5
const totalLeavePages = Math.ceil(leaves.length / leavePageSize);

const paginatedLeaves = useMemo(
  () =>
    (leaves || []).slice(
      (leavePage - 1) * leavePageSize,
      leavePage * leavePageSize
    ),
  [leaves, leavePage, leavePageSize]
);

  // Capitalize function
  const capitalize = (str: any) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";



  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();

    dispatch(fetchAttendanceData({ year, month, totalDays }));
    dispatch(fetchUpcomingLeaves());

    const fetchHolidays = async () => {
      const { data, error } = await supabase.from("holidays").select("*");
      if (error) console.error("Error fetching holidays:", error);
      else setHolidays(data || []);
    };
    fetchHolidays();
  }, [dispatch]);

  // ✅ Calculate Detailed Stats
  const { presentStats, absentStats, presentList } = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const day = now.getDate();

    let pTotal = 0;
    let onBreak = 0;
    let onDesk = 0;

    let aTotal = 0;
    let aCount = 0; // Absent/Not Started
    let haCount = 0; // Half Day

    let pList: any[] = [];

    employees.forEach((emp) => {
      const key = `${emp.id}-${year}-${month}-${day}`;
      const record = records ? records[key] : null;

      if (!record) {
        // No record => Not started => Absent (A)
        aTotal++;
        aCount++;
      } else {
        const rawStatus = (typeof record === 'string' ? record : record.status || "").toLowerCase();
        
        if (rawStatus === 'a' || rawStatus === 'c') {
            aTotal++;
            aCount++;
        } else if (rawStatus === 'ha' || rawStatus === 'hc') {
            aTotal++;
            haCount++;
        } else {
            // Present
            pTotal++;
            let statusLabel = "On Desk";
            
            // Check if day is ended (clocked out)
            const isEnded = (record as any).checks_out;

            if (isEnded) {
                statusLabel = "Day Ended";
                // Do not increment onDesk or onBreak
            } else {
                if ((record as any).on_break) {
                    onBreak++;
                    statusLabel = "On Break";
                } else {
                    // ongoing, p, etc. => On Desk
                    onDesk++;
                }
            }
            
            pList.push({
                s_no: pTotal, // sequential
                id: emp.id,
                employee_id: emp.employee_id,
                name: `${emp.first_name} ${emp.last_name}`,
                status: statusLabel
            });
        }
      }
    });

    return {
      presentStats: { total: pTotal, onBreak, onDesk },
      absentStats: { total: aTotal, a: aCount, ha: haCount },
      presentList: pList
    };
  }, [employees, records]);

  const todayDate = new Date();
  const truncate = (str: string, len: number) =>
    str.length > len ? str.substring(0, len) + "..." : str;

  const upcomingHolidays = holidays
    .filter((h) => new Date(h.date) > todayDate)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
 




    const [holidayPage, setHolidayPage] = useState(1);
const [holidayPageSize, setHolidayPageSize] = useState(5);
const totalHolidayPages = Math.ceil(upcomingHolidays.length / holidayPageSize);

const paginatedHolidays = useMemo(
  () =>
    (holidays || [])
      .filter((h) => new Date(h.date) > todayDate)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice((holidayPage - 1) * holidayPageSize, holidayPage * holidayPageSize),
  [holidays, holidayPage, holidayPageSize, todayDate]
);

  return (
    <>
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Dashboard</h1>
            <p>Here’s your report overview by today</p>
          </div>
        </div>
      </div>

      <div className="ser-part">
        <div className="row">
          {/* Total Employees */}
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  {employees.length} <span>Total Employees</span>
                </h2>
                <div className="img-bg ml-auto">
                  <img src={IMAGES.TotalUserIcon} alt="" />
                </div>
              </div>
              <h6>
                <button onClick={() => navigate("/admin/employee-management")}>
                  View More <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
                </button>
              </h6>
            </div>
          </div>

          {/* Present Employees */}
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box pb-3">
              <div className="head-sec">
                <h2>
                  {presentStats.total} <span>Present Employees</span>
                </h2>
                <div className="img-bg img-Present ml-auto">
                  <img src={IMAGES.PresentIcon} alt="" />
                </div>
              </div>
              
              <div className="d-flex justify-content-between mt-3 pt-3 border-top position-relative">
                   {/* Eye Button */}
                   <button 
                    onClick={() => setShowPresentModal(true)}
                    className="position-absolute start-50 top-0 translate-middle badge rounded-pill bg-white border border-light shadow-sm text-primary p-2"
                    style={{ marginTop: '-1px' }}
                   >
                     <Eye size={16} color="#08a8a8"/>
                   </button>

                   <div className="text-center w-50 border-end">
                       <h5 className="mb-0 fw-bold text-warning">{presentStats.onBreak}</h5>
                       <small className="text-muted">On Break</small>
                   </div>
                   <div className="text-center w-50">
                       <h5 className="mb-0 fw-bold text-success">{presentStats.onDesk}</h5>
                       <small className="text-muted">On Desk</small>
                   </div>
              </div>

              <h6 className="mt-3">
                <button onClick={() => navigate("/admin/attendance-management")}>
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>

          {/* Absent Employees */}
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box pb-3">
              <div className="head-sec">
                <h2>
                  {absentStats.total} <span>Absent Employees</span>
                </h2>
                <div className="img-bg img-bgAbsent ml-auto">
                  <img src={IMAGES.AbsentIcon} alt="" />
                </div>
              </div>

              <div className="d-flex justify-content-between mt-3 pt-3 border-top">
                   <div className="text-center w-50 border-end">
                       <h5 className="mb-0 fw-bold text-danger">{absentStats.a}</h5>
                       <small className="text-muted">Absent (A)</small>
                   </div>
                   <div className="text-center w-50">
                       <h5 className="mb-0 fw-bold text-secondary">{absentStats.ha}</h5>
                       <small className="text-muted">Half Day (HA)</small>
                   </div>
              </div>

              <h6 className="mt-3">
                <button onClick={() => navigate("/admin/attendance-management")}>
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>
        </div>

        {/* Upcoming Holidays */}
        <div className="row">
          <div className="col-lg-4 col-md-12">
            <div className="container-box-list">
              <div className="container-box-list-part">
                <h1>Upcoming Holidays</h1>
                <div className="view-all-btn ml-auto">
                  <button onClick={() => navigate("/admin/calendar-management")}>
                    View All
                  </button>
                </div>
              </div>
              <div className="table-responsive">
                <table className="table m-0">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th className="sorting_des">Holiday</th>
                    </tr>
                  </thead>
               <tbody>
  {paginatedHolidays.length > 0 ? (
    paginatedHolidays.map((h, i) => (
      <tr key={i}>
        <td>
          {new Date(h.date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </td>
        <td>{truncate(capitalize(h.title), 15)}</td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan={2} className="text-center text-muted">
        No holidays this month
      </td>
    </tr>
  )}
</tbody>

                </table>
              </div>
              {totalHolidayPages > 0 && (
  <div className="row align-items-center cusPaginationAtt mt-3">
 
    {/* Select Page Size */}
    <div className="col-auto">
      <select
        className="form-select form-select-sm"
        value={holidayPageSize}
        onChange={(e) => {
          const newSize = Number(e.target.value);
          setHolidayPage(1); // reset to first page when page size changes
          setHolidayPageSize(newSize);
        }}
      >
        {[5, 10, 20, 50].map((size) => (
          <option key={size} value={size}>
            Show {size}
          </option>
        ))}
      </select>
    </div>

    {/* Prev/Next Buttons */}
    <div className="col-auto ms-auto d-flex gap-2">
      <div className="d-flex justify-content-center align-items-center gap-3">
        <button
          className="preNXTBtnAtt"
          disabled={holidayPage === 1}
          onClick={() => setHolidayPage((p) => p - 1)}
        >
          <img src={IMAGES.PreviousArrow} alt="Previous Icon" />
        </button>
        <span>{holidayPage} of {totalHolidayPages}</span>
        <button
          className="preNXTBtnAtt"
          disabled={holidayPage === totalHolidayPages}
          onClick={() => setHolidayPage((p) => p + 1)}
        >
          <img src={IMAGES.NextArrow} alt="Next Icon" />
        </button>
      </div>
    </div>
  </div>
)}
            </div>
          </div>

          {/* Upcoming Leaves */}
          <div className="col-lg-8 col-md-12">
            <div className="container-box-list">
              <div className="container-box-list-part">
                <h1>Upcoming Leaves</h1>
                <div className="view-all-btn ml-auto">
                  <button onClick={() => navigate("/admin/leave-management")}>
                    Manage Leaves
                  </button>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table m-0">
                  <thead>
                    <tr>
                      <th>Employee ID</th>
                      <th>Name</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLeaves && paginatedLeaves.length > 0 ? (
                      paginatedLeaves.map((leave) => {
                        const user = leave.leave_applications?.users;
                        const firstName = capitalize(user?.first_name);
                        const lastName = capitalize(user?.last_name);
                        const userId = user?.employee_id || "N/A";
                        const fullName = user
                          ? `${firstName} ${lastName}`
                          : "N/A";

                        const reasonRaw =
                          leave.leave_applications?.reason || "";
                        const reason =
                          reasonRaw.charAt(0).toUpperCase() +
                          reasonRaw.slice(1).toLowerCase();
                        const isLongReason = reason.length > 40;

                        return (
                          <tr key={leave.id}>
                            <td>{userId}</td>
                            <td>{truncate(fullName, 19)}</td>
                            <td>
                              {new Date(leave.date).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </td>
                            <td>
                              <button
                                className={
                                  leave.leave_applications?.leave_type === "sick"
                                    ? "sickLeave"
                                    : leave.leave_applications?.leave_type ===
                                      "casual"
                                    ? "casualLeave"
                                    : "annualLeave"
                                }
                              >
                                {leave.leave_applications?.leave_type}
                              </button>
                            </td>
                            <td className="tableDescriptionCotnet">
                              {reason}
                              {isLongReason && (
                                <Eye
                                  className="cursor-pointer text-primary"
                                  size={18}
                                  onClick={() => setSelectedReason(reason)}
                                />
                              )}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center text-muted">
                          No upcoming leaves
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls for Leaves */}
        {/* Custom Pagination Controls for Leaves */}
{totalLeavePages > 0 && (
  <div className="row align-items-center cusPaginationAtt mt-3">

        {/* Select Page Size */}
    <div className="col-auto">
      <select
        className="form-select form-select-sm"
        value={leavePageSize}
        onChange={(e) => {
          const newSize = Number(e.target.value);
          setLeavePage(1); // reset to first page when page size changes
          setLeavePageSize(newSize);
        }}
      >
        {[5, 10, 20, 50].map((size) => (
          <option key={size} value={size}>
            Show {size}
          </option>
        ))}
      </select>
    </div>
    {/* Showing Entries */}
    <div className="col-auto">
<p className="mb-0 showingP">
  Showing {(leavePage - 1) * leavePageSize + 1}–
  {Math.min(leavePage * leavePageSize, leaves.length)} of {leaves.length} entries
</p>

    </div>



    {/* Prev/Next Buttons */}
    <div className="col-auto ms-auto d-flex gap-2">
      <div className="d-flex justify-content-center align-items-center gap-3">
        <button
          className="preNXTBtnAtt"
          disabled={leavePage === 1}
          onClick={() => setLeavePage((p) => p - 1)}
        >
          <img src={IMAGES.PreviousArrow} alt="Previous Icon" />
        </button>
        <span>{leavePage} of {totalLeavePages}</span>
        <button
          className="preNXTBtnAtt"
          disabled={leavePage === totalLeavePages}
          onClick={() => setLeavePage((p) => p + 1)}
        >
          <img src={IMAGES.NextArrow} alt="Next Icon" />
        </button>
      </div>
    </div>
  </div>
)}





              {/* Reason Modal */}
              <Modals
                open={!!selectedReason}
                onClose={() => setSelectedReason(null)}
                title="Leave Reason"
              >
                {selectedReason && (
                  <div
                    style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                  >
                    {selectedReason}
                  </div>
                )}
              </Modals>
            </div>
          </div>
        </div>
      </div>

      {/* Present Employees List Modal */}
      <Modals
        open={showPresentModal}
        onClose={() => setShowPresentModal(false)}
        title="Present Employees List"
      >
        <div className="table-responsive" style={{ maxHeight: "60vh", overflowY: "auto" }}>
          <table className="table table-bordered mb-0">
            <thead className="bg-light sticky-top">
              <tr>
                <th style={{ backgroundColor: "#FAFAFA" }}>S.No</th>
                <th style={{ backgroundColor: "#FAFAFA" }}>Employee ID</th>
                <th style={{ backgroundColor: "#FAFAFA" }}>Name</th>
                <th style={{ backgroundColor: "#FAFAFA" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {presentList && presentList.length > 0 ? (
                presentList.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>{item.employee_id}</td>
                    <td>{capitalize(item.name)}</td>
                    <td>
                      <span
                        className={`badge ${
                          item.status === "On Break"
                            ? "bg-warning text-dark"
                            : item.status === "Day Ended"
                            ? "bg-secondary"
                            : "bg-success"
                        }`}
                        style={{ fontSize: "12px", padding: "6px 10px" }}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="text-center text-muted">
                    No present employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Modals>
    </>
  );
}

export default OverviewPage;


