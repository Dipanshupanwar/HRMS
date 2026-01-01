import React, { useEffect, useState } from "react";
import { supabase } from "../../supabase/supabaseClient";
import { IMAGES } from "../../assets/images";
import Modals from "../../components/Modals";
import { useAppSelector } from "../../store/hooks";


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



const EmployeeDocumentPage: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [showModal, setShowModal] = useState<Document | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);


  const emp = useAppSelector((state)=> state.auth.user)
  const employeeId  = emp?.id
  console.log( "this is emo ",emp)

  const fetchDocuments = async () => {
   const { data, error } = await supabase
  .from("documents")
  .select("*")
  .order("created_at", { ascending: false });

if (error) return console.error(error);

const assignedDocs = (data || []).filter(
  (doc: Document) =>
     (Array.isArray(doc.target_users) && employeeId && doc.target_users.includes(employeeId)) || doc.target_all 
);

setDocuments(assignedDocs);

  };

  useEffect(() => {
    fetchDocuments();
  }, [employeeId]);

  // Pagination
  const totalPages = Math.ceil(documents.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedDocs = documents.slice(
    startIndex,
    startIndex + pageSize
  );
  const startEntry = documents.length > 0 ? startIndex + 1 : 0;
  const endEntry = Math.min(startIndex + pageSize, documents.length);

  return (
    <div>
      <div className="main-heading d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1>My Documents</h1>
          <p>View and download documents assigned to you</p>
        </div>
      </div>

      {/* Documents Table */}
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
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedDocs.map((doc, idx) => (
                <tr key={doc.id} className={idx % 2 === 0 ? "bg-white" : "table-light"}>
                  <td>{startIndex + idx + 1}</td>
                  <td>{doc.title}</td>
                  <td>{doc.description}</td>
                  <td>{doc.file_type.toUpperCase()}</td>
                  <td>{new Date(doc.created_at).toLocaleString()}</td>
                  <td className="d-flex justify-content-center gap-2">
                    {/* <button
                      className="border-0 bg-transparent"
                      onClick={() => setShowModal(doc)}
                    >
                      <img src={IMAGES.ViewDetailsIcon} alt="View" />
                    </button> */}
                    <a
                      href={doc.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="border-0 bg-transparent"
                    >
                      <img src={IMAGES.ViewDetailsIcon} alt="Download" />
                    </a>
                  </td>
                </tr>
              ))}
              {paginatedDocs.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-muted p-3">No documents assigned to you.</td>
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
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
          <div className="col-auto d-flex gap-2">
            <p className="mb-0 showingP">
              Showing {startEntry}-{endEntry} of {documents.length} entries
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
                     <span>{currentPage} of {totalPages || 1}</span>
                     <button
                       className="preNXTBtnAtt"
                       disabled={currentPage === totalPages || totalPages === 0}
                       onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                     >
                       <img src={IMAGES.NextArrow} alt="Next" />
                     </button>
                     </div>
                   </div>
        </div>
      </div>

      {/* Document Modal */}
      <Modals
        open={!!showModal}
        onClose={() => setShowModal(null)}
        title={showModal?.title || "Document Details"}
      >
        {showModal && (
          <div className="p-3">
            <p><strong>Description:</strong> {showModal.description}</p>
            <p><strong>File Type:</strong> {showModal.file_type.toUpperCase()}</p>
            <p><strong>Uploaded At:</strong> {new Date(showModal.created_at).toLocaleString()}</p>
            <a
              href={showModal.file_url}
              target="_blank"
              rel="noreferrer"
              className="cusMainBTN px-3"
            >
              Download
            </a>
          </div>
        )}
      </Modals>
    </div>
  );
};

export default EmployeeDocumentPage;
