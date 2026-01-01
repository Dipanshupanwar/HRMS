import { useEffect, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import { IMAGES } from "../../assets/images";
import type { AttendanceRecord } from "../../types";
import Modals from "../../components/Modals";

import { Edit2, Save, X } from "lucide-react";
import toast from "react-hot-toast";

type Holiday = {
  id?: number;
  date: string;
  title: string;
  type: "public" | "optional" | "weekend";
};

function EmployeeAttendancePage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [records, setRecords] = useState<
    Record<string, AttendanceRecord | null>
  >({});
  const [loading, setLoading] = useState(false);

  // Modal State
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<{
    date: Date;
    record: AttendanceRecord | null;
    holiday: Holiday | undefined;
  } | null>(null);

  // New Modals for Activity & Updates
  const [showActivityViewModal, setShowActivityViewModal] = useState(false);
  const [showUpdateViewModal, setShowUpdateViewModal] = useState(false);

  // Edit Update State
  const [isEditingUpdate, setIsEditingUpdate] = useState(false);
  const [updateText, setUpdateText] = useState("");

  const session = JSON.parse(localStorage.getItem("hrms_session") || "{}");
  const empId: number | null = session?.user?.id ?? null;

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const firstDayOfMonth =
    (new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() +
      6) %
    7;
  const emptySlots = Array(firstDayOfMonth).fill(null);
  const today = new Date();

  const formatDateLocal = (date: Date) => {
    const tzOffset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - tzOffset).toISOString().split("T")[0];
  };

  const fetchHolidays = async () => {
    const { data, error } = await supabase.from("holidays").select("*");
    if (error) console.error("Holiday fetch error:", error);
    else setHolidays(data || []);
  };

  const fetchLeaves = async (empId: number) => {
    const { data: apps, error: appsErr } = await supabase
      .from("leave_applications")
      .select("id, status")
      .eq("employee_id", empId)
      .in("status", ["approved", "partiallyApproved"]);

    if (appsErr) {
      console.error("Leave applications error:", appsErr);
      return [];
    }

    if (!apps?.length) return [];

    const leaveIds = apps.map((a) => a.id);

    const { data: days, error: daysErr } = await supabase
      .from("leave_days")
      .select("date, leave_status, is_half_day")
      .in("leave_id", leaveIds)
      .eq("leave_status", "approved");

    if (daysErr) {
      console.error("Leave days error:", daysErr);
      return [];
    }

    return days || [];
  };

  const fetchAttendance = async () => {
    if (!empId) return;
    const { data, error } = await supabase
      .from("attendance")
      .select("*")
      .eq("employee_id", empId);

    if (error) console.error("Attendance fetch error:", error);
    else {
      const mapped: Record<string, AttendanceRecord | null> = {};
      data?.forEach((row: any) => {
        mapped[row.date] = row;
      });
      setRecords(mapped);
    }
  };

  // 🔥 Fetch everything
  useEffect(() => {
    if (!empId) return;
    setLoading(true);
    Promise.all([fetchHolidays(), fetchAttendance(), fetchLeaves(empId)])
      .then(() => {
        // Leaves logic stub
      })
      .finally(() => setLoading(false));
  }, [currentMonth, empId]);

  const startOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  );
  const endOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  );
  const days: Date[] = [];
  for (
    let d = new Date(startOfMonth);
    d <= endOfMonth;
    d.setDate(d.getDate() + 1)
  )
    days.push(new Date(d));

  const handleDateClick = (day: Date) => {
    const today = new Date();
    const todayDate = new Date(today.toDateString());
    const clickedDate = new Date(day.toDateString());

    const isoDate = formatDateLocal(day);
    const record = records[isoDate] || null;

    if (clickedDate > todayDate) return;

    if (clickedDate.getTime() === todayDate.getTime()) {
      if (!record?.day_start_at) return;
    }

    const holiday = holidays.find((h) => h.date === isoDate);

    setSelectedRecord({ date: day, record, holiday });
    setShowDetailModal(true);
  };

  const handleEditClick = () => {
    if (selectedRecord?.record?.daily_updates) {
      setUpdateText(selectedRecord.record.daily_updates);
    } else {
      setUpdateText("");
    }
    setIsEditingUpdate(true);
  };

  const handleUpdateSave = async () => {
    if (!selectedRecord?.record) return;

    try {
      const { error } = await supabase
        .from("attendance")
        .update({ daily_updates: updateText })
        .eq("id", selectedRecord.record.id);

      if (error) throw error;

      const updatedRecord = {
        ...selectedRecord.record,
        daily_updates: updateText,
      };

      const isoDate = formatDateLocal(selectedRecord.date);
      setRecords((prev) => ({
        ...prev,
        [isoDate]: updatedRecord,
      }));

      setSelectedRecord((prev) =>
        prev ? { ...prev, record: updatedRecord } : null
      );

      setIsEditingUpdate(false);
      toast.success("Daily update saved successfully!");
    } catch (err) {
      console.error("Error saving update:", err);
      toast.error("Failed to save update.");
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
      .toString()
      .padStart(2, "0");
    const m = Math.floor((seconds % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const formatTimeOnly = (dateStr?: string | null) => {
    if (!dateStr) return "N/A";
    const hasTimezone = /Z|[+-]\d{2}:?\d{2}$/.test(dateStr);
    const date = new Date(hasTimezone ? dateStr : `${dateStr}Z`);
    if (isNaN(date.getTime())) return "Invalid Date";
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Asia/Kolkata",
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

  const [showWorkLogModal, setShowWorkLogModal] = useState(false);

  const calculateWorkLogs = (record: AttendanceRecord) => {
    if (!record.day_start_at) return [];
    const logs: { start: string; end: string | null }[] = [];
    let currentStart = record.day_start_at;
    const breakLogs =
      record.break_logs && Array.isArray(record.break_logs)
        ? record.break_logs
        : [];

    breakLogs.forEach((breakLog) => {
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

  return (
    <div className="">
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>My Attendance</h1>
            <p>Here’s your weekend with holidays & attendance</p>
          </div>
        </div>
      </div>
      <div className="row">
        {/* Calendar */}
        <div className="col-md-9 h-100">
          <div className="tableMain">
            <div className="row g-3 align-items-center custHeadingHead">
              <div className="col-auto d-flex gap-2 align-items-center justify-item-center ">
                <button
                  className="preNXTBtnAtt"
                  onClick={() =>
                    setCurrentMonth(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth() - 1
                      )
                    )
                  }
                >
                  <img src={IMAGES.PreviousArrow} alt="Prev" />
                </button>
                <button
                  className="preNXTBtnAtt"
                  onClick={() =>
                    setCurrentMonth(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth() + 1
                      )
                    )
                  }
                >
                  <img src={IMAGES.NextArrow} alt="Next" />
                </button>
                <h2 className="fw-bold manthNameBx">
                  {currentMonth.toLocaleString("default", { month: "long" })}{" "}
                  {currentMonth.getFullYear()}
                </h2>
              </div>
            </div>

            {loading ? (
              <p className="text-center text-muted">Loading...</p>
            ) : (
              <div
                className="d-grid calendarMainHLD"
                style={{ gridTemplateColumns: "repeat(7, 1fr)", gap: "0.5rem" }}
              >
                {dayNames.map((dayName) => (
                  <div key={dayName} className="fw-bold">
                    {dayName}
                  </div>
                ))}
                {emptySlots.map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {days.map((day) => {
                  const isoDate = formatDateLocal(day);
                  const holiday = holidays.find((h) => h.date === isoDate);
                  const record = records[isoDate];
                  const status = record?.status;
                  const isFuture = day > today;
                  const isToday = isoDate === formatDateLocal(today);

                  let bgClass = "bg-white text-dark";
                  if (!isFuture) {
                    if (status === "P")
                      bgClass =
                        "border-success text-success bg-light presentCus_P";
                    else if (status === "A")
                      bgClass =
                        "bg-light border-danger text-danger absentCus_A";
                    else if (status === "HA")
                      bgClass =
                        "bg-light border-danger text-danger absentCus_A";
                    else if (status === "HC" || status === "C")
                      bgClass = "bg-light border-info text-info casualCus_C";
                    else if (holiday?.type === "public")
                      bgClass = "bg-Hholiday bg-holidayBOX holidayCus_H";
                    else if (holiday?.type === "optional")
                      bgClass = "bg-Hholiday bg-holidayBOX holidayCus_H";
                    else if (holiday?.type === "weekend")
                      bgClass = "bg-purplecus bg-holidayBOX holidayCus_W";
                    else if (!status && !isToday && day < today) {
                      bgClass =
                        "bg-light border-danger text-danger absentCus_A";
                    }
                  }

                  let displayStatus = "";
                  if (status) {
                    displayStatus = status;
                  } else if (
                    holiday?.type === "optional" ||
                    holiday?.type === "public"
                  ) {
                    displayStatus = "H";
                  } else if (holiday?.type === "weekend") {
                    displayStatus = "W";
                  } else if (!isFuture && !isToday) {
                    displayStatus = "A";
                  }

                  const canClick =
                    !isToday || (isToday && record?.day_start_at);

                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => canClick && handleDateClick(day)}
                      style={{
                        cursor: canClick ? "pointer" : "default",
                        opacity: canClick ? 1 : 0.7,
                      }}
                      className={`border rounded text-center datebaxCus ${bgClass}`}
                      title={
                        holiday ? `${holiday.title} (${holiday.type})` : ""
                      }
                    >
                      <div className="w-100 position-relative">
                        <div className="holidateNumber">
                          {day.getDate()} <small>{displayStatus}</small>
                        </div>
                        {holiday && (
                          <div className="holidayName text-start"></div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Details Modal */}
      <Modals
        open={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title={`Attendance Details: ${selectedRecord?.date.toLocaleDateString()}`}
      >
        <div className="p-3">
          {(() => {
            if (!selectedRecord) return null;

            const isWeekend = selectedRecord.date.getDay() === 0;
            const isHoliday = !!selectedRecord.holiday;
            const record = selectedRecord.record;

            const hasLogs =
              record &&
              (record.day_start_at || ["P", "HA", "HC", "L"].includes(record.status));

            if (hasLogs && record) {
                  const isPastDate = (d: Date) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    return d < today;
                  };

                  const isPastUnfinished = 
                    isPastDate(selectedRecord.date) && 
                    record.day_start_at && 
                    !record.clock_out;

                  return (
                    <div>
                  <div className="row mb-3">
                    <div className="col-6">
                      <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                        <strong>Status:</strong>{" "}
                        <span
                          className={
                            record.status === "P"
                              ? "text-success"
                              : ["A", "HA"].includes(record.status)
                              ? "text-danger"
                              : "text-info"
                          }
                        >
                          {record.status || (record.clock_out ? "Present" : "Day not ended")}
                        </span>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                        <strong>Working Time:</strong>
                        <span className="d-flex justify-content-end align-items-center gap-1">
                          {record.day_start_at
                            ? record.clock_out
                              ? formatTime(record.total_work_seconds)
                              : isPastUnfinished ? (
                                  <span className="text-danger small fw-bold">Leaving for the day not clicked</span>
                              ) : "Ongoing"
                            : formatTime(record.total_work_seconds || 0)}
                          <button
                            className="border-0 bg-transparent p-0"
                            onClick={() => {
                              setShowWorkLogModal(true);
                              setShowDetailModal(false);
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
                        {formatTimeOnly(record.day_start_at)}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                        <strong>Day End Time:</strong>{" "}
                        {record.day_start_at
                          ? record.clock_out
                            ? formatTimeOnly(record.clock_out)
                            : "Day Not Ended"
                          : "N/A"}
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-6">
                      <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                        <strong>Breaks Taken:</strong> {record.breaks_count}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                        <strong>Total Break Time:</strong>
                        <span className="d-flex justify-content-end align-items-center gap-1">
                          {formatTime(record.total_break_seconds)}
                          {record.break_logs &&
                            Array.isArray(record.break_logs) &&
                            record.break_logs.length > 0 && (
                              <button
                                className="border-0 bg-transparent p-0"
                                onClick={() => {
                                  setShowBreakModal(true);
                                  setShowDetailModal(false);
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
                  <div className="row mt-3">
                    <div className="col-6">
                      <div className="d-flex justify-content-between align-items-center gap-2 p-3 rounded border bg-light">
                        <strong>View Activity:</strong>
                        <button
                          className="border-0 bg-transparent p-0"
                          onClick={() => {
                            setShowActivityViewModal(true);
                            setShowDetailModal(false);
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
                          onClick={() => {
                            setShowUpdateViewModal(true);
                            setShowDetailModal(false);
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
              // Check if it is TODAY and no record exists
              const isToday = formatDateLocal(selectedRecord.date) === formatDateLocal(new Date());

              return (
                <div className="text-center">
                  {isHoliday ? (
                    <div className="text-center">
                      <h3 className="text-info fs-5 alert alert-info py-2 w-50 m-auto">
                        Holiday
                      </h3>
                      <p>{selectedRecord.holiday?.title}</p>
                    </div>
                  ) : isWeekend ? (
                    <h3 className="text-primary">Weekend</h3>
                  ) : record?.status === "C" ? (
                    <h3 className="text-info fs-5 alert alert-info py-2 w-50 m-auto">
                      Casual Leave
                    </h3>
                  ) : record?.status === "L" ? (
                    <h3 className="text-warning fs-5 alert alert-warning py-2 w-50 m-auto">
                      Leave
                    </h3>
                  ) : isToday ? (
                     <h3 className="text-secondary fs-5 alert alert-secondary py-2 w-50 m-auto">
                        Day Not Started
                     </h3>
                  ) : (
                    <h3 className="text-danger fs-5 alert alert-danger py-2 w-50 m-auto">
                      Absent for the day
                    </h3>
                  )}
                </div>
              );
            }
          })()}
        </div>
      </Modals>

      {/* Break Details Modal */}
      <Modals
        open={showBreakModal}
        onClose={() => {
          setShowBreakModal(false);
          setShowDetailModal(true);
        }}
        title="Break Details"
        disableBackdropClick={false}
      >
        <div className="p-0 tableMain m-3">
          {selectedRecord?.record?.break_logs &&
          Array.isArray(selectedRecord.record.break_logs) &&
          selectedRecord.record.break_logs.length > 0 ? (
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
                  {selectedRecord.record.break_logs.map((log, index) => (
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
          setShowWorkLogModal(false);
          setShowDetailModal(true);
        }}
        title="Work Log Details"
        disableBackdropClick={false}
      >
        <div className="p-0 tableMain m-3">
          {selectedRecord?.record ? (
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
                  {calculateWorkLogs(selectedRecord.record).map((log, index) => {
                    const isPastDate = (d: Date) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return d < today;
                    };
                    const isPastUnfinished =
                      selectedRecord?.record &&
                      isPastDate(selectedRecord.date) &&
                      selectedRecord.record.day_start_at &&
                      !selectedRecord.record.clock_out;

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
        onClose={() => {
          setShowActivityViewModal(false);
          setShowDetailModal(true);
        }}
        title="Daily Activities"
        disableBackdropClick={false}
      >
        <div className="p-3">
          {selectedRecord?.record?.daily_plans ? (
            <div
              className="d-flex flex-column gap-3"
              style={{ maxHeight: "60vh", overflowY: "auto" }}
            >
              {selectedRecord.record.daily_plans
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
        onClose={() => {
          setShowUpdateViewModal(false);
          setIsEditingUpdate(false);
          setShowDetailModal(true);
        }}
        title="Daily Updates"
        disableBackdropClick={false}
      >
        <div className="p-3">
          {isEditingUpdate ? (
            <div className="d-flex flex-column gap-2">
              <textarea
                className="form-control"
                rows={5}
                value={updateText}
                onChange={(e) => setUpdateText(e.target.value)}
                placeholder="Enter your daily update..."
                maxLength={1000}
              />
              <div className="d-flex justify-content-end gap-2 mt-2">
                <button
                  className="btn btn-sm btn-secondary d-flex align-items-center gap-1"
                  onClick={() => setIsEditingUpdate(false)}
                >
                  <X size={16} /> Cancel
                </button>
                <button
                  className="btn btn-sm btn-primary d-flex align-items-center gap-1"
                  onClick={handleUpdateSave}
                >
                  <Save size={16} /> Save
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold text-muted">Update Content</span>
                {selectedRecord &&
                  formatDateLocal(selectedRecord.date) ===
                    formatDateLocal(new Date()) && 
                    selectedRecord?.record?.daily_updates && (
                    <button
                      className="btn btn-sm btn-link p-0 text-primary"
                      onClick={handleEditClick}
                      title="Edit Update"
                    >
                      <Edit2 size={18} />
                    </button>
                  )}
              </div>
              {selectedRecord?.record?.daily_updates ? (
                <div className="p-3 bg-light rounded border">
                  <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>
                    {selectedRecord.record.daily_updates}
                  </p>
                </div>
              ) : (
                <div className="text-center py-4 bg-light rounded">
                  <h5 className="text-muted mb-0">Empty Update</h5>
                </div>
              )}
            </>
          )}
        </div>
      </Modals>
    </div>
  );
}

export default EmployeeAttendancePage;
