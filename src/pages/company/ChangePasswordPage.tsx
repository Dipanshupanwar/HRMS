import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabase/supabaseClient";
import type { RootState } from "../../store";
import CryptoJS from "crypto-js";

// 🔑 Reusable Password Input
const PasswordInput: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  show: boolean;
  toggleShow: () => void;
  placeholder?: string;
  error?: string;
}> = ({ label, value, onChange, show, toggleShow, placeholder, error }) => (
  <div className="form-group mb-3">
    <label>{label}</label>
    <div className="effect-box position-relative">
      <input
        type={show ? "text" : "password"}
        className="form-control pe-5"
        placeholder={placeholder || `Enter ${label}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <span
        className="position-absolute end-0 top-50 translate-middle-y me-2 cursor-pointer"
        onClick={toggleShow}
        style={{ cursor: "pointer" }}
      >
        <i className={!show ? "fa fa-eye" : "fa fa-eye-slash"} />
      </span>
    </div>
    {error && <p className="text-danger mt-1">{error}</p>}
  </div>
);

export const ChangePasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state.auth.user);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [openEyeOld, setOpenEyeOld] = useState(false);
  const [openEyeNew, setOpenEyeNew] = useState(false);
  const [openEyeConfirm, setOpenEyeConfirm] = useState(false);

  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
    general: "",
    success: "",
  });

  useEffect(() => {
    if (!user) navigate("/");
  }, [user, navigate]);

  const handleChangePassword = async () => {
    setErrors({ oldPassword: "", newPassword: "", confirmPassword: "", general: "", success: "" });

    let hasError = false;

    if (!oldPassword) {
      setErrors((prev) => ({ ...prev, oldPassword: "Old password is required" }));
      hasError = true;
    }

    if (!newPassword) {
      setErrors((prev) => ({ ...prev, newPassword: "New password is required" }));
      hasError = true;
    }

    if (!confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: "Confirm password is required" }));
      hasError = true;
    }

    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: "Passwords do not match" }));
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, password")
        .eq("id", user?.id)
        .single();

      if (error || !data) {
        setErrors((prev) => ({ ...prev, general: "Error fetching user data" }));
        return;
      }

      const hashedOld = CryptoJS.MD5(oldPassword).toString();
      if (hashedOld !== data.password) {
        setErrors((prev) => ({ ...prev, oldPassword: "Old password is incorrect" }));
        return;
      }

      const hashedNew = CryptoJS.MD5(newPassword).toString();
      const { error: updateError } = await supabase
        .from("users")
        .update({ password: hashedNew })
        .eq("id", user?.id);

      if (updateError) {
        setErrors((prev) => ({ ...prev, general: "Error updating password" }));
      } else {
        setErrors((prev) => ({ ...prev, success: "Password updated successfully!" }));
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      setErrors((prev) => ({ ...prev, general: "Something went wrong" }));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adminProfileBox">
      <div className="main-heading">
        <h1 className="justify-content-center">Change Password</h1>
        <p className="text-center">Change your password to keep your account safe</p>
      </div>

      <form className="adminProfile mt-5" onSubmit={(e) => e.preventDefault()}>
        <PasswordInput
          label="Old Password"
          value={oldPassword}
          onChange={setOldPassword}
          show={openEyeOld}
          toggleShow={() => setOpenEyeOld(!openEyeOld)}
          placeholder="Enter Your Old Password"
          error={errors.oldPassword}
        />

        <PasswordInput
          label="New Password"
          value={newPassword}
          onChange={setNewPassword}
          show={openEyeNew}
          toggleShow={() => setOpenEyeNew(!openEyeNew)}
          placeholder="Enter Your New Password"
          error={errors.newPassword}
        />

        <PasswordInput
          label="Confirm Password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          show={openEyeConfirm}
          toggleShow={() => setOpenEyeConfirm(!openEyeConfirm)}
          placeholder="Re-enter Your Password"
          error={errors.confirmPassword}
        />

        {errors.general && <p className="text-danger mt-2">{errors.general}</p>}
        {errors.success && <p className="text-success mt-2">{errors.success}</p>}

        <div className="form-group mt-3">
          <button
            type="button"
            className="btn-primary-cust w-100"
            onClick={handleChangePassword}
            disabled={loading}
          >
            {loading ? "Updating..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
};
