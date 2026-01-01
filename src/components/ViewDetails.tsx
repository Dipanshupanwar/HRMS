import React from "react";
import type { Employee } from "../types/employee";

interface Props {
  employee?: Employee;
}

const ViewDetails: React.FC<Props> = ({ employee }) => {
  const truncate = (str: string, len: number) =>
    str.length > len ? str.substring(0, len) + "..." : str;

  if (!employee) {
    return (
      <div className="p-4 text-center text-muted">
        <i className="bi bi-person-x fs-3 d-block mb-2"></i>
        No employee selected.
      </div>
    );
  }

  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

  const profileInitials = `${employee.first_name?.[0] || ""}${
    employee.last_name?.[0] || ""
  }`.toUpperCase();
  const profileColor = "#7cedd8ff";

  return (
    <div className="p-4 viewEmplyDTL">
      {/* Profile Section */}
      <div className="d-flex align-items-center gap-3 mb-4">
        {employee.profile_image_path ? (
          <img
            src={employee.profile_image_path}
            alt="Employee Avatar"
            className="rounded-circle border"
            style={{ width: "72px", height: "72px", objectFit: "cover" }}
          />
        ) : (
          <div
            className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
            style={{
              width: "72px",
              height: "72px",
              fontSize: "1.5rem",
              backgroundColor: profileColor,
            }}
          >
            {profileInitials}
          </div>
        )}

        <div>
          <h4 className="mb-1 text-capitalize">
            {truncate(
              `${capitalize(employee.first_name)} ${capitalize(
                employee.last_name
              )}`,
              30
            )}
          </h4>
          <p className="text-muted mb-0">
            {capitalize(employee.position)} • {capitalize(employee.department)}
          </p>
        </div>
      </div>

      {/* Info Grid */}
      <div className="row g-3">
        <Detail label="Employee ID" value={employee.employee_id} />
        <Detail label="Email" value={employee.email} />
        <Detail label="Phone" value={employee.phone} />
        <Detail
          label="Joining Date"
          value={
            employee.joining_date
              ? new Date(employee.joining_date).toLocaleDateString("en-IN", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : "—"
          }
        />
        <Detail label="Department" value={employee.department} />
        <Detail label="Position" value={employee.position} />

        <Detail label="City" value={employee.city} />
        <Detail label="State" value={employee.state} />
        <Detail label="Country" value={employee.country} />
        <Detail label="Address" value={employee.address} />
        <Detail label="Pincode" value={employee.pincode} />
        <Detail label="Role" value={employee.role} />
      </div>
    </div>
  );
};

// Reusable detail component
const Detail: React.FC<{ label: string; value?: string | number | null }> = ({
  label,
  value,
}) => (
  <div className="col-12 col-md-6">
    <div className="p-2 rounded border bg-light">
      <small className="text-muted d-block">{label}</small>
      <div className="fw-semibold text-theme-primary">
        {value && value !== "" ? value : "—"}
      </div>
    </div>
  </div>
);

export default ViewDetails;
