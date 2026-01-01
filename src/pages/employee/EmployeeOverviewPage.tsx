
import { useNavigate } from "react-router-dom";
import { IMAGES } from "../../assets/images";


function EmployeeOverviewPage() {
  const navigate = useNavigate();

  return (
    <>
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Dashboard</h1>
            <p>Here’s your report overview by today</p>
          </div>
        </div>
      </div>
    
      <div className="ser-part userDashSer">
        <div className="row">          
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  My Attendance <span>Check your daily and monthly attendance.</span>
                </h2>
                <div className="img-bg img-workingDay ml-auto">
                  <img src={IMAGES.DashAttendanceIcon} alt="" />
                </div>
              </div>
              <h6>
                <button onClick={() => navigate("/employee/attandance")}>
                  View More <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
                </button>
              </h6>
            </div>
          </div>          
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  My Salary <span>View salary details and payslips.</span>
                </h2>
                <div className="img-bg img-Present ml-auto">
                  <img src={IMAGES.DashSalryIcon} alt="" />
                </div>
              </div>
              <h6>
                <button
                  onClick={() => navigate("/employee/salary")}
                >
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>          
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  Holiday <span>See upcoming holidays.</span>
                </h2>
                <div className="img-bg img-bgAbsent ml-auto">
                  <img src={IMAGES.TotalholidayIcon} alt="" />
                </div>
              </div>
              <h6>
                <button
                  onClick={() => navigate("/employee/holiday")}
                >
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  Leaves <span>Track your applied and approved leaves.</span>
                </h2>
                <div className="img-bg  ml-auto">
                  <img src={IMAGES.TotalLeaveIcon} alt="" />
                </div>
              </div>
              <h6>
                <button
                  onClick={() => navigate("/employee/leaves-documents")}
                >
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  Document <span>Access company and personal documents.</span>
                </h2>
                <div className="img-bg img-bgDocument ml-auto">
                  <img src={IMAGES.DashDocumentIcon} alt="" />
                </div>
              </div>
              <h6>
                <button
                  onClick={() => navigate("/employee/leaves-documents")}
                >
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>
          <div className="col-xxl-4 col-xl-4 col-lg-4 col-md-6">
            <div className="ser-box">
              <div className="head-sec">
                <h2>
                  Settings <span>Manage your profile and account settings.</span>
                </h2>
                <div className="img-bg bgSetting ml-auto">
                  <img src={IMAGES.DashSettingsIcon} alt="" />
                </div>
              </div>
              <h6>
                <button
                  onClick={() => navigate("/employee/setting")}
                >
                  View More
                </button>
                <img src={IMAGES.ReadmoreIcon} alt="Read More Icon" />
              </h6>
            </div>
          </div>
        </div>
      </div>
    </>
);
}
export default EmployeeOverviewPage;
