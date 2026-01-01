import React, { useEffect } from "react";
import { IMAGES } from "../assets/images";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  disableBackdropClick?: boolean;
}

const Modals: React.FC<ModalProps> = ({ open, onClose, title, children, disableBackdropClick }) => {
  if (!open) return null;


  // Close on ESC key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);



  return (
    <div
      className="modal fade show custu-modal-popup"
      style={{ display: "flex", backgroundColor: "rgba(0,0,0,0.5)" }}
      role="dialog"
      aria-modal="true"
      onClick={disableBackdropClick ? undefined : onClose}
    >
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content shadow-lg rounded-4 animate__animated animate__fadeInUp">
          {/* Header */}
          <div className="modal-header border-bottom">
            <h5 >{title}</h5>
            <button
              type="button"
              className="close"
              onClick={onClose}
              aria-label="Close"
            ><img src={IMAGES.CloseButtonIcon} alt="Close Icon" /> </button>
          </div>

          {/* Body */}
          <div
            className="modal-body"            
          >
            {children }
          </div>
        </div>
      </div>
    </div>
  );
};

export default Modals;
