import { useEffect, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import { IMAGES } from "../../assets/images";

type Holiday = {
  id?: number;
  date: string;
  title: string;
  type: "public" | "optional" | "weekend";
};

function CalendarManagePage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(false);

  // Drag select
  const [isDragging, setIsDragging] = useState(false);
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);

  // Modal states for holiday
  const [showModal, setShowModal] = useState(false);
  const [holidayTitle, setHolidayTitle] = useState("");
  const [holidayType, setHolidayType] = useState<"public" | "optional">(
    "public"
  );
  const [holidayDate, setHolidayDate] = useState<Date | null>(null);
  const [errors, setErrors] = useState<{ title?: string }>({});

  // Weekend modal
  const [showWeekendModal, setShowWeekendModal] = useState(false);
  const [weekendDays, setWeekendDays] = useState<number[]>([]);
  const [weekendStart, setWeekendStart] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [weekendEnd, setWeekendEnd] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [weekendError, setWeekendError] = useState("");


             


  // Confirm delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [holidayToDelete, setHolidayToDelete] = useState<Holiday | null>(null);

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const firstDayOfMonth =
    (new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() +
      6) %
    7;
  const emptySlots = Array(firstDayOfMonth).fill(null);

  // ---------- HELPERS ----------
  const normalizeDate = (d: Date) => {
    const nd = new Date(d);
    nd.setHours(0, 0, 0, 0);
    return nd;
  };
  const todayNorm = normalizeDate(new Date());

  // parse 'YYYY-MM-DD' into local Date (avoids timezone parsing issues)
  const parseDateStringLocal = (iso: string) => {
    const [y, m, dd] = iso.split("-").map(Number);
    return new Date(y, m - 1, dd);
  };

  // Format date as YYYY-MM-DD local
  const formatDateLocal = (date: Date) => {
    const tzOffset = date.getTimezoneOffset() * 60000; // ms
    return new Date(date.getTime() - tzOffset).toISOString().split("T")[0];
  };
  // Truncate to max 7 words



  // Fetch all holidays
  const fetchData = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("holidays").select("*");
    if (error) console.error("Holiday fetch error:", error);
    else setHolidays(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Toggle holiday (open add modal or delete modal) — only for future dates
  const toggleHoliday = async (date: Date) => {
    const isoDate = formatDateLocal(date);
    const existing = holidays.find((h) => h.date === isoDate);

    // disallow operations on past or today
    const dateNorm = normalizeDate(date);
    if (dateNorm.getTime() <= todayNorm.getTime()) {
      // you can show toast / message; keep simple alert for debugging
      // (in production replace with toast/alert UI)
      // alert("Cannot add or remove holidays on past or today's dates.");
      return;
    }

    if (existing) {
      // if existing is in past (shouldn't happen because we filtered above), block deletion.
      const existingDate = parseDateStringLocal(existing.date);
      if (normalizeDate(existingDate).getTime() <= todayNorm.getTime()) {
        return;
      }
      // Instead of window.confirm, show custom modal
      setHolidayToDelete(existing);
      setShowDeleteModal(true);
    } else {
      setHolidayDate(date);
      setHolidayTitle("");
      setHolidayType("public");
      setShowModal(true);
    }
  };

  // Save / update holiday
  const saveHoliday = async () => {
    if (!holidayDate || !holidayTitle.trim()) {
      setErrors({ title: "Please add holiday title." }); // show error
      return;
    }

    // prevent saving past/today
    const dateNorm = normalizeDate(holidayDate);
    if (dateNorm.getTime() <= todayNorm.getTime()) {
      setErrors({ title: "Cannot add holiday for past or today's date." });
      return;
    }

    const isoDate = formatDateLocal(holidayDate);
    const { error } = await supabase
      .from("holidays")
      .upsert([{ date: isoDate, title: holidayTitle, type: holidayType }], {
        onConflict: "date",
      });

    if (error) console.error("Error saving holiday:", error.message);
    else {
      setShowModal(false);
      fetchData();
    }
  };


const truncate = (str: string, len: number) =>
  str.length > len ? str.substring(0, len) + "..." : str;

  // Capitalize + truncate
// Capitalize + truncate to 7 words




  // Confirm delete holiday
  const confirmDeleteHoliday = async () => {
    if (!holidayToDelete?.id) return;

    // double-check date not in past before deleting
    const hDate = parseDateStringLocal(holidayToDelete.date);
    if (normalizeDate(hDate).getTime() <= todayNorm.getTime()) {
      setShowDeleteModal(false);
      setHolidayToDelete(null);
      return;
    }

    const { error } = await supabase
      .from("holidays")
      .delete()
      .eq("id", holidayToDelete.id);
    if (error) console.error(error.message);
    setShowDeleteModal(false);
    setHolidayToDelete(null);
    fetchData();
  };

  // Open weekend modal
  const openWeekendModal = () => {
    setWeekendDays([]);
    setWeekendStart(new Date().toISOString().split("T")[0]);
    setWeekendEnd(new Date().toISOString().split("T")[0]);
    setShowWeekendModal(true);
  };

// helper function (place it outside your component)
const getMondayFirstDay = (day: number) => {
  return (day + 6) % 7;
};

const saveWeekends = async () => {
  console.log("Saving weekends for days:", weekendDays, weekendStart, weekendEnd);
  const start = new Date(weekendStart);
  const end = new Date(weekendEnd);
  const newWeekends: Holiday[] = [];
  const today = new Date();
today.setHours(0, 0, 0, 0); // normalize

if (end < today) {
  setWeekendError("❌ You selected outdated dates. Please choose upcoming dates only.");
  return; // stop saving
}
if (start < today) {
  setWeekendError("❌ You selected outdated dates. Please choose upcoming dates only.");
  return; // stop saving
}

// reset error if valid
setWeekendError("");


  if (end < start) {
    const tmp = new Date(start);
    start.setTime(end.getTime());
    end.setTime(tmp.getTime());
  }

  const { error: deleteError } = await supabase
    .from("holidays")
    .delete()
    .eq("type", "weekend")
    .gte("date", formatDateLocal(todayNorm));
  if (deleteError) console.error(deleteError.message);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const current = new Date(d);
    const currentNorm = normalizeDate(current);
    if (currentNorm.getTime() <= todayNorm.getTime()) continue;

    const dayIndex = getMondayFirstDay(current.getDay()); // now works ✅

    if (weekendDays.includes(dayIndex)) {
      newWeekends.push({
        date: formatDateLocal(current),
        title: "Weekend",
        type: "weekend",
      });
    }
  }

  if (newWeekends.length > 0) {
    const { error } = await supabase
      .from("holidays")
      .upsert(newWeekends, { onConflict: "date" });
    if (error) console.error(error.message);
  }

  setShowWeekendModal(false);
  fetchData();
};


  // Calendar helpers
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

  // Drag handlers
  const handleMouseDown = (day: Date) => {


    const dayNorm = normalizeDate(day);
    // only start drag if day is strictly in the future (not today)
    if (dayNorm.getTime() <= todayNorm.getTime()) {
      setIsDragging(false);
      setSelectedDates([]);
      return;
    }
    setIsDragging(true);
    setSelectedDates([day]);
  };

  const handleMouseEnter = (day: Date) => {
    console.log("Mouse enter:", day, "isDragging:", isDragging);
    const dayNorm = normalizeDate(day);
    if (isDragging && dayNorm.getTime() > todayNorm.getTime()) {
      setSelectedDates((prev) =>
        !prev.find((d) => normalizeDate(d).getTime() === dayNorm.getTime())
          ? [...prev, day]
          : prev
      );
    }
  };

  const handleMouseUp = async () => {
    setIsDragging(false);
    if (selectedDates.length > 0) {
      // filter only future dates to be safe
      const futureDates = selectedDates.filter(
        (d) => normalizeDate(d).getTime() > todayNorm.getTime()
      );
      for (const day of futureDates) await toggleHoliday(day);
      setSelectedDates([]);
    }
  };

  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
  // Dynamic Upcoming Events (sorted)
  const upcomingEvents = holidays
    .filter((h) => {
      const d = new Date(h.date);
      const monthMatches = d.getMonth() === currentMonth.getMonth();
      const yearMatches = d.getFullYear() === currentMonth.getFullYear();
      return monthMatches && yearMatches;
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="" onMouseUp={handleMouseUp}>

       <div className="main-heading">
          <div className="row">
            <div className="col-lg-12">
              <h1>Attendance </h1>
              <p>Daily attendance summary</p>
            </div>
          </div>
        </div>
      {/* ... rest of your JSX (unchanged) ... */}
      <div className="row">
        {/* Upcoming Events */}
        <div className="col-md-3">
          <div className="upcomingholidayClnd">
            <h2 className="fw-bold">
              Monthly Event <span>{upcomingEvents.length}</span>
            </h2>
            <div id="style-5" className="calendarListItem">
              {upcomingEvents.length === 0 && (
                <p className="text-muted">No upcoming events</p>
              )}
             {upcomingEvents.map((event) => {
  const eventDate = new Date(event.date);
  const today = new Date();

  // Remove time portion to compare only date
  today.setHours(0, 0, 0, 0);
  eventDate.setHours(0, 0, 0, 0);

  const isPast = eventDate < today;

  return (
    <div
      key={event.date}
      className={`clndItem ${
        event.type === "public"
          ? "clndItemPublic"
          : event.type === "optional"
          ? "clndItemOption"
          : "clndItemWeekly"
      }`}
    >
      <h6>{truncate(event.title, 17)}</h6>
      <p>
        <img
          src={
            event.type === "public"
              ? IMAGES.PublicCalendarIcon
              : event.type === "optional"
              ? IMAGES.OptionCalendarIcon
              : IMAGES.CalendarIcon
          }
          alt="Calendar"
        />{" "}
        {new Date(event.date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}

        <button
          className={`btn btn-sm ms-2 ${
            isPast ? "btn-secondary disabled" : "btn-danger"
          }`}
          disabled={isPast}
          onClick={() => {
            if (!isPast) {
              setHolidayToDelete(event);
              setShowDeleteModal(true);
            }
          }}
        >
          Delete
        </button>
      </p>
    </div>
  );
})}

            </div>
          </div>
        </div>

        {/* Calendar grid (same rendering) */}
        <div className="col-md-9 h-100">
          <div className="tableMain">
            {/* Month Navigation */}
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
                  <img src={IMAGES.PreviousArrow} alt="Right Arrow Icon" />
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
                  <img src={IMAGES.NextArrow} alt="Right Arrow Icon" />
                </button>
                <h2 className="fw-bold manthNameBx">
                  {currentMonth.toLocaleString("default", { month: "long" })}{" "}
                  {currentMonth.getFullYear()}
                </h2>
              </div>
              <div className="col-auto ms-auto d-flex gap-2">
                <button className="cusMainBTN" onClick={openWeekendModal}>
                  Set Weekends
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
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
                const holiday = holidays.find(
                  (h) => h.date === formatDateLocal(day)
                );
                const isSelected = selectedDates.some(
                  (d) => normalizeDate(d).getTime() === normalizeDate(day).getTime()
                );

                let bgClass = "bg-white text-dark";
                if (isSelected) bgClass = "bg-warning text-dark";
                else if (holiday) {
                  bgClass =
                    holiday.type === "public"
                      ? "bg-dangercus bg-holidayBOX"
                      : holiday.type === "optional"
                      ? "bg-orangecus bg-holidayBOX"
                      : "bg-purplecus bg-holidayBOX";
                }

                return (
                  <div
                    key={day.toISOString()}
                    onMouseDown={() => handleMouseDown(day)}
                    onMouseEnter={() => handleMouseEnter(day)}
                    className={`border rounded text-center cursor-pointer datebaxCus ${bgClass}`}
                    title={
                      holiday
                        ? `${capitalize(holiday.title)} (${capitalize(
                            holiday.type
                          )})`
                        : ""
                    }
                  >
                    <div className="w-100 position-relative">
                      <div className="holidateNumber">{day.getDate()}</div>
            {holiday && (
  <div className="holidayName">
    
    {truncate(capitalize(holiday.title), 10)}
  </div>
)}

                      <div className="CloseEventCus">
                        <img src={IMAGES.CloseButtonIcon} alt="Close Icon" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <p className="text-center mt-3 text-secondary">Loading data...</p>
      )}

      {/* Holiday Modal (unchanged) */}
      {showModal && (
        <div
          className="modal show d-block custu-modal-popup cusOverly"
          tabIndex={-1}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add Holiday</h5>
                <button
                  type="button"
                  className="close"
                  onClick={() => setShowModal(false)}
                >
                  <img alt="Close Icon" src={IMAGES.CloseButtonIcon} />
                </button>
              </div>
              <div className="modal-body">
                <div className="p-4">
               <input
  type="text"
  placeholder="Holiday Title"
  className="form-control mb-3"
  value={holidayTitle}
  maxLength={20}   // ✅ yaha limit laga di
  onChange={(e) => setHolidayTitle(e.target.value)}
/>
                  <div className="form-check form-check-inline">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="holidayType"
                      id="public"
                      value="public"
                      checked={holidayType === "public"}
                      onChange={() => setHolidayType("public")}
                    />
                    <label className="form-check-label" htmlFor="public">
                      Public
                    </label>
                  </div>
                  <div className="form-check form-check-inline">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="holidayType"
                      id="optional"
                      value="optional"
                      checked={holidayType === "optional"}
                      onChange={() => setHolidayType("optional")}
                    />
                    <label className="form-check-label" htmlFor="optional">
                      Optional
                    </label>
                  </div>

                  {errors.title && (
                    <p className="text-danger small mb-2">{errors.title}</p>
                  )}
                  <div className="modal-footer p-0">
                    <button
                      type="button"
                      className="btn-secondary-cust"
                      onClick={() => setShowModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-primary-cust"
                      onClick={saveHoliday}
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Weekend Modal (changed: min on both date inputs) */}
      {showWeekendModal && (
       <div
  className="modal show d-block custu-modal-popup cusOverly"
  tabIndex={-1}
>
  <div className="modal-dialog">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title fw-semibold">Set Weekends</h5>
        <button
          type="button"
          className="close"
          onClick={() => setShowWeekendModal(false)}
        >
          <img alt="Close Icon" src={IMAGES.CloseButtonIcon} />
        </button>
      </div>

      <div className="modal-body">
        <div className="p-4">
          {/* ✅ Days Selection */}
          <div className="mb-4 d-flex gap-3 flex-wrap weekdayCheckid">
            {dayNames.map((day, idx) => (
              <div
                className="d-flex justify-content-center align-items-center gap-2"
                key={idx}
              >
                <input
                  id={`weekend-day-${idx}`}
                  type="checkbox"
                  value={idx}
                  checked={weekendDays.includes(idx)}
                  onChange={(e) => {
                    const dayNum = parseInt(e.target.value);
                    if (e.target.checked)
                      setWeekendDays([...weekendDays, dayNum]);
                    else
                      setWeekendDays(weekendDays.filter((d) => d !== dayNum));
                  }}
                />
                <label htmlFor={`weekend-day-${idx}`} className="mb-0">
                  {day}
                </label>
              </div>
            ))}
          </div>

          {/* ✅ From-To Dates */}
          <div className="d-flex flex-column gap-2 mb-3">
            <div className="d-flex gap-2">
              <div className="flex-fill">
                <label className="form-label fw-medium">From Date</label>
                <input
                  type="date"
                  className="form-control"
                  min={new Date().toISOString().split("T")[0]}
                  value={weekendStart}
                  onChange={(e) => {
                    const newStart = e.target.value;
                    setWeekendStart(newStart);

                    // Auto-correct if end date < start date
                    if (weekendEnd && newStart > weekendEnd) {
                      setWeekendEnd(newStart);
                    }
                  }}
                />
              </div>

              <div className="flex-fill">
                <label className="form-label fw-medium">To Date</label>
                <input
                  type="date"
                  className="form-control"
                  min={weekendStart || new Date().toISOString().split("T")[0]}
                  value={weekendEnd}
                  onChange={(e) => {
                    const newEnd = e.target.value;
                    if (weekendStart && newEnd < weekendStart) {
                      setWeekendError("To Date cannot be earlier than From Date.");
                    } else {
                      setWeekendError("");
                    }
                    setWeekendEnd(newEnd);
                  }}
                />
              </div>
            </div>
          </div>

          {/* ✅ Validation Messages */}
          {weekendError && (
            <div className="alert alert-danger py-2 mb-3">
              {weekendError}
            </div>
          )}

          {!weekendError && weekendDays.length === 0 && (
            <div className="alert alert-warning py-2 mb-3">
              Please select at least one weekend day.
            </div>
          )}

          {/* ✅ Footer Buttons */}
          <div className="modal-footer p-0 mt-3">
            <button
              type="button"
              className="btn-secondary-cust "
              onClick={() => setShowWeekendModal(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary-cust"
              onClick={saveWeekends}
              disabled={
                !weekendStart ||
                !weekendEnd ||
                weekendDays.length === 0 ||
                !!weekendError
              }
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

      )}

      {/* Delete Confirmation Modal (unchanged logic, but confirmDeleteHoliday double-checks date) */}
   {showDeleteModal && holidayToDelete && (
  <div
    className="modal show d-block custu-modal-popup cusOverly"
    tabIndex={-1}
  >
    <div className="modal-dialog">
      <div className="modal-content">
        <div className="modal-body">
          <div className="p-4 text-center">
            <img
              src={IMAGES.DeleteIcon}
              alt="Delete Icon"
              className="m-auto mb-4 pt-3"
            />

            {/* Get today's date */}
            {(() => {
              const today = new Date();
              const holidayDate = new Date(holidayToDelete.date); // assuming `holidayToDelete.date` exists
              const isPast = holidayDate < today;
              return (
                <>
                  <p className="text-break word-break">
                    Are you sure you want to delete holiday &nbsp;
                    <strong>{holidayToDelete.title}</strong> on{" "}
                    <strong>
                      {holidayDate.toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </strong>
                    ?
                  </p>

                  {isPast ? (
                    <p className="text-danger">
                      You cannot delete this holiday. The date has already passed.
                    </p>
                  ) : null}

                  <div className="modal-footer d-flex align-items-center justify-content-center flex-nowrap">
                    <button
                      type="button"
                      className="btn-secondary-cust w-100"
                      onClick={() => setShowDeleteModal(false)}
                    >
                      {isPast ? "Close" : "Cancel"}
                    </button>

                    {!isPast && (
                      <button
                        type="button"
                        className="btn-delete-cust w-100"
                        onClick={confirmDeleteHoliday}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  </div>
)}

    </div>
  );
}

export default CalendarManagePage;
