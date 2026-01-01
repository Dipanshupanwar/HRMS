import React, { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import md5 from "crypto-js/md5";
import toast from "react-hot-toast";

interface ResetPasswordProps {
  initial?: { id: number; email?: string }; 
  onSubmit: (payload: { id: number; newPassword: string }) => void;
  submitting?: boolean;
}

const ResetPassword: React.FC<ResetPasswordProps> = ({
  initial,
  onSubmit,
  submitting = false,
}) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = () => {
    // ✅ Validation
    if (!newPassword || !confirmPassword) {
      setError("Please fill all fields");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (confirmPassword.length < 6) {
      setError("Confirm password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setError("");
    if (initial?.id) {
      const hashed = md5(newPassword).toString(); 
      toast.success("Password reset successfully");
      onSubmit({ id: initial.id, newPassword: hashed });
    }
  };

  return (
    <div className="p-4">
      <div className="row g-3">
        <div className="col-md-12">
          <PasswordInput
            label="New Password"
            value={newPassword}
            onChange={setNewPassword}
            show={showNew}
            toggleShow={() => setShowNew(!showNew)}
          />
        </div>
        <div className="col-md-12">
          <PasswordInput
            label="Confirm Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            show={showConfirm}
            toggleShow={() => setShowConfirm(!showConfirm)}
          />
          {error && <p className="text-danger small mt-1">{error}</p>}
        </div>
      </div>
      <div className="modal-footer mt-3">
        <button
          className="cusMainBTN w-100"
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? "Updating..." : "Submit"}
        </button>
      </div>
    </div>
  );
};

const PasswordInput: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  show: boolean;
  toggleShow: () => void;
}> = ({ label, value, onChange, show, toggleShow }) => (
  <div className="mb-2">
    <label className="form-label fw-semibold">{label}</label>
    <div className="position-relative">
      <input
        type={show ? "text" : "password"}
        className="form-control"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
      />
      <button
        type="button"
        className="btn position-absolute top-50 end-0 translate-middle-y border-0 bg-transparent"
        onClick={toggleShow}
      >
        {show ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
      </button>
    </div>
  </div>
);

export default ResetPassword;
