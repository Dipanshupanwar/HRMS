import React, { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { fetchAttendanceData} from "../../store/attendanceSlice"
import dayjs from "dayjs";

interface Props {
  empId: number;
}

const AttendanceCalendar: React.FC<Props> = ({ empId }) => {
  const dispatch = useAppDispatch();
  const { records, holidays, loading } = useAppSelector((state) => state.attendance);

  const [currentMonth, setCurrentMonth] = useState(dayjs());

  const year = currentMonth.year();
  const month = currentMonth.month(); // 0-indexed
  const daysInMonth = currentMonth.daysInMonth();

  useEffect(() => {
    if (empId) {
      dispatch(fetchAttendanceData({ month, year, totalDays: daysInMonth }));
    }
  }, [dispatch, empId, month, year, daysInMonth]);

  const getStatusColor = (day: number) => {
    const key = `${empId}-${year}-${month}-${day}`;
    const record = records[key];

    if (holidays.includes(dayjs(new Date(year, month, day)).format("YYYY-MM-DD"))) {
      return "bg-gray-300"; // Holiday
    }
    // Assuming status logic uses P/A/L or Present/Absent/Leave, adapting to object access
    const status = typeof record === 'object' ? record?.status : record;
    
    if (status === "Present" || status === "P") return "bg-green-500";
    if (status === "Absent" || status === "A") return "bg-red-500";
    if (status === "Leave" || status === "L") return "bg-yellow-400";
    return "bg-white"; // No data
  };

  return (
    <div className="p-4">
      <div className="flex justify-between mb-3">
        <button onClick={() => setCurrentMonth(currentMonth.subtract(1, "month"))}>
          ◀ Prev
        </button>
        <h2 className="text-lg font-bold">
          {currentMonth.format("MMMM YYYY")}
        </h2>
        <button onClick={() => setCurrentMonth(currentMonth.add(1, "month"))}>
          Next ▶
        </button>
      </div>

      {loading ? (
        <p>Loading attendance...</p>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            return (
              <div
                key={day}
                className={`text-center p-2 rounded ${getStatusColor(day)}`}
              >
                {day}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AttendanceCalendar;