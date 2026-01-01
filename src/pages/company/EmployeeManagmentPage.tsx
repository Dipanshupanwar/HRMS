import React, { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  fetchEmployees,
  updateEmployee,
  deleteEmployee,
} from "../../store/employeesSlice";
import ViewDetails from "../../components/ViewDetails";
import { addSalary } from "../../store/salariesSlice";
import Modals from "../../components/Modals";
import { EmployeeForm } from "../../components/EmployeeForm";
import { Search } from "lucide-react";
import type { Employee } from "../../types/employee";
import SalaryForm from "../../components/SalaryForm";
import { IMAGES } from "../../assets/images";
import ResetPassword from "../../components/ResetPassword";
import { EditEmployeeForm } from "../../components/EditEmployeeForm";
import { Oval } from "react-loader-spinner";
 
const EmployeeManagmentPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const { items, loading, error } = useAppSelector((s) => s.employees);
 
  const [search, setSearch] = React.useState("");
  const [openAdd, setOpenAdd] = React.useState(false);
  const [openEdit, setOpenEdit] = React.useState<Employee | null>(null);
  const [viewing, setViewing] = React.useState<Employee | null>(null);
  const [salaryEmp, setSalaryEmp] = React.useState<Employee | null>(null);
  const [deleteEmp, setDeleteEmp] = React.useState<Employee | null>(null); // ✅ For modal
  const [_, setMenuOpen] = React.useState<string | null>(null);
  const [resetPassEmp, setResetPassEmp] = React.useState<Employee | null>(null);
 
  React.useEffect(() => {
    dispatch(fetchEmployees());
  }, [openAdd, dispatch]);
 
  const truncate = (str: string, len: number) =>
    str.length > len ? str.substring(0, len) + "..." : str;
 
  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
 
    return items.filter((e) => {
      const text = `${e.first_name ?? ""} ${e.email ?? ""} ${
        e.employee_id ?? ""
      } ${e.department ?? ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [items, search]);
  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";
 
  // remove this line:
  // const PAGE_SIZE = 10;
 
  const [usersPerPage, setUsersPerPage] = useState(10); // default entries
  const [currentPage, setCurrentPage] = useState(1);
 
  // calculate start index dynamically
  const startIndex = (currentPage - 1) * usersPerPage;
  const totalPages = Math.ceil(filtered.length / usersPerPage);
 
  // get current page data
  const paginated = filtered.slice(startIndex, startIndex + usersPerPage);
 
  const onCreate = async () => {
    // await dispatch(addEmployee(payload));
    setOpenAdd(false);
  };
 
  const onUpdate = async (changes: Partial<Employee>) => {
    // if (!openEdit && !resetPassEmp) return;
    // const targetId = openEdit?.id ?? resetPassEmp?.id;
    // if (!targetId) return;
 
    // await dispatch(updateEmployee({ id: targetId, changes }));
    // setOpenEdit(null);
    // setResetPassEmp(null); // ✅ Reset password modal bhi close hoga
    if (!openEdit) return;
    console.log("this are the changes", changes);
    await dispatch(updateEmployee({ id: openEdit.id, changes }));
    setOpenEdit(null);
  };
 
  const confirmDelete = async () => {
    if (!deleteEmp) return;
    console.log("Deleting employee with ID:", deleteEmp.id);
    await dispatch(deleteEmployee(deleteEmp.id));
    setDeleteEmp(null);
  };
 
  const onResetPassword = async (id: number, newPassword: string) => {
    await dispatch(updateEmployee({ id, changes: { password: newPassword } }));
    setResetPassEmp(null);
  };
 
  React.useEffect(() => {
    const handleClickOutside = () => setMenuOpen(null);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);
 
  return (
    <div>
      <div className="main-heading">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 mb-4">
          <div>
            <h1>Employees</h1>
            <p>Manage your team members here</p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              className="cusMainBTN px-3"
              onClick={() => setOpenAdd(true)}
            >
              <img src={IMAGES.PlusButtonIcon} alt="Plus Icon" /> &nbsp; Add
              Employee
            </button>
          </div>
        </div>
      </div>
 
      <div className="tableMain">
        {loading && (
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
        {error && <div className="text-danger small p-3">Error: {error}</div>}
        {!loading && paginated.length === 0 && (
          <div className="text-muted small p-3">No employees found.</div>
        )}
 
        <div className="row align-items-center custHeadingHead">
          <div className="col-auto ms-auto d-flex gap-2">
            <div className="position-relative">
              <Search
                className="position-absolute top-50 start-0 translate-middle-y ms-2 text-secondary"
                size={18}
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by..."
                className="form-control input-search-box"
              />
            </div>
          </div>
        </div>
 
        <div className="table-responsive rounded attendTable mb-4">
          <table className="table table-bordered mb-0 table-sm text-center employeeTble">
            <thead className="bg-teal table-light text-white">
              <tr>
                <th scope="col" className="small">
                  Sr. No.
                </th>
                <th scope="col" className="small">
                  ID
                </th>
                <th scope="col" className="small">
                  Name
                </th>
                <th scope="col" className="small">
                  Email
                </th>
                <th scope="col" className="small">
                  Department
                </th>
                <th scope="col" className="small">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((employee, idx) => (
                <tr
                  key={employee.id}
                  className={idx % 2 === 0 ? "bg-white" : "table-light"}
                >
                  <td>{startIndex + idx + 1}</td>
                  <td>{employee.employee_id}</td>
                  <td>
                    {truncate(
                      `${capitalize(employee.first_name)} ${
                        employee.last_name
                      }`,
                      19
                    )}
                  </td>
                  <td>{employee.email}</td>
                  <td>{capitalize(employee.department)}</td>
                  <td className="position-relative">
                    <div className="d-flex justify-content-center gap-2">
                      <button
                        className="border-0 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewing(employee);
                          setMenuOpen(null);
                        }}
                      >
                        <img
                          src={IMAGES.ViewDetailsIcon}
                          alt=""
                          title="View Details"
                        />
                      </button>
                      <button
                        className="border-0 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenEdit(employee);
                          setMenuOpen(null);
                        }}
                      >
                        <img src={IMAGES.EditDetailsIcon} alt="" title="Edit" />
                      </button>
                      <button
                        className="border-0 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSalaryEmp(employee);
                          setMenuOpen(null);
                        }}
                      >
                        <img
                          src={IMAGES.DollarIcon}
                          alt=""
                          title="Set Salary"
                        />
                      </button>
                      <button
                        className="border-0 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteEmp(employee);
                          setMenuOpen(null);
                          setShowDeleteModal(true);
                        }}
                      >
                        <img
                          src={IMAGES.DeleteDetailsIcon}
                          alt=""
                          title="Delete"
                        />
                      </button>
                      <button
                        className="border-0 bg-transparent"
                        onClick={(e) => {
                          e.stopPropagation();
                          setResetPassEmp(employee);
                          setMenuOpen(null);
                        }}
                      >
                        <img
                          src={IMAGES.PasswordDetailsIcon}
                          alt=""
                          title="Reset Password"
                        />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
 
        {/* Pagination */}
        <div className="row align-items-center cusPaginationAtt">
          {/* Show entries selector */}
          <div className="col-auto d-flex align-items-center gap-2">
            <select
              id="entriesSelect"
              className="form-select form-select-sm"
              style={{ width: "80px" }}
              value={usersPerPage}
              onChange={(e) => {
                setUsersPerPage(Number(e.target.value));
                setCurrentPage(1); // reset to first page when size changes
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
              Showing {startIndex + 1}–
              {Math.min(startIndex + usersPerPage, filtered.length)} of{" "}
              {filtered.length} entries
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
 
      {/* Modals */}
      <Modals
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        title="Add Employee"
        disableBackdropClick={true}
      >
        <EmployeeForm
          onSubmit={onCreate}
          onClose={() => setOpenAdd(false)}
          submitting={loading}
        />
      </Modals>
 
      <Modals
        open={!!openEdit}
        onClose={() => setOpenEdit(null)}
        title="Edit Employee"
      >
        {openEdit && (
          <EditEmployeeForm
            initial={openEdit}
            onClose={() => setOpenEdit(null)}
            onSubmit={onUpdate}
            currentUserId={openEdit.id} // ✅ send employee id
          />
        )}
      </Modals>
 
      <Modals
        open={!!resetPassEmp}
        onClose={() => setResetPassEmp(null)}
        title="Reset Employee Password"
      >
        {resetPassEmp && (
          <ResetPassword
            initial={resetPassEmp}
            submitting={loading}
            onSubmit={({ id, newPassword }) => onResetPassword(id, newPassword)}
          />
        )}
      </Modals>
 
      <Modals
        open={!!salaryEmp}
        onClose={() => setSalaryEmp(null)}
        title="Set Salary"
      >
        {salaryEmp && (
          <SalaryForm
            employeeId={Number(salaryEmp.id)}
            currentPosition={salaryEmp.position}
            onSubmit={async (data: any) => {
              await dispatch(addSalary(data));
              setSalaryEmp(null);
            }}
            onCancel={() => setSalaryEmp(null)}
          />
        )}
      </Modals>
 
      {/* Logout Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="modal show d-block custu-modal-popup cusOverly"
          tabIndex={-1}
        >
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-body">
                <div className="p-4">
                  <img
                    src={IMAGES.DeleteIcon}
                    alt="Image"
                    className="text-center m-auto d-flex mb-4 pt-3"
                  />
                  <p className="text-center text-break pb-1 word-break">
                    Are you sure you want to delete this record &nbsp;
                    <strong>
                      "{deleteEmp?.first_name} {deleteEmp?.last_name}"
                    </strong>
                    ?
                  </p>
                  <div className="modal-footer d-flex align-items-center justify-content-center flex-nowrap">
                    <button
                      type="button"
                      className="btn-secondary-cust w-100"
                      onClick={() => {
                        setDeleteEmp(null);
                        setShowDeleteModal(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-delete-cust w-100"
                      onClick={() => {
                        confirmDelete();
                        setShowDeleteModal(false);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
 
      <Modals
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="View Employee Profile"
      >
        {viewing && <ViewDetails employee={viewing} />}
      </Modals>
    </div>
  );
};
 
export default EmployeeManagmentPage;
 
 