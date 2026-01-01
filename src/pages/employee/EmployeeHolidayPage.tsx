import { useEffect, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import { IMAGES } from "../../assets/images";

type Holiday = {
  id?: number;
  date: string;
  title: string;
  type: "public" | "optional" | "weekend";
};

const EmployeeHolidaysPage = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(false);
const truncate = (str: string, len: number) =>
  str.length > len ? str.substring(0, len) + "..." : str;

  // Drag select
  // const [isDragging, setIsDragging] = useState(false);
  const [selectedDates] = useState<Date[]>([]);

  // Modal states for holiday
  // const [showModal, setShowModal] = useState(false);
  // const [holidayTitle, setHolidayTitle] = useState("");
  // const [holidayType, setHolidayType] = useState<"public" | "optional">("public");
  // const [holidayDate, setHolidayDate] = useState<Date | null>(null);

  // Weekend modal
  // const [showWeekendModal, setShowWeekendModal] = useState(false);
  // const [weekendDays, setWeekendDays] = useState<number[]>([]);
  // const [weekendStart, setWeekendStart] = useState<string>(new Date().toISOString().split("T")[0]);
  // const [weekendEnd, setWeekendEnd] = useState<string>(new Date().toISOString().split("T")[0]);

  // Confirm delete modal
  // const [showDeleteModal, setShowDeleteModal] = useState(false);
  // const [holidayToDelete, setHolidayToDelete] = useState<Holiday | null>(null);

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const firstDayOfMonth =
    (new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() +
      6) %
    7;
  const emptySlots = Array(firstDayOfMonth).fill(null);




  // const getMondayFirstDay = (jsDay: number) => (jsDay + 6) % 7;

  // Format date as YYYY-MM-DD local
  const formatDateLocal = (date: Date) => {
    const tzOffset = date.getTimezoneOffset() * 60000; // ms
    return new Date(date.getTime() - tzOffset).toISOString().split("T")[0];
  };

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

  // Toggle holiday
  // const toggleHoliday = async (date: Date) => {
  //   const isoDate = formatDateLocal(date);
  //   const existing = holidays.find((h) => h.date === isoDate);

  //   if (existing) {
  //     // Instead of window.confirm, show custom modal
  //     setHolidayToDelete(existing);
  //     setShowDeleteModal(true);
  //   } else {
  //     setHolidayDate(date);
  //     setHolidayTitle("");
  //     setHolidayType("public");
  //     setShowModal(true);
  //   }
  // };

  // Save / update holiday
  // const saveHoliday = async () => {
  //   if (!holidayDate || !holidayTitle.trim()) return;

  //   const isoDate = formatDateLocal(holidayDate);
  //   const { error } = await supabase.from("holidays").upsert(
  //     [{ date: isoDate, title: holidayTitle, type: holidayType }],
  //     { onConflict: "date" }
  //   );

  //   if (error) console.error("Error saving holiday:", error.message);
  //   else {
  //     setShowModal(false);
  //     fetchData();
  //   }
  // };
  // Confirm delete holiday
  // const confirmDeleteHoliday = async () => {
  //   if (!holidayToDelete?.id) return;
  //   const { error } = await supabase.from("holidays").delete().eq("id", holidayToDelete.id);
  //   if (error) console.error(error.message);
  //   setShowDeleteModal(false);
  //   setHolidayToDelete(null);
  //   fetchData();
  // };

  // Open weekend modal
  // const openWeekendModal = () => {
  //   setWeekendDays([]);
  //   setWeekendStart(new Date().toISOString().split("T")[0]);
  //   setWeekendEnd(new Date().toISOString().split("T")[0]);
  //   setShowWeekendModal(true);
  // };

  // Save weekends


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
  // const handleMouseDown = (day: Date) => { setIsDragging(true); setSelectedDates([day]); };
  // const handleMouseEnter = (day: Date) => {
  //   if (isDragging) {
  //     setSelectedDates((prev) => (!prev.find((d) => d.toDateString() === day.toDateString()) ? [...prev, day] : prev));
  //   }
  // };
  // const handleMouseUp = async () => {
  //   setIsDragging(false);
  //   if (selectedDates.length > 0) {
  //     for (const day of selectedDates) await toggleHoliday(day);
  //     setSelectedDates([]);
  //   }
  // };
  // Dynamic Upcoming Events (sorted)
  const capitalize = (str?: string | null) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
const upcomingEvents = holidays
  .filter((h) => {
    const d = new Date(h.date);
    const monthMatches = d.getMonth() === currentMonth.getMonth();
    const yearMatches = d.getFullYear() === currentMonth.getFullYear();
    return monthMatches && yearMatches;
  })
  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <>
      <div className="">
        <div className="main-heading">
          <div className="row">
            <div className="col-lg-12">
              <h1>Holidays</h1>
              <p>Here’s your weekend with holidays</p>
            </div>
          </div>
        </div>
        <div className="row">
          {/* Upcoming Events */}
          <div className="col-md-3">
            <div className="upcomingholidayClnd">
              <h2 className="fw-bold">
                Upcoming Event <span>{upcomingEvents.length}</span>
              </h2>
              <div id="style-5" className="calendarListItem">
                {upcomingEvents.length === 0 && (
                  <p className="text-muted">No upcoming events</p>
                )}
                {upcomingEvents.map((event) => (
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
                    <h6>{truncate(capitalize(event.title),8)}</h6>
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
                      {/* {new Date(event.date).toLocaleDateString()} */}
                      {new Date(event.date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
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
                {/* <div className="col-auto ms-auto d-flex gap-2">
                    <button className="cusMainBTN" onClick={openWeekendModal}>Set Weekends</button>
                  </div> */}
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
                    (d) => d.toDateString() === day.toDateString()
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
                      // onMouseDown={() => handleMouseDown(day)}
                      // onMouseEnter={() => handleMouseEnter(day)}
                      className={`border rounded text-center cursor-pointer datebaxCus ${bgClass}`}
                      title={
                        holiday ? `${holiday.title} (${holiday.type})` : ""
                      }
                    >
                      <div className="w-100 position-relative">
                        <div className="holidateNumber">{day.getDate()}</div>
                        {holiday && (
                          <div className="holidayName">{holiday.title}</div>
                        )}
                        {/* <div className="CloseEventCus"><img src={IMAGES.CloseButtonIcon} alt="Close Icon" /></div> */}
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
      </div>
    </>
  );
};

export default EmployeeHolidaysPage;
