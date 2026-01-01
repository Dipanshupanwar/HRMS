import React from "react";
import type { Employee } from "../types";
import logo from "../assets/images/logo.png"; // Adjust the path as necessary

interface Props {
  open: boolean;
  onClose: () => void;
  employee?: Employee | null;
}

const ViewEmployeeDrawer: React.FC<Props> = ({ open, onClose, employee }) => {
  return (
    <div
      className={`offcanvas offcanvas-end ${open ? "show" : ""}`}
      style={{ visibility: open ? "visible" : "hidden", width: "400px" }}
      tabIndex={-1}
      onClick={onClose}
    >
      <div
        className="offcanvas-header bg-light border-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-center gap-2">
          <img
            src={logo}
            alt="Company Logo"
            className="img-fluid"
            style={{ height: "32px" }}
          />
          <h5 className="offcanvas-title mb-0">Employee Profile</h5>
        </div>
        <button type="button" className="btn-close" onClick={onClose} />
      </div>

      <div
        className="offcanvas-body p-4 overflow-auto"
        style={{ maxHeight: "100vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {!employee ? (
          <p className="text-muted">No employee selected.</p>
        ) : (
          <div className="d-flex flex-column gap-4">
            {/* Avatar Section */}
            <div className="text-center">
              {employee.first_name ? (
                <div
                  className="rounded-circle bg-primary d-flex align-items-center justify-content-center text-white fw-bold mx-auto"
                  style={{ width: "80px", height: "80px", fontSize: "24px" }}
                >
                  {employee.first_name[0]}
                  {employee.last_name ? employee.last_name[0] : ""}
                </div>
              ) : (
                <div
                  className="rounded-circle bg-secondary mx-auto"
                  style={{ width: "80px", height: "80px" }}
                />
              )}
              <h5 className="mt-3">
                {employee.first_name} {employee.last_name}
              </h5>
              <p className="text-muted mb-1">{employee.position}</p>
              <p className="text-secondary">{employee.department}</p>
            </div>

            {/* Info Sections */}
            <div className="row g-3">
              <Detail label="Employee ID" value={employee.employee_id} />
              <Detail label="Email" value={employee.email} />
              <Detail label="Phone" value={employee.phone} />
              <Detail label="Joining Date" value={employee.joining_date} />
              <Detail label="Address" value={employee.address} />
              <Detail
                label="Created At"
                value={new Date(employee.created_at || "").toLocaleString()}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Reusable detail component
const Detail: React.FC<{ label: string; value?: string | number | null }> = ({
  label,
  value,
}) => (
  <div className="col-12 col-sm-6">
    <div className="p-3 border rounded bg-light h-100">
      <div className="text-uppercase text-muted small">{label}</div>
      <div className="fw-medium text-dark">
        {value && value !== "" ? value : "—"}
      </div>
    </div>
  </div>
);

export default ViewEmployeeDrawer;
