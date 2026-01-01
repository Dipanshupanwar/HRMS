import React, { useState } from "react";
import { IMAGES } from "../assets/images";

interface Props {
  support: any;
  onClose: () => void;
  onConfirm: (id: number, remark: string) => void;
}

const MarkClosedModalSupport: React.FC<Props> = ({
  support,
  onClose,
  onConfirm,
}) => {
  const [remark, setRemark] = useState("");
  const [error, setError] = useState("");

  const handleConfirm = () => {
    // Validate on submit click
    if (!remark.trim()) {
      setError("Remark is required before closing.");
      return;
    }

    if (remark.trim().length < 5) {
      setError("Remark must be at least 5 characters long.");
      return;
    }

    setError(""); // clear previous errors
    onConfirm(support.id, remark.trim());
    onClose();
  };

  return (
    <>
      <div
        className="modal show d-block custu-modal-popup cusOverly"
        tabIndex={-1}
        role="dialog"
      >
        <div className="modal-dialog modal-dialog-centered" role="document">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Mark support as closed?</h5>
              <button
                type="button"
                className="close"
                onClick={onClose}
                aria-label="Close"
              >
                <img src={IMAGES.CloseButtonIcon} alt="Close Icon" />
              </button>
            </div>

            <div className="modal-body">
              <div className="p-4">
                <p className="mb-3">
                  Subject: <strong>{support.subject}</strong>
                </p>

                {/* Remark Input */}
                <div className="form-group mb-3">
                  <label htmlFor="remark" className="form-label">
                    Remark
                  </label>
                  <textarea
                    id="remark"
                    className={`form-control ${error ? "is-invalid" : ""}`}
                    placeholder="Write your closing remark..."
                    value={remark}
                    onChange={(e) => {
                      setRemark(e.target.value);
                      if (error) setError(""); // clear error when user types
                    }}
                    rows={3}
                    maxLength={300}
                  />
                  {error && <div className="invalid-feedback d-block">{error}</div>}
                </div>

                {/* Footer */}
                <div className="modal-footer p-0">
                  <button
                    type="button"
                    className="btn-secondary-cust"
                    onClick={onClose}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary-cust"
                    onClick={handleConfirm}
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop */}
      <div className="modal-backdrop show"></div>
    </>
  );
};

export default MarkClosedModalSupport;
