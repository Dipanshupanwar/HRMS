import React, { useEffect, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import EmployeeChat from "../../chat/EmployeeChat";
import { IMAGES } from "../../assets/images";

interface SupportTicket {
  id: number;
  created_at: string;
  subject: string;
  description: string;
  employee_id: number;
  status: string;
  category?: string; // ✅ Added category
}

function EmployeeSupport() {
  const session = JSON.parse(localStorage.getItem("hrms_session") || "{}");
  const empId = session?.user?.id || null;

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(""); // ✅ new state
  const [formLoading, setFormLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(
    null
  );
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const PAGE_SIZE = 5;
  const totalPages = Math.ceil(tickets.length / PAGE_SIZE);

  const paginatedTickets = tickets.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const SHORT_LIMIT = 50;

  // ✅ Categories list (could also be fetched from DB if dynamic)
  const categories = [
    { value: "technical", label: "Technical" },
    { value: "payroll", label: "Payroll" },
    { value: "leave", label: "Leave" },
    { value: "general", label: "General" },
  ];

  // ✅ Fetch tickets
  useEffect(() => {
    const fetchTickets = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("support")
        .select("*")
        .eq("employee_id", empId)
        .order("created_at", { ascending: false });

      if (error) console.error("Error fetching tickets:", error.message);
      else setTickets(data || []);

      setLoading(false);
    };

    if (empId) fetchTickets();
  }, [empId]);

  const formatName = (str?: string | null, len?: number): string => {
    if (!str) return "";
    const capitalized =
      str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    if (len && capitalized.length > len) {
      return capitalized.substring(0, len) + "...";
    }
    return capitalized;
  };

  // ✅ Create new ticket
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !description || !category)
      return alert("Please fill all fields");

    setFormLoading(true);
    const { data, error } = await supabase
      .from("support")
      .insert([
        { subject, description, category, employee_id: empId, status: "open" },
      ])
      .select();

    setFormLoading(false);

    if (error) {
      alert("Failed to create ticket: " + error.message);
      return;
    }

    setTickets((prev) => [data[0], ...prev]);
    setSubject("");
    setDescription("");
    setCategory("");
    setShowForm(false);
  };

  return (
    <>
      <div className="main-heading">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 mb-4">
          <div>
            <h1>Support Tickets</h1>
            <p>Today's support query overview</p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              className="cusMainBTN px-3"
              onClick={() => setShowForm(true)}
            >
              <img src={IMAGES.PlusButtonIcon} alt="Plus Icon" /> &nbsp; Create
              Ticket
            </button>
          </div>
        </div>
      </div>

      <div className="tableMain">
        {loading ? (
          <p className="text-center text-secondary">Loading tickets...</p>
        ) : tickets.length > 0 ? (
          <div
            className="table-responsive rounded mb-4 attendTable"
            id="style-5"
          >
            <table className="table table-bordered mb-0 employeeTble">
              <thead className="table-light">
                <tr>
                  <th>Subject</th>
                  <th>Description</th>
                  <th>Category</th> {/* ✅ New column */}
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTickets.map((t, idx) => {
                  const isExpanded = expandedId === t.id;
                  const showShort =
                    !isExpanded && t.description.length > SHORT_LIMIT;
                  const displayDesc = showShort
                    ? t.description.slice(0, SHORT_LIMIT) + "..."
                    : t.description;

                  return (
                    <tr key={t.id} className={idx % 2 === 0 ? "" : "table-light"}>
                      <td>{formatName(t.subject, 20)}</td>
                      <td className="tableDescriptionCotnet">
                        {formatName(displayDesc)}{" "}
                        {t.description.length > SHORT_LIMIT && (
                          <button
                            className={
                              isExpanded
                                ? "btn btn-link text-danger p-0"
                                : "btn btn-link text-primary p-0"
                            }
                            style={{ fontSize: "0.85rem" }}
                            onClick={() =>
                              setExpandedId(isExpanded ? null : t.id)
                            }
                          >
                            {isExpanded ? "Read Less" : "Read More"}
                          </button>
                        )}
                      </td>
                      <td>{t.category || "N/A"}</td> {/* ✅ show category */}
                      <td>{t.status}</td>
                      <td>{new Date(t.created_at).toLocaleDateString()}</td>
                      <td className="d-flex justify-content-center gap-2">
                        <button
                          onClick={() => setSelectedTicket(t)}
                          className="border-0 bg-transparent"
                        >
                          <img src={IMAGES.ReplyIcon} alt="" title="Reply" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-muted">No support tickets found.</p>
        )}

        {/* Pagination */}
        <div className="row align-items-center cusPaginationAtt mt-3">
          <div className="col-auto">
            <p className="mb-0 showingP">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, tickets.length)} of{" "}
              {tickets.length} entries
            </p>
          </div>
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

      {/* Chat Modal */}
      {selectedTicket && (
        <EmployeeChat
          support={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          getEmployeeName={(id) => ({
            id,
            name: id === selectedTicket.employee_id ? "You" : "Admin"
          })}
        />
      )}

      {/* Create Ticket Modal */}
      {showForm && (
        <div
          className="modal show custu-modal-popup"
          style={{ display: "flex", backgroundColor: "rgba(0,0,0,0.5)" }}
          tabIndex={-1}
          onClick={() => setShowForm(false)}
        >
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <form onSubmit={handleCreateTicket}>
                <div className="modal-header">
                  <h5 className="modal-title">Create Support Ticket</h5>
                  <button
                    type="button"
                    className="close"
                    onClick={() => setShowForm(false)}
                    aria-label="Close"
                  >
                    <img src={IMAGES.CloseButtonIcon} alt="Close Icon" />
                  </button>
                </div>
                <div className="modal-body">
                  <div className="p-4">
                    <div className="row g-3">
                      <div className="col-md-12">
                        <label className="form-label">Subject</label>
                        <input
                          type="text"
                          className="form-control"
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          maxLength={50}
                          required
                        />
                      </div>
                      <div className="col-md-12">
                        <label className="form-label">Category</label>
                        <select
                          className="form-select"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          required
                        >
                          <option value="">-- Select Category --</option>
                          {categories.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-12">
                        <label className="form-label">Description</label>
                        <textarea
                          className="form-control"
                          rows={4}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          required
                          maxLength={200}
                        />
                      </div>
                    </div>
                    <div className="modal-footer p-0">
                      <button
                        type="button"
                        className="btn-secondary-cust"
                        onClick={() => setShowForm(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary-cust"
                        disabled={formLoading}
                      >
                        {formLoading ? "Submitting..." : "Submit Ticket"}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default EmployeeSupport;
