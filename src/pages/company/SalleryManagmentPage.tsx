import React, { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import type { RootState } from "../../store";
import { fetchEmployees } from "../../store/employeesSlice";
import { fetchSalaries } from "../../store/salariesSlice";
import { fetchAttendanceData } from "../../store/attendanceSlice";
import { IMAGES } from "../../assets/images";
import { Search } from "lucide-react";
import { getEmployeeIdByUserId } from "./dashboard";
import { supabase } from "../../supabase/supabaseClient";
import { Oval } from "react-loader-spinner";
import Modals from "../../components/Modals";
import toast from "react-hot-toast";

const daysInMonth = (month0: number, year: number) =>
  new Date(year, month0 + 1, 0).getDate();

console.log("this is emp",getEmployeeIdByUserId(63));

const fmtLocal = (d: Date) =>
  d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

type Row = {
  id: number; // Internal DB ID
  employee_id: number | string;
  name: string;
  basic_salary: number;
  working_days: number;
  p: number;
  a: number;
  c: number;   // Casual Leave
  hc: number;  // Half Casual
  ha: number;  // Half Absent
  payable_days: number;
  daily_rate: number;
  payable_salary: number;
  deduction: number;
  pf: number;
  pt: number;
  ot: number;
  paid_leave: number; // For reference/display if needed, or derived from C+HC
  total_deduction: number;
  other_allowance: number;
  hra: number;
  final_salary: number;
};

const SalaryManagementPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const [current, setCurrent] = useState(new Date());
  // ... (unchanged)


  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [leavePolicy, setLeavePolicy] = useState<any | null>(null);
  const month0 = current.getMonth();
  const year = current.getFullYear();
  const totalDays = daysInMonth(month0, year);


  

  const {
    items: employees,
    loading: empLoading,
    error: empErr,
  } = useAppSelector((s: RootState) => s.employees);
  const {
    items: salaries,
    loading: salLoading,
    error: salErr,
  } = useAppSelector((s: RootState) => s.salaries);
  const {
    records,
    holidays: holidayDates,
    loading: attLoading,
    error: attErr,
  } = useAppSelector((s: RootState) => s.attendance);

  useEffect(() => {
    if (employees.length === 0) dispatch(fetchEmployees());
    dispatch(fetchSalaries());
    dispatch(fetchAttendanceData({ month: month0, year, totalDays }));
  }, [dispatch, month0, year, totalDays, employees.length]);

const truncate = (str: string, len: number) =>
  str.length > len ? str.substring(0, len) + "..." : str;

useEffect(() => {
  const fetchPolicy = async () => {
    const endOfMonth = new Date(year, month0, totalDays)
      .toISOString()
      .slice(0, 10);

    const { data, error } = await supabase
      .from("leave_policies")
      .select("*")
      .lte("effective_date", endOfMonth)
      .order("effective_date", { ascending: false })
      .limit(1);

    if (!error && data.length > 0) {
      setLeavePolicy(data[0]);
    }
  };

  fetchPolicy();
}, [month0, year, totalDays]);


  // Map salaries to employee
  const salaryByEmployee = useMemo(() => {
    const endOfMonthStr = fmtLocal(new Date(year, month0, totalDays));
    const map = new Map<number, any>();
    const grouped = new Map<number, any[]>();
    salaries.forEach((s) => {
      const arr = grouped.get(s.employee_id) || [];
      arr.push(s);
      grouped.set(s.employee_id, arr);
    });
    grouped.forEach((arr, empId) => {
      arr.sort((a, b) => a.effective_date.localeCompare(b.effective_date));
      let chosen = arr[0];
      for (const item of arr) {
        if (item.effective_date <= endOfMonthStr) chosen = item;
      }
      map.set(empId, chosen);
    });
    return map;
  }, [salaries, month0, year, totalDays]);

  const nonWorkingDateSet = useMemo(
    () => new Set(holidayDates),
    [holidayDates]
  );
  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
  // Calculate Actual Working Days (Total - Holidays - Weekends)
  const workingDays = useMemo(() => {
    let nonWorkingCount = 0;
    for (let d = 1; d <= totalDays; d++) {
       // Here we rely ONLY on the admin-set holidays/weekends from DB
       const dateObj = new Date(year, month0, d);
       const ds = fmtLocal(dateObj);
       // const dayOfWeek = dateObj.getDay(); 

       // If it is in the nonWorkingDateSet (which includes weekends set by admin)
       if (nonWorkingDateSet.has(ds)) {
           nonWorkingCount++;
       }
    }
    return totalDays - nonWorkingCount;
  }, [nonWorkingDateSet, totalDays, month0, year]);

  // Generate salary rows
  const rows: Row[] = useMemo(() => {
    return employees
      .filter((emp) => {
        if (!emp.joining_date) return true; 
        const joining = new Date(emp.joining_date);
        return (
          joining.getFullYear() < year ||
          (joining.getFullYear() === year && joining.getMonth() <= month0)
        );
      })
      .map((emp) => {
        const s = salaryByEmployee.get(emp.id);
        const basic_salary = s?.basic_salary ?? 0;
        const pf = s?.provident_fund ?? 0;
        const pt = s?.professional_tax ?? 0;
        const ot = s?.other_deduction ?? 0;
        const other_deduction = s?.other_deduction ?? 0;
        const other_allowance = s?.other_allowance ?? 0;
        const hra = s?.hra ?? 0;

        let p = 0,
            a = 0,
            c = 0, 
            hc = 0,
            ha = 0;

        for (let d = 1; d <= totalDays; d++) {
           const dateObj = new Date(year, month0, d);
           const ds = fmtLocal(dateObj);
           // const dayOfWeek = dateObj.getDay();
           
           // Check if joining date is in future of this day (ignore days before joining)
          //  if (emp.joining_date && new Date(emp.joining_date) > dateObj) {
          //      continue; 
          //  }
           
           // Check for Holidays or Weekends (From DB Only)
           const isHolidayOrWeekend = nonWorkingDateSet.has(ds);

           const key = `${emp.id}-${year}-${month0}-${d}`;
           const record = records[key];
           const status = record?.status;

           if (status) {
              // Admin explicitly marked something
              if (status === "P") p++;
              else if (status === "C") c++;
              else if (status === "HC") hc++;
              else if (status === "HA") ha++;
              else if (status === "A") a++;
           } else {
               // No record found (Unmarked)
               if (!isHolidayOrWeekend) {
                   // If it's a working day and no record => Absent
                   a++;
               }
               // If it's a holiday/weekend and no record => Ignore
           }
        }

        // Calculation Logic
        
        // Paid Leaves (Merged C)
        const combined_c = c + (hc * 0.5);

        // Absent (Merged A)
        const combined_a = a + (ha * 0.5);

        // Present (Merged P)
        const combined_p = p + (hc * 0.5) + (ha * 0.5);

        // Effective Payable Days (For Display/Reference, though salary is now deduction-based)
        const payable_days = combined_p + combined_c;
        
        // 1. Daily Rate (One Day Salary)
        const daily_rate = workingDays > 0 ? basic_salary / workingDays : 0;

        // 2. Absent Deduction (AD)
        const ad_value = Math.round(combined_a * daily_rate);

        // 3. Total Deduction (TD)
        const total_deduction = ad_value + pf + pt + other_deduction;

        // 4. Net Salary (NS)
        // Formula: (Basic + HRA + OA) - TD
        const final_salary = Math.round((basic_salary + hra + other_allowance) - total_deduction);

        // Payable Salary (Implicitly Basic - AD, but for display let's show what 'Earned' basic is? 
        // Or just keep it as Basic - AD. Prior code had 'payable_salary' as 'Basic - Deduction'.
        // Let's set payable_salary to (Basic - AD) to stay consistent with the "Earnings" concept before allowances.
        const payable_salary = Math.round(basic_salary - ad_value);

        return {
          id: emp.id, // Internal System ID (BigInt/Number)
          employee_id: emp.employee_id, // Display ID (String, e.g. EMP211)
          name: `${emp.first_name ?? ""} ${emp.last_name ?? ""}`.trim() || `Emp ${emp.id}`,
          basic_salary,
          working_days: workingDays,
          p: combined_p, 
          a: combined_a,
          c: combined_c,
          hc,
          ha,
          paid_leave: combined_c,
          payable_days,
          daily_rate: Math.round(daily_rate),
          payable_salary, 
          deduction: ad_value, // Mapped to AD column
          pf,
          pt,
          ot, 
          total_deduction,
          final_salary,
          other_allowance,
          hra
        };
      });
  }, [
    employees,
    salaryByEmployee,
    records,
    totalDays,
    month0,
    year,
    nonWorkingDateSet,
    workingDays,
    leavePolicy
  ]);

  // Filter rows by search
  const filteredRows = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.employee_id.toString().includes(q)
    );
  }, [rows, search]);
  const [salleryPerPage, setRowsPerPage] = useState(10); // default entries

  // calculate start index dynamically

  // Pagination
  const totalPages = Math.ceil(filteredRows.length / salleryPerPage);
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * salleryPerPage,
    currentPage *   salleryPerPage
  );

  // Payment & Modal States
  const [paymentRecords, setPaymentRecords] = useState<Record<string, any>>({});
  const [showPayModal, setShowPayModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPayData, setSelectedPayData] = useState<any>(null);
  const [payRemark, setPayRemark] = useState("");
  const [isProcessingPay, setIsProcessingPay] = useState(false);

  // Locking Logic: Pay active only for past months
  // If Today is Dec 1, we can pay for Nov.
  // Logic: detailed comparison of year/month.
  const isPayAllowed = useMemo(() => {
     const todayDate = new Date();
     const currentMonthIndex = todayDate.getMonth(); // 0-11
     const currentYear = todayDate.getFullYear();
     
     if (year < currentYear) return true; // Past year
     if (year === currentYear && month0 < currentMonthIndex) return true; // Past month
     return false; // Current or future month
  }, [month0, year]);

  const fetchPaymentStatus = async () => {
     const monthStr = `${year}-${String(month0 + 1).padStart(2, "0")}-01`; // 'YYYY-MM-01'
     
     const { data, error } = await supabase
       .from("salary_payments")
       .select("*")
       .eq("salary_month", monthStr);

     if (error) {
       console.error("Error fetching payment status:", error);
     } else {
       const map: Record<string, any> = {};
       data?.forEach(row => {
          map[row.employee_id] = row; // row.employee_id is the BigInt PK from DB
       });
       setPaymentRecords(map);
     }
  };

  useEffect(() => {
     if (employees.length > 0) {
         fetchPaymentStatus();
     }
  }, [month0, year, employees.length]);

  const handlePayClick = (row: Row) => {
      setSelectedPayData(row);
      setPayRemark("");
      setShowPayModal(true);
  };

  const handleViewClick = (row: Row) => {
     const record = paymentRecords[row.id]; // Use Internal ID
     if (record) {
         setSelectedPayData({ ...row, ...record }); // Merge row with DB record
         setShowViewModal(true);
     }
  };

  const confirmPayment = async () => {
     if (!selectedPayData) return;
     setIsProcessingPay(true);
     
     const monthStr = `${year}-${String(month0 + 1).padStart(2, "0")}-01`;

     try {
         const payload = {
            employee_id: selectedPayData.id, // Use Internal System ID (Number/BigInt)
            salary_month: monthStr,
            amount_paid: selectedPayData.final_salary,
            deductions: selectedPayData.total_deduction,
            basic_salary: selectedPayData.basic_salary,
            hra: selectedPayData.hra,
            other_allowance: selectedPayData.other_allowance,
            remarks: payRemark
         };

         const { data, error } = await supabase
           .from("salary_payments")
           .insert(payload)
           .select()
           .single();

         if (error) throw error;

         // Update local state
         setPaymentRecords(prev => ({
             ...prev,
             [selectedPayData.id]: data // Use Internal ID key
         }));
         
         setShowPayModal(false);
         // You might want to show a toast here
         toast.success("Salary Paid Successfully!"); 

     } catch (err: any) {
         console.error("Payment Error:", err);
         toast.error("Failed to record payment: " + err.message);
     } finally {
         setIsProcessingPay(false);
         setPayRemark("");
     }
  };

  const prevMonth = () => setCurrent(new Date(year, month0 - 1, 1));
  const nextMonth = () => setCurrent(new Date(year, month0 + 1, 1));

  const anyLoading = empLoading || salLoading || attLoading;
  const anyError = empErr || salErr || attErr;

  return (
    <>
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Salary Manegement</h1>
            <p>Track salary reports and updates</p>
          </div>
        </div>
      </div>

      <div className="ser-part mb-3">
        <div className="row">
          <div className="col-xxl-4 col-xl-4 col-lg-6 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  {totalDays} <span>Total Days</span>
                </h2>
                <div className="img-bg ml-auto">
                  <img src={IMAGES.TotalDayIcon} alt="" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-6 col-md-6">
            <div className="ser-box workingDayBg">
              <div className="head-sec">
                <h2>
                  {workingDays} <span>Working Days</span>
                </h2>
                <div className="img-bg img-workingDay ml-auto">
                  <img src={IMAGES.ClockWorkingDayIcon} alt="" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-6 col-md-6">
            <div className="ser-box totalholidayBg">
              <div className="head-sec">
                <h2>
                  {holidayDates.length} <span>Total Holidays</span>
                </h2>
                <div className="img-bg img-totalholiday ml-auto">
                  <img src={IMAGES.TotalholidayIcon} alt="" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="tableMain">
        <div className="row g-3 align-items-center custHeadingHead mb-2">
          <div className="col-auto d-flex gap-2 align-items-center">
            <button className="preNXTBtnAtt" onClick={prevMonth}>
              <img src={IMAGES.PreviousArrow} alt="Previous Icon" />
            </button>
            <button className="preNXTBtnAtt" onClick={nextMonth}>
              <img src={IMAGES.NextArrow} alt="Next Icon" />
            </button>
            <h2 className="fw-bold manthNameBx">
              {current.toLocaleString("default", { month: "long" })} {year}
            </h2>
          </div>
          <div className="col-auto ms-auto">
            <div className="position-relative">
              <Search
                className="position-absolute top-50 translate-middle-y ms-2 text-secondary"
                size={18}
              />
              <input
                type="text"
                placeholder="Search Salary..."
                className="form-control input-search-box"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
        </div>

        {anyLoading && (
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
        {anyError && <div className="text-center text-danger">{anyError}</div>}

        <div className="table-responsive rounded mb-4 attendTable" id="style-5">
          <table className="table table-bordered mb-0">
            <thead className="table-light">
              <tr>
                <th className="text" title="Serial Number">Sr. No.</th>
                <th className="text" title="Employee ID">ID</th>
                <th className="text" title="Employee Name">Employee Name</th>
                <th className="text-center" title="Present Days">P</th>
                <th className="text-center" title="Absent Days (A + 0.5*HA)">A</th>
                <th className="text-center" title="Casual Leave (C + 0.5*HC)">C</th>

                <th className="text-center" title="Basic Salary">BS</th>
                <th className="text-center" title="HRA">HRA</th>
                <th className="text-center" title="Other Allowanwance">OA</th>


                <th className="text-center" title="Provident Fund">PF</th>
                <th className="text-center" title="Professional Tax">PT</th>
                <th className="text-center" title="Other Deduction">OD</th>
                <th className="text-center" title="Absent Deduction">AD</th>
                <th className="text-center" title="Total Deduction">TD</th>
                <th className="text-center" title="Net Salary">NS</th>
                <th className="text-center" title="Salary Status">ST</th>
              </tr>

            </thead>
            <tbody>
              {paginatedRows.map((r, idx) => {
                const isPaid = !!paymentRecords[r.id];
                
                return (
                <tr
                  key={r.id}
                  className={idx % 2 === 0 ? "" : "table-light"}
                >
                  <td>{idx + 1}</td>
                  <td>{r.employee_id}</td>
                  <td>{truncate(capitalize(r.name), 19)}</td>
                  <td>{r.p}</td>
                  <td>{r.a}</td>
                  <td>{r.c}</td>


                  <td>₹{r.basic_salary.toLocaleString()}</td>
                  <td>{r.hra}</td>
                  <td>{r.other_allowance}</td>


                  <td>{r.pf}</td>
                  <td>{r.pt}</td>
                  <td>{r.ot}</td>
                  <td>{r.deduction}</td>
                  <td className="text-danger">{r.total_deduction}</td>
                  <td className="fw-bold text-primary">
                    ₹{r.final_salary.toLocaleString()}
                  </td>
                  <td>
                    {!isPaid ? (
                      <button
                        className={`cusMainBTN ${
                          isPayAllowed
                            ? "sickLeave border-0"
                            : "dissebleCuspaye border-0"
                        }`}
                        onClick={() => isPayAllowed && handlePayClick(r)}
                        disabled={!isPayAllowed}
                        title={!isPayAllowed ? "Payment allowed after month ends" : "Pay Salary"}
                      >
                        Pay
                      </button>
                    ) : (
                      <div className="d-flex align-items-center gap-2">
                          <span className="text-success fw-semibold">Paid</span>
                          <button 
                             className="border-0 bg-transparent p-0 text-primary"
                             onClick={() => handleViewClick(r)}
                             title="View Payment Details"
                          >
                              <img src={IMAGES.ViewDetailsIcon} alt="View" style={{width: '20px'}}/>
                          </button>
                      </div>
                    )}
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
       <div className="row align-items-center cusPaginationAtt">
                     {/* Show entries selector */}
                     <div className="col-auto d-flex align-items-center gap-2">
                      
                <select
         className="form-select form-select-sm"
         style={{ width: "80px" }}
         value={salleryPerPage}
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
                     <div className="col-auto d-flex gap-2">
                 <p className="mb-0 showingP">
  Showing {(currentPage - 1) * salleryPerPage + 1}–
  {Math.min(currentPage * salleryPerPage, filteredRows.length)} of{" "}
  {filteredRows.length} entries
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

      {/* CONFIRMATION PAY MODAL */}
      <Modals
        open={showPayModal}
        onClose={() => setShowPayModal(false)}
        title="Confirm Salary Payment"
      >
        <div className="p-3">
          {selectedPayData && (
             <>
                 <div className="mb-3">
                    <strong>Employee:</strong> {selectedPayData.name} ({selectedPayData.employee_id})
                 </div>
                 
                 <div className="table-responsive mb-3">
                     <table className="table table-sm table-bordered">
                         <thead className="table-light">
                             <tr>
                                 <th>Component</th>
                                 <th className="text-end">Amount (₹)</th>
                             </tr>
                         </thead>
                         <tbody>
                            <tr>
                                <td>Basic Salary</td>
                                <td className="text-end">{selectedPayData.basic_salary.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td>HRA</td>
                                <td className="text-end">{selectedPayData.hra.toLocaleString()}</td>
                            </tr>
                            <tr>
                                <td>Other Allowance</td>
                                <td className="text-end">{selectedPayData.other_allowance.toLocaleString()}</td>
                            </tr>
                            <tr className="table-danger">
                                <td><strong>Total Deductions</strong> <br/><small>(PF+PT+OD+AD)</small></td>
                                <td className="text-end text-danger">-{selectedPayData.total_deduction.toLocaleString()}</td>
                            </tr>
                            <tr className="table-primary fw-bold">
                                <td>Net Salary</td>
                                <td className="text-end">₹{selectedPayData.final_salary.toLocaleString()}</td>
                            </tr>
                         </tbody>
                     </table>
                 </div>

                 <div className="mb-3">
                    <label className="form-label">Remark</label>
                    <textarea 
                        className="form-control"
                        rows={3}
                        placeholder="Enter payment remarks (optional)..."
                        value={payRemark}
                        onChange={(e) => setPayRemark(e.target.value)}
                    />
                 </div>

                 <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowPayModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={confirmPayment}
                      disabled={isProcessingPay}
                    >
                      {isProcessingPay ? "Processing..." : "Confirm Paid"}
                    </button>
                 </div>
             </>
          )}
        </div>
      </Modals>

      {/* VIEW PAYMENT MODAL */}
      <Modals
        open={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Payment Details"
      >
        <div className="p-3">
          {selectedPayData && (
               <>
                   <div className="mb-3">
                        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                             <strong>Paid Date:</strong>
                             <span>
                                {new Date(selectedPayData.payment_date || selectedPayData.created_at).toLocaleDateString('en-IN', {
                                    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
                                })}
                             </span>
                        </div>
                        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                             <strong>Paid Time:</strong>
                             <span>
                                {new Date(selectedPayData.payment_date || selectedPayData.created_at).toLocaleTimeString('en-IN', {
                                    hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata'
                                })}
                             </span>
                        </div>
                        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                             <strong>Amount Paid:</strong>
                             <span className="text-success fw-bold">₹{Number(selectedPayData.amount_paid).toLocaleString()}</span>
                        </div>
                        <div className="mb-2">
                             <strong>Remarks:</strong>
                             <p className="p-2 bg-light rounded border mt-1">
                                {selectedPayData.remarks || "No remarks provided."}
                             </p>
                        </div>
                   </div>
                   <div className="d-flex justify-content-end">
                       <button className="btn btn-secondary" onClick={() => setShowViewModal(false)}>Close</button>
                   </div>
               </>
          )}
        </div>
      </Modals>
    </>
  );
};

export default SalaryManagementPage;
