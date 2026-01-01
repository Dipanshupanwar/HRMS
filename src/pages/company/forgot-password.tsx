import React from "react";
import loginBg from "../../assets/images/login-bg.jpg";
import loginLogo from "../../assets/images/logo.png";
import { useNavigate } from "react-router-dom";

export const ForgotPassword: React.FC = () => { 
  const Navigate = useNavigate();


  return (
    <>
    <div className="cover-main d-flex">
      <div className="container-fluid">
        <div className="row">
          <div className="col-lg-6 align-self-center pad-0 form-section">
            <div className="cover-box-txt">
              <form>
              <img src={loginLogo} alt="Logo" className="login-logo" />
              <h1>Recover Your Password</h1>
              <div className="form-group">       
                <div className="effect-box">
                  <input type="text" name="" className="form-control" placeholder="Email Address" />
                  <span><i className="fa fa-envelope-o"></i></span>
                </div>
              </div>
              {/* Submit Button */}
              <button
                type="button"
                className="loginSubmitBTN"
                onClick={()=> Navigate("/reset-password")}
              >
                Reset Password
              </button>
              {/* Footer */}
              <div className="foot-bottom">
                <h6>© 2025 HRMS. All Rights Reserved</h6>
              </div>
              </form>  
            </div>
          </div>
          <div className="col-lg-6">
            <div className="cover-box-img">
              <div className="bg-over"></div>
              <img src={loginBg} alt="Login Background" />            
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
