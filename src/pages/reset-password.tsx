import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal } from "react-bootstrap";

import loginBg from "../assets/images/login-bg.jpg";
import loginLogo from "../assets/images/logo.png";
import ErrorValidation from "../assets/images/error_validation_icon.png";

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [showModal, setShowModal] = useState(false);

  const handleClose = () => setShowModal(false);

  const passwordsMatch =
    newPassword.trim() !== "" &&
    confirmPassword.trim() !== "" &&
    newPassword === confirmPassword;

  return (
    <>
      <div className="cover-main d-flex">
        <div className="container-fluid">
          <div className="row">
            {/* Left Form Section */}
            <div className="col-lg-6 align-self-center pad-0 form-section">
              <div className="cover-box-txt">
                <form>
                  <img src={loginLogo} alt="Logo" className="login-logo" />
                  <h1 className="mb-4">Reset Your Password</h1>

                  {/* Email Field (Read Only) */}
                  <div className="form-group mb-3">
                    <div className="effect-box">
                      <span>
                        <i className="fa fa-envelope-o"></i>
                      </span>
                      <input
                        type="email"
                        className="form-control"
                        value="example@gmail.com"
                        disabled
                      />
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="form-group mb-3">
                    <div className="effect-box position-relative">
                      <span>
                        <i className="fa fa-lock"></i>
                      </span>
                      <input
                        type={showNew ? "text" : "password"}
                        className="form-control pe-5"
                        placeholder="New Password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                      <span className="passWShow">
                        <i
                          onClick={() => setShowNew(!showNew)}
                          className={showNew ? "fa fa-eye-slash" : "fa fa-eye"}
                        ></i>
                      </span>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="form-group mb-2">
                    <div className="effect-box position-relative">
                      <span>
                        <i className="fa fa-lock"></i>
                      </span>
                      <input
                        type={showConfirm ? "text" : "password"}
                        className="form-control pe-5"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                      <span className="passWShow">
                        <i
                          onClick={() => setShowConfirm(!showConfirm)}
                          className={
                            showConfirm ? "fa fa-eye-slash" : "fa fa-eye"
                          }
                        ></i>
                      </span>
                    </div>
                    {!passwordsMatch && confirmPassword && (
                      <small className="cusValidation d-flex align-items-center mt-1">
                        <img
                          src={ErrorValidation}
                          alt="error"
                          className="me-1"
                          style={{ width: 16, height: 16 }}
                        />
                        Passwords don’t match
                      </small>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="button"
                    className="loginSubmitBTN mt-3"
                    disabled={!passwordsMatch}
                    onClick={() => setShowModal(true)}
                  >
                    Submit
                  </button>

                  {/* Footer */}
                  <div className="foot-bottom mt-4">
                    <h6>© 2025 HRMS. All Rights Reserved</h6>
                  </div>
                </form>
              </div>
            </div>

            {/* Right Image Section */}
            <div className="col-lg-6">
              <div className="cover-box-img">
                <div className="bg-over"></div>
                <img src={loginBg} alt="Login Background" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <Modal
        show={showModal}
        onHide={handleClose}
        centered
        className="custom-modal text-center"
      >
        <Modal.Body className="p-4">
          <img src={loginLogo} alt="Logo" className="mb-3" />
          <h2 className="mb-2">Successful Password Reset!</h2>
          <p className="text-muted mb-4">
            You can now use your new password to log in to your account
          </p>
          <button
            onClick={() => navigate("/")}
            className="loginSubmitBTN px-4"
          >
            Login
          </button>
        </Modal.Body>
      </Modal>
    </>
  );
};
