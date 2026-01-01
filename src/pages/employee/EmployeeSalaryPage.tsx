import React, { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { supabase } from "../../supabase/supabaseClient";
import toast from "react-hot-toast";
import { useAppSelector } from "../../store/hooks";
import jsPDF from "jspdf";
import "jspdf-autotable";

interface SalaryData {
  id?: string; // UUID in new table
  employee_id?: number;
  basic_salary: number;
  hra: number;
  other_allowance: number;
  deductions: number; // Total deductions stored directly
  amount_paid: number; // Net Salary / Amount Paid
  remarks?: string;
  payment_date?: string;
  salary_month: string;
  created_at?: string;
}

const SalaryPage: React.FC = () => {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const currentMonthIndex = new Date().getMonth();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthIndex - 1); // Default to previous month
  const [salary, setSalary] = useState<SalaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [reporting_M, setReporting_M] = useState(false);
  const [reporting_Y, setReporting_Y] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const emp = useAppSelector((state) => state.auth.user);
  const employeeId = emp?.id;

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    setReporting_Y(false);
  };

  const handleMonthChange = (i: number) => {
    setSelectedMonth(i);
    setReporting_M(false);
  };

  const fetchSalary = async (monthIndex: number, year: number) => {
    if (!employeeId) return;
    try {
      setLoading(true);
      // Construct date string for query: YYYY-MM-01
      const monthStr = `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;

      const { data, error } = await supabase
        .from("salary_payments")
        .select("*")
        .eq("employee_id", employeeId)
        .eq("salary_month", monthStr)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSalary(data);
      } else {
        setSalary(null);
      }
    } catch (err) {
      console.error(err);
      toast.error("Error fetching salary data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedMonth >= 0) {
       fetchSalary(selectedMonth, selectedYear);
    }
  }, [selectedMonth, selectedYear, employeeId]);

  const handleDownloadSlip = async () => {
    if (!salary) return toast.error("No salary data found to download");

    toast.success("Generating salary slip...");

    const doc = new jsPDF();

    // Title
    doc.setFontSize(18);
    doc.text("Salary Slip", 105, 20, { align: "center" });

    const empName = emp ? `${emp.first_name} ${emp.last_name || ""}` : "Employee";
    const grossSalary = (salary.basic_salary || 0) + (salary.hra || 0) + (salary.other_allowance || 0);

    // Employee Info
    doc.setFontSize(12);
    doc.text(`Employee ID: ${salary.employee_id || employeeId}`, 20, 40);
    doc.text(`Employee Name: ${empName}`, 20, 50);
    doc.text(`Month: ${months[selectedMonth]} ${selectedYear}`, 20, 60);
    doc.text(`Payment Date: ${new Date(salary.payment_date || salary.created_at || "").toLocaleDateString("en-IN")}`, 20, 70);

    // Salary Table
    const tableData = [
      ["Basic Salary", (salary.basic_salary || 0).toLocaleString()],
      ["HRA", (salary.hra || 0).toLocaleString()],
      ["Allowances", (salary.other_allowance || 0).toLocaleString()],
      ["Gross Salary", grossSalary.toLocaleString()],
      ["Total Deductions", (salary.deductions || 0).toLocaleString()],
      ["Net Salary Returns", (salary.amount_paid || 0).toLocaleString()],
    ];

    (doc as any).autoTable({
      startY: 80,
      head: [["Description", "Amount (₹)"]],
      body: tableData,
      theme: "grid",
      headStyles: { fillColor: [41, 128, 185], halign: "center" },
      bodyStyles: { halign: "center" },
    });

    // Save PDF
    doc.save(`${empName}_Salary_${months[selectedMonth]}_${selectedYear}.pdf`);
    toast.success("Salary slip downloaded!");
  };

  return (
    <>
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Salary Details</h1>
            <p>Check your monthly salary details and download payslip</p>
          </div>
        </div>
      </div>

      <div className="tableMain">
        <div className="mb-4 row g-3 align-items-center custHeadingHead">
          <div className="col-auto d-flex gap-2 align-items-center justify-item-center">
            <h2 className="fw-bold manthNameBx mb-0">
              <span>
                {months[selectedMonth] || "Select Month"} {selectedYear}
              </span>
            </h2>
          </div>

          {/* Month & Year Dropdown */}
          <div className="col-auto ms-auto d-flex gap-2">
            {/* Month Dropdown */}
            <div className={`selectBox active form-control ${reporting_M ? "show" : ""}`}>
              <div
                className="selectBox__value"
                onClick={() => setReporting_M(!reporting_M)}
              >
                {months[selectedMonth] || "Month"}
              </div>
              {reporting_M && (
                <div className="dropdown-menu" id="style-5">
                  {months.map((month, i) => (
                    <button
                      type="button"
                      key={i}
                      className={`dropdown-item ${selectedMonth === i ? "active" : ""}`}
                      onClick={() => handleMonthChange(i)}
                    >
                      {month}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Year Dropdown */}
            <div className={`selectBox active form-control ${reporting_Y ? "show" : ""}`}>
              <div
                className="selectBox__value"
                onClick={() => setReporting_Y(!reporting_Y)}
              >
                {selectedYear}
              </div>
              {reporting_Y && (
                <div className="dropdown-menu" id="style-5">
                  {years.map((year) => (
                    <button
                      type="button"
                      key={year}
                      className={`dropdown-item ${
                        selectedYear === year ? "active" : ""
                      }`}
                      onClick={() => handleYearChange(year)}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">Loading salary details...</div>
        ) : salary ? (
          <div className="row">
            {/* Left Section */}
            <div className="col-md-6">
              {/* Salary Availability Section */}
              <div className="salary_AvilaCard">
                <div className="card-headerCus">Salary Components</div>
                <div className="card-body">
                  <div className="row text-center">
                    <div className="col-md-4">
                      <div className="boxCuscontent">
                        <p>Basic</p>
                        <h5>₹{(salary.basic_salary || 0).toLocaleString()}</h5>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="boxCuscontent">
                        <p>HRA</p>
                        <h5>₹{(salary.hra || 0).toLocaleString()}</h5>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="boxCuscontent">
                        <p>Allowance</p>
                        <h5>₹{(salary.other_allowance || 0).toLocaleString()}</h5>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gross Salary */}
              <div className="salary_AvilaCard success">
                <div className="card-body text-center">
                  <h5 className="fw-semibold text-black mb-2">Gross Salary</h5>
                  <h3 className="fw-bold">
                    ₹
                    {(
                      (salary.basic_salary || 0) +
                      (salary.hra || 0) +
                      (salary.other_allowance || 0)
                    ).toLocaleString()}
                  </h3>
                </div>
              </div>
              
              {/* Remarks Section */}
              <div className="salary_AvilaCard mt-3">
                 <div className="card-headerCus">Remarks</div>
                 <div className="card-body">
                    <p className="mb-0 text-muted">
                        {salary.remarks || "No remarks provided."}
                    </p>
                 </div>
              </div>
            </div>

            {/* Right Section */}
            <div className="col-md-6">
              {/* Deductions */}
              <div className="salary_AvilaCard">
                <div className="card-headerCus">Deductions & Net Pay</div>
                <div className="card-body">
       
                  <div className="d-flex justify-content-between mb-2 text-danger fw-semibold">
                    <span>Total Deductions</span>
                    <span>₹{(salary.deductions || 0).toLocaleString()}</span>
                  </div>
                  <hr />
                  
                  {/* Payment Details */}
                   <div className="mb-3">
                        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                             <strong>Paid Date:</strong>
                             <span>
                                {new Date(salary.payment_date || salary.created_at || "").toLocaleDateString('en-IN', {
                                    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
                                })}
                             </span>
                        </div>
                        <div className="d-flex justify-content-between border-bottom pb-2 mb-2">
                             <strong>Paid Time:</strong>
                             <span>
                                {new Date(salary.payment_date || salary.created_at || "").toLocaleTimeString('en-IN', {
                                    hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata'
                                })}
                             </span>
                        </div>
                   </div>

                </div>
              </div>

              {/* Net Salary */}
              <div className="salary_AvilaCard border-success1 downloadShipCus">
                <div className="card-body d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="text-success">Net Salary (Paid)</h5>
                    <h3 className="fw-bold text-success mb-0">
                      ₹{(salary.amount_paid || 0).toLocaleString()}
                    </h3>
                    <p className="mt-1 text-success fw-bold">
                      Status: Paid
                    </p>
                  </div>
                  <button
                    className="btn1 btn-success1 cusMainBTN d-flex align-items-center gap-2"
                    onClick={handleDownloadSlip}
                  >
                    <FileText size={18} />
                    Download Salary Slip
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-5 text-muted">
            <div className="d-flex flex-column align-items-center">
                <FileText size={48} className="text-muted mb-3" opacity={0.5} />
                <h5>No Payment Record Found</h5>
                <p>Salary for {months[selectedMonth]} {selectedYear} has not been paid yet.</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default SalaryPage;
