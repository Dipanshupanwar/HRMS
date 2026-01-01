import { useEffect, useState } from "react";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import { fetchSupports, markSupportClosed } from "../../store/supportDataSlice";
import { setClosingQuery, setChatQuery } from "../../store/supportSlice";
import SupportTable from "../../components/SupportTable";
import MarkClosedModal from "../../components/MarkClosedModal";
import AdminChat from "../../chat/AdminChat";
import { IMAGES } from "../../assets/images";
import { supabase } from "../../supabase/supabaseClient";
import { fetchDeletedEmployees } from "../../store/employeesSlice";
import { Oval } from "react-loader-spinner";


const SupportPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const supports = useAppSelector((state) => state.supportData.items);
  const loading = useAppSelector((state) => state.supportData.loading);
  const closingQueryId = useAppSelector((state) => state.support.closingQueryId);
  const chatQueryId = useAppSelector((state) => state.support.chatQueryId);
  const employees = useAppSelector((state) => state.employees.deletedItems);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);


  useEffect(() => {
    dispatch(fetchSupports());

    
  }, [dispatch]);

  useEffect(() => {
  dispatch(fetchDeletedEmployees()).then((res) => {
    console.log("Deleted employees fetched:", res);
  });
}, [dispatch]);

  const getEmployeeInfo = (id: number) => {
    const emp = employees.find((e) => e.id === id);

     console.log("full obj", employees)
    console.log("this is emo", emp)
    if (!emp) return { id, name: "Unknown" };

    const fullName = `${emp.first_name} ${emp.last_name ?? ""}`.trim();
    return { id: emp.id, name: fullName };
  };

const handleMarkClosed = async (id: number, remark: string) => {
  // 1. Send remark as chat message before closing
  await supabase.from("messages").insert({
    query_id: id,
    sender: 0, // Admin
    message: remark,
  });

  // 2. Close support ticket
  dispatch(markSupportClosed(id));

  // 3. Reset modal
  dispatch(setClosingQuery(null));
};



  // Pagination logic
  const totalPages = Math.ceil(supports.length / pageSize);
  const paginatedSupports = supports.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const startEntry = supports.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endEntry = Math.min(currentPage * pageSize, supports.length);

  return (
    <>
      <div className="main-heading">
        <h1>Employee Support Queries</h1>
        <p>Today's support query overview</p>
      </div>

      <div className="tableMain">
        {loading ? (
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
        ) : (
          <SupportTable
            supports={paginatedSupports}
            getEmployeeName={getEmployeeInfo}

          />
        )}

        {/* Pagination */}
        <div className="row align-items-center cusPaginationAtt mt-3">

            {/* Page size dropdown */}
          <div className="col-auto">
            <select
              className="form-select form-select-sm"
              style={{ width: "80px" }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1); // reset page
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          {/* Showing entries */}
          <div className="col-auto">
            <p className="mb-0 showingP">
              {supports.length > 0
                ? `Showing ${startEntry}-${endEntry} of ${supports.length} entries`
                : "No entries found"}
            </p>
          </div>

        

          {/* Prev / Next controls */}
          <div className="col-auto ms-auto d-flex gap-2">
            <div className="d-flex justify-content-center align-items-center gap-3">
              <button
                className="preNXTBtnAtt"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              >
                <img src={IMAGES.PreviousArrow} alt="Previous Icon" />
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
                <img src={IMAGES.NextArrow} alt="Next Icon" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mark Closed Modal */}
      {closingQueryId && (
        <MarkClosedModal
          support={supports.find((s) => s.id === closingQueryId)!}
          onClose={() => dispatch(setClosingQuery(null))}
          onConfirm={handleMarkClosed}
        />
      )}

      {/* Chat Modal */}
      {chatQueryId && (
        <AdminChat
          support={supports.find((s) => s.id === chatQueryId)!}
          getEmployeeName={getEmployeeInfo}
          onClose={() => dispatch(setChatQuery(null))}
        />
      )}
    </>
  );
};

export default SupportPage;
