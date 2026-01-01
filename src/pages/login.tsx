import React, { useEffect, useState } from "react";
import { supabase } from "../supabase/supabaseClient";
import { useNavigate } from "react-router-dom";


import md5 from "crypto-js/md5";
import { Modal } from "react-bootstrap";
import { IMAGES } from "../assets/images";
import { setUser } from "../store/authSlice";
import { useAppDispatch } from "../store/hooks";
import type { Employee } from "../types/employee";

export const Login: React.FC = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [openEye, setOpenEye] = useState(false);
  const Navigate = useNavigate();
  const [emailError, setEmailError] = useState<string>("");
  const [passwordError, setPasswordError] = useState<string>("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const dispatch = useAppDispatch();

  // ✅ NEW: Remember Me state
  const [rememberMe, setRememberMe] = useState(false);

  // ✅ Load saved credentials if Remember Me was used
  useEffect(() => {
    const savedCreds = localStorage.getItem("hrms_remember_me");
    if (savedCreds) {
      const { email, password } = JSON.parse(savedCreds);
      setEmail(email);
      setPassword(password);
      setRememberMe(true);
    }
  }, []);

  // ✅ Auto-login if session exists
  useEffect(() => {
    const session = localStorage.getItem("hrms_session");
    if (session) {
      const parsed = JSON.parse(session);
      if (new Date().getTime() < parsed.expiry) {
        dispatch(setUser({ user: parsed.user, type: parsed.type }));

        if (parsed.type === "employee") {
          Navigate("/employee/dashboard");
        } else {
          Navigate("/admin/dashboard");
        }
      } else {
        localStorage.removeItem("hrms_session");
      }
    }
  }, [Navigate, dispatch]);

  // ✅ Handle login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    setEmailError("");
    setPasswordError("");

    if (!email) {
      setEmailError("Email is required");
      return;
    }
    if (!password) {
      setPasswordError("Password is required");
      return;
    }

    const finalPassword = md5(password).toString();

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .eq("password", finalPassword)
      .single<Employee>();

    if (error || !data) {
      setEmailError("Invalid email or password");
      setPasswordError("Invalid email or password");
      return;
    }

    const userRole: "admin" | "employee" =
      data.role === "admin" ? "admin" : "employee";
    const expiry = new Date().getTime() + 24 * 60 * 60 * 1000;

    // Save session
    localStorage.setItem(
      "hrms_session",
      JSON.stringify({ user: data, expiry, type: userRole })
    );

    // ✅ Save creds if rememberMe checked
    if (rememberMe) {
      localStorage.setItem(
        "hrms_remember_me",
        JSON.stringify({ email, password })
      );
    } else {
      localStorage.removeItem("hrms_remember_me");
    }

    dispatch(setUser({ user: data, type: userRole }));

    if (userRole === "admin") {
      Navigate("/admin/dashboard");
    } else {
      Navigate("/employee/dashboard");
    }
  };

  return (
    <div className="cover-main d-flex">
      <div className="container-fluid">
        <div className="row">
          {/* Left Section */}
          <div className="col-lg-6 align-self-center pad-0 form-section">
            <div className="cover-box-txt">
              {!showForgotPassword ? (
                <form onSubmit={handleLogin}>
                  <img src={IMAGES.LoginLogo} alt="Logo" className="login-logo" />

                  <h1>Log in to your account</h1>

                  {/* Email */}
                  <div className="form-group">
                    <div
                      className={`effect-box ${
                        emailError ? "errorValidatin" : ""
                      }`}
                    >
                      <span className={emailError ? "text-danger" : ""}>
                        <i className="fa fa-user-o" />
                      </span>
                      <input
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`form-control ${
                          emailError ? "errorValidatin" : ""
                        }`}
                      />
                    </div>
                    {emailError && (
                      <small className="cusValidation">
                        <img src={IMAGES.ErrorValidation} /> {emailError}
                      </small>
                    )}
                  </div>

                  {/* Password */}
                  <div className="form-group">
                    <div
                      className={`effect-box ${
                        passwordError ? "errorValidatin" : ""
                      }`}
                    >
                      <span className={passwordError ? "text-danger" : ""}>
                        <i className="fa fa-lock" />
                      </span>
                      <input
                        type={openEye ? "text" : "password"}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`form-control ${
                          passwordError ? "errorValidatin" : ""
                        }`}
                      />
                      <span className="passWShow">
                        <i
                          onClick={() => setOpenEye(!openEye)}
                          className={!openEye ? "fa fa-eye" : "fa fa-eye-slash"}
                        />
                      </span>
                    </div>
                    {passwordError && (
                      <small className="cusValidation">
                        <img src={IMAGES.ErrorValidation} /> {passwordError}
                      </small>
                    )}
                  </div>

                  {/* Remember & Forgot */}
                  <div className="form-group">
                    <div className="forg-box">
                      <input
                        type="checkbox"
                        id="customCheckbox"
                        name="rememberMe"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />
                      <label htmlFor="customCheckbox">Remember me</label>
                      <button
                        type="button"
                        className="forgot-btn"
                        onClick={() => setShowForgotPassword(true)}
                      >
                        Forgot Password?
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="loginSubmitBTN">
                    Log In
                  </button>

                  <div className="foot-bottom">
                    <h6>© 2025 HRMS. All Rights Reserved</h6>
                  </div>
                </form>
              ) : (
                /* Forgot Password */
                <div>
                  <img src={IMAGES.LoginLogo} alt="Logo" className="login-logo" />
                  <h1>Recover Your Password</h1>
                  <div className="form-group">
                    <div className="effect-box">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Email Address"
                      />
                      <span>
                        <i className="fa fa-envelope-o"></i>
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="loginSubmitBTN"
                    onClick={() => setShowResetModal(true)}
                  >
                    Reset Password
                  </button>
                  <button
                    type="button"
                    className="btn btn-link mt-3"
                    onClick={() => setShowForgotPassword(false)}
                  >
                    ← Back to Login
                  </button>
                  <div className="foot-bottom">
                    <h6>© 2025 HRMS. All Rights Reserved</h6>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Section */}
          <div className="col-lg-6">
            <div className="cover-box-img">
              <div className="bg-over"></div>
              <img src={IMAGES.LoginBg} alt="Login Background" />
              <img src={IMAGES.LoginBg} alt="Login Background" />
            </div>
          </div>
        </div>
      </div>

      {/* Reset Password Success Modal */}
      <Modal
        show={showResetModal}
        onHide={() => setShowResetModal(false)}
        className="custom-modal"
      >
        <Modal.Body>
          <h4>Password Reset Link Sent!</h4>
          <p>Check your email to reset your password.</p>
          <button
            className="loginSubmitBTN mt-3"
            onClick={() => {
              setShowResetModal(false);
              setShowForgotPassword(false);
            }}
          >
            Back to Login
          </button>
        </Modal.Body>
      </Modal>
    </div>
  );
};
