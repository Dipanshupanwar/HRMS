import React, { useEffect, useState } from "react";
import Select from "react-select";
import toast from "react-hot-toast";
import { supabase } from "../../supabase/supabaseClient";
import { IMAGES } from "../../assets/images";
import Modals from "../../components/Modals";
import { fetchDeletedEmployees } from "../../store/employeesSlice";
import { fetchEmployees } from "../../store/employeesSlice";
import { useAppSelector } from "../../store/hooks";
import type { RootState } from "../../store";
import { Oval } from "react-loader-spinner";

import type { Employee } from "../../types/employee";

interface Document {
  id: number;
  title: string;
  description: string;
  file_url: string;
  file_type: string;
  created_at: string;
  target_all: boolean;
  target_users: number[];
}

const DocumentManagePage: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);


  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [targetAll, setTargetAll] = useState(true);
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
  const [deleteDocId, setDeleteDocId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewDocEmployees, setViewDocEmployees] = useState<Employee[]>([]);


  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Fetch employees

  useEffect(() => {
    const fetchData = async () => {
      await fetchDeletedEmployees();
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      await fetchEmployees();
    };
    fetchData();
  }, []);

  const allEmp = useAppSelector(
    (state: RootState) => state.employees.deletedItems
  );

  const emps = useAppSelector((state: RootState) => state.employees.items);

  useEffect(() => {
    setEmployees(emps);
  }, [emps]);

  const truncate = (str: string, len: number) =>
    str.length > len ? str.substring(0, len) + "..." : str;

  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";



  // Fetch documents
  const fetchDocuments = async () => {
    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return console.error(error);
    setDocuments(data || []);
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    // stop submission if invalid
    if (
      !title.trim() ||
      !description.trim() ||
      !file ||
      (!targetAll && selectedUsers.length === 0)
    ) {
      return;
    }

    handleSubmit(e);
  };

  const uploadToSupabase = async (file: File): Promise<string> => {
    const fileName = `${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(fileName, file, { upsert: true });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("documents")
      .getPublicUrl(fileName);
    if (!data?.publicUrl)
      throw new Error("Failed to get public URL");

    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !file)
      return toast.error("All fields are required!");
    setLoading(true);

    try {
      const fileUrl = await uploadToSupabase(file);
      const fileType = file.name.split(".").pop()?.toLowerCase();

      const { error } = await supabase.from("documents").insert([
        {
          title,
          description,
          file_url: fileUrl,
          file_type: fileType,
          target_all: targetAll,
          target_users: targetAll ? [] : selectedUsers.map((u) => u.value),
          created_at: new Date().toISOString(),
        },
      ]);

      if (error) throw error;

      toast.success("Document uploaded successfully!");
      setTitle("");
      setDescription("");
      setFile(null);
      setSelectedUsers([]);
      setTargetAll(true);
      setShowAddModal(false);
      fetchDocuments();
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      toast.error("Upload failed!");
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(documents.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedDocs = documents.slice(startIndex, startIndex + pageSize);
  const startEntry = documents.length > 0 ? startIndex + 1 : 0;
  const endEntry = Math.min(startIndex + pageSize, documents.length);

  const handleViewEmployees = (doc: Document) => {
    if (doc.target_all) {
      setViewDocEmployees(emps); // use active employees
      setSelectedDoc(doc);
      setShowViewModal(true);
    } else {
      const employeesList = doc.target_users
        .map((id) => emps.find((emp) => emp.id === id))
        .filter((emp): emp is Employee => !!emp);
      setViewDocEmployees(employeesList);
      setSelectedDoc(doc);
      setShowViewModal(true);
    }


    setShowViewModal(true);
  };

  console.log("aagye ho aap ", allEmp);

  return (
    <div>
      {/* Heading */}
      <div className="main-heading d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1>Document</h1>
          <p>Upload and manage documents for employees</p>
        </div>
        <button
          className="cusMainBTN px-3"
          onClick={() => setShowAddModal(true)}
        >
          <img src={IMAGES.PlusButtonIcon} alt="Add" /> &nbsp; Add Document
        </button>
      </div>

      {/* Table */}
      <div className="tableMain">
        <div className="table-responsive rounded attendTable mb-4">
          <table className="table table-bordered mb-0 table-sm text-center employeeTble">
            <thead className="bg-teal table-light text-white">
              <tr>
                <th>Sr. No.</th>
                <th>Title</th>
                <th>Description</th>
                <th>File Type</th>
                <th>Uploaded At</th>
                <th>Target</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center p-5">
                    <div className="d-flex justify-content-center align-items-center">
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
                  </td>
                </tr>
              ) : paginatedDocs.length > 0 ? (
                paginatedDocs.map((doc, idx) => (
                  <tr
                    key={doc.id}
                    className={idx % 2 === 0 ? "bg-white" : "table-light"}
                  >
                    <td>{startIndex + idx + 1}</td>
                    <td>{truncate(capitalize(doc.title), 19)}</td>
                    <td>{truncate(capitalize(doc.description), 19)}</td>
                    <td>{doc.file_type.toUpperCase()}</td>
                    <td>{new Date(doc.created_at).toLocaleString()}</td>
                    <td>
                      {doc.target_all
                        ? "All Employees"
                        : doc.target_users
                            .map((id) => {
                              const emp = allEmp.find(
                                (e) => e.id === Number(id)
                              );
                              return emp ? `${emp.employee_id}` : null;
                            })
                            .filter(Boolean)
                            .join(", ")}
                    </td>
                    <td className="d-flex justify-content-center gap-2">
                      <button
                        className="border-0 bg-transparent"
                        onClick={() => handleViewEmployees(doc)}
                        title="View Employees"
                      >
                        <img src={IMAGES.ViewDetailsIcon} alt="View" />
                      </button>

                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="border-0 bg-transparent"
                      >
                        <img src={IMAGES.DocumentDownloadIcon} alt="Download" />
                      </a>

                      <button
                        className="border-0 bg-transparent"
                        onClick={() => {
                          setDeleteDocId(doc.id);
                          setShowDeleteModal(true);
                        }}
                        title="Delete Document"
                      >
                        <img src={IMAGES.DeleteDetailsIcon} alt="Delete" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-muted p-3">
                    No documents found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="row align-items-center cusPaginationAtt">
          <div className="col-auto d-flex align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: "80px" }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              {[5, 10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className="col-auto">
            <p className="mb-0 showingP">
              {documents.length > 0
                ? `Showing ${startEntry}-${endEntry} of ${documents.length} entries`
                : "No entries found"}
            </p>
          </div>
          <div className="col-auto ms-auto d-flex gap-2">
            <div className="d-flex justify-content-center align-items-center gap-3">
              <button
                className="preNXTBtnAtt"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              >
                <img src={IMAGES.PreviousArrow} alt="Previous" />
              </button>
              <span>
                {currentPage} of {totalPages || 1}
              </span>
              <button
                className="preNXTBtnAtt"
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
              >
                <img src={IMAGES.NextArrow} alt="Next" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Document Modal */}
      <Modals
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Document"
      >
        <form onSubmit={onSubmit} className="p-3 position-relative">
          <div className="row g-3">
            {/* Title */}
            <div className="col-md-12">
              <label className="form-label">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={`form-control ${
                  submitted && !title.trim() ? "is-invalid" : ""
                }`}
                placeholder="Enter document title"
                maxLength={30}
              />
              {submitted && !title.trim() && (
                <div className="invalid-feedback">Title is required.</div>
              )}
            </div>

            {/* Description */}
            <div className="col-md-12">
              <label className="form-label">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`form-control ${
                  submitted && !description.trim() ? "is-invalid" : ""
                }`}
                placeholder="Enter document description"
                maxLength={100}
                rows={3}
              />
              {submitted && !description.trim() && (
                <div className="invalid-feedback">Description is required.</div>
              )}
            </div>

            {/* File Upload */}
            <div className="col-md-12">
              <label className="form-label">Upload File</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className={`form-control ${
                  submitted && !file ? "is-invalid" : ""
                }`}
              />
              {submitted && !file && (
                <div className="invalid-feedback">Please upload a file.</div>
              )}
            </div>

            {/* Target Users */}
            <div className="col-md-12">
              <label className="form-label d-block">Target Employees</label>
              <div className="d-flex align-items-center gap-3 mb-2">
                <label className="me-3">
                  <input
                    type="radio"
                    checked={targetAll}
                    onChange={() => setTargetAll(true)}
                  />{" "}
                  All Employees
                </label>
                <label>
                  <input
                    type="radio"
                    checked={!targetAll}
                    onChange={() => setTargetAll(false)}
                  />{" "}
                  Selected
                </label>
              </div>

              {!targetAll && (
                <>
                  <Select
                    options={employees.map((e) => ({
                      value: e.id,
                      label: `${e.first_name} ${e.last_name}`,
                    }))}
                    value={selectedUsers}
                    onChange={(val) => setSelectedUsers(val as any[])}
                    isMulti
                    className="w-100"
                    placeholder="Select employees..."
                  />
                  {submitted && selectedUsers.length === 0 && (
                    <div className="text-danger small mt-1">
                      Please select at least one employee.
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Submit Button */}
            <div className="col-12 d-flex justify-content-end mt-3">
              <button
                type="submit"
                className="cusMainBTN px-4 py-2"
                disabled={loading}
              >
                {loading ? "Uploading..." : "Upload"}
              </button>
            </div>
          </div>
        </form>
      </Modals>
      <Modals
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Confirm Delete"
      >
        <div className="p-3 ">
          <img
            src={IMAGES.DeleteIcon}
            alt=""
            className="text-center m-auto d-flex mb-4 pt-3"
          />
          <p className="d-flex align-items-center justify-content-center pb-1">
            Are you sure you want to delete this document?
          </p>
          <div className="modal-footer d-flex align-items-center justify-content-center flex-nowrap">
            <button
              className="btn-secondary-cust w-100"
              onClick={() => setShowDeleteModal(false)}
            >
              Cancel
            </button>
            <button
              className="btn-delete-cust w-100"
              onClick={async () => {
                if (!deleteDocId) return;
                setLoading(true);
                try {
                  const { error } = await supabase
                    .from("documents")
                    .delete()
                    .eq("id", deleteDocId);

                  if (error) throw error;

                  setDocuments((prev) =>
                    prev.filter((doc) => doc.id !== deleteDocId)
                  );
                  toast.success("Document deleted successfully!");
                } catch (err) {
                  console.error(err);
                  toast.error("Failed to delete document!");
                } finally {
                  setLoading(false);
                  setShowDeleteModal(false);
                  setDeleteDocId(null);
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modals>
      <Modals
        open={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Document Details"
      >
        <div className="p-4">
          {/* ===== Document Info Card ===== */}
          <div className="bg-white border rounded shadow-sm p-4 mb-4">
            <div className="d-flex align-items-start justify-content-between mb-3">
              <div>
                <h5 className="fw-semibold text-dark mb-1">
                  <i className="bi bi-file-earmark-text me-2 text-primary"></i>
                  {selectedDoc?.title || "Untitled Document"}
                </h5>
                <p className="text-muted small mb-0">
                  {selectedDoc?.description || "No description available."}
                </p>
              </div>
              <span className="badge bg-primary-subtle text-primary px-3 py-2">
                {selectedDoc?.file_type?.toUpperCase() || "N/A"}
              </span>
            </div>

            <div className="d-flex flex-wrap gap-4 mt-3 text-secondary small">
              <span>
                <i className="bi bi-calendar-event me-1"></i>
                Uploaded:{" "}
                {selectedDoc?.created_at
                  ? new Date(selectedDoc.created_at).toLocaleString()
                  : "Unknown"}
              </span>
              <span>
                <i className="bi bi-people me-1"></i>
                Target:{" "}
                {selectedDoc?.target_all
                  ? "All Employees"
                  : "Selected Employees"}
              </span>
            </div>
          </div>

          {/* ===== Target Employees Table ===== */}
          <div className="tableMain">
            <h6 className="fw-bold mb-3 text-secondary">
              <i className="bi bi-person-badge me-2 text-primary"></i>
              Target Employees
            </h6>

            {viewDocEmployees.length === 0 ? (
              <p className="text-center text-muted mb-0 py-4">
                No employees selected for this document.
              </p>
            ) : (
              <div className="table-responsive rounded attendTable mb-4">
                <table className="table table-bordered mb-0 table-sm text-center employeeTble">
                  <thead className="bg-teal table-light text-white">
                    <tr>
                      <th>Sr. No.</th>
                      <th>Employee ID</th>
                      <th>Name</th>
                      <th>Department</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewDocEmployees.map((emp, idx) => (
                      <tr
                        key={emp.id}
                        className={idx % 2 === 0 ? "bg-white" : "table-light"}
                      >
                        <td>{idx + 1}</td>
                        <td>{emp.employee_id || `#${emp.id}`}</td>
                        <td>{`${emp.first_name} ${emp.last_name}`}</td>
                        <td>{emp.department || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Modals>
    </div>
  );
};

export default DocumentManagePage;
