import React from "react";
import { MoreVertical, CheckCircle, Reply } from "lucide-react";

interface Feedback {
  id: number;
  subject: string;
}

interface Props {
  fb: Feedback;
  menuOpen: number | null;
  setMenuOpen: (id: number | null) => void;
  setClosingFeedback: (fb: Feedback) => void;
  setChatFeedback: (fb: Feedback) => void;
  menuRef: React.RefObject<HTMLDivElement>;
}

const FeedbackActionsBootstrap: React.FC<Props> = ({
  fb,
  menuOpen,
  setMenuOpen,
  setClosingFeedback,
  setChatFeedback,
  menuRef,
}) => {
  return (
    <div className="position-relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setMenuOpen(menuOpen === fb.id ? null : fb.id);
        }}
        className="btn btn-light btn-sm p-1"
      >
        <MoreVertical size={16} />
      </button>

      {menuOpen === fb.id && (
        <div
          ref={menuRef}
          className="dropdown-menu show position-absolute end-0 mt-2"
          style={{ minWidth: "10rem" }}
        >
          <button
            onClick={() => setClosingFeedback(fb)}
            className="dropdown-item d-flex align-items-center"
          >
            <CheckCircle size={16} className="me-2" /> Mark as Closed
          </button>
          <button
            onClick={() => setChatFeedback(fb)}
            className="dropdown-item d-flex align-items-center"
          >
            <Reply size={16} className="me-2" /> Reply
          </button>
        </div>
      )}
    </div>
  );
};

export default FeedbackActionsBootstrap;
