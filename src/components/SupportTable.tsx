import React from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
  setClosingQuery,
  setChatQuery,
  setExpandedQuery,
} from "../store/supportSlice";
import { IMAGES } from "../assets/images";



interface Support {
  id: number;
  created_at: string;
  subject: string;
  description: string;
  employee_id: number;
  status?: string;
  category?: string;
}

interface Props {
  supports: Support[];
  getEmployeeName: (id: number) => { id: number; name: string };

}

const SupportTable: React.FC<Props> = ({
  supports,
  getEmployeeName,
}) => {
  const dispatch = useAppDispatch();
  const expanded = useAppSelector((state) => state.support.expandedQueryId);
  const SHORT_LIMIT = 50;
  const truncate = (str: string, len: number) =>
  str.length > len ? str.substring(0, len) + "..." : str;

  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

  return (
    <div className="table-responsive rounded mb-4 attendTable">
      <table className="table table-bordered mb-0 employeeTble">
        <thead className="table-light ">
          <tr>
            <th>Sr. No.</th>
            <th>ID</th>
            <th>Employee</th>
            <th>Categorie</th>
            <th>Subject</th>
            <th>Description</th>
            <th>Status</th>
            <th>Created At</th>
<th className="text-center">Action</th>
          </tr>
        </thead>
        <tbody>
          {supports.map((s, idx) => {
            const emp = getEmployeeName(s.employee_id);
            const isExpanded = expanded === s.id;
            const showShort = !isExpanded && s.description.length > SHORT_LIMIT;
            const displayDesc = showShort
              ? s.description.slice(0, SHORT_LIMIT) + "..."
              : s.description;

            return (
              <tr key={s.id} className={idx % 2 === 0 ? "" : "table-light"}>
                <td>{idx + 1}</td>
                <td>{emp.id}</td>
               <td>{emp.name ? truncate(capitalize(emp.name), 19) : `Employee #${s.employee_id}`}</td>

                <td>{truncate(capitalize(s.category), 19)  || "-" }</td>
                <td>{truncate(capitalize(s.subject),19)}</td>
                <td className="tableDescriptionCotnet">
                  {capitalize(displayDesc)}{" "}
                  {s.description.length > SHORT_LIMIT && (
                    <button
                      className={
                        isExpanded ? "rejected border-0" : "success border-0"
                      }
                      onClick={() =>
                        dispatch(setExpandedQuery(isExpanded ? null : s.id))
                      }
                      style={{ fontSize: "0.85rem" }}
                    >
                      {isExpanded ? "Read Less" : "Read More"}
                    </button>
                  )}
                </td>
                <td>{s.status}</td>
                <td>
                  {new Date(s.created_at).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td className="position-relative1">
                  <div className="d-flex justify-content-end gap-2">
                    <div className="d-flex justify-content-end gap-2">
                      {s.status === "open" ? (
                        <button
                          onClick={() => dispatch(setClosingQuery(s.id))}
                          className="cusMainBTN"
                          // style={ { height: 40}}
                        >
                          Mark Close
                        </button>
                      ) : (
                        <span className="badge bg-secondary px-3 py-2 rounded-pill">
                          Closed
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => dispatch(setChatQuery(s.id))}
                      className="border-0 bg-transparent"
                    >
                      <img src={IMAGES.ReplyIcon} alt="" title="Reply" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default SupportTable;
