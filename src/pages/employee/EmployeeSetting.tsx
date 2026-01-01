import * as React from "react";
import { useAppDispatch } from "../../store/hooks";
import { fetchSettings } from "../../store/settingsSlice";

import { Nav, Tab } from "react-bootstrap";
import { IMAGES } from "../../assets/images";

function EmployeeSetting() {
  const dispatch = useAppDispatch();
  React.useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);


  return (
    <>
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Settings</h1>
            <p>Manage and customize your system preferences</p>
          </div>
        </div>
      </div>
      <div className="setting-pages">
        <Tab.Container id="left-tabs-example" defaultActiveKey="second">
          <div className="row">
            <div className="col-xxl-3 col-xl-4 col-lg-4 col-md-12">
              <Nav variant="pills" className="flex-column">
                
                <Nav.Item>
                  <Nav.Link eventKey="second" className="d-flex gap-3 justify-content-start align-items-center">
                    <img src={IMAGES.LeavePoliciesIcon} alt="Icon" />
                    <h2>Leave Policies <span>Set rules for leaves and approvals</span></h2>
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="notification" className="d-flex gap-3 justify-content-start align-items-center">
                    <img src={IMAGES.NotificationAccessIcon} alt="Icon" />
                    <h2>Notification <span>Stay updated with real-time alerts and important updates</span></h2>
                    </Nav.Link>
                </Nav.Item>
              </Nav>
            </div>
            <div className="col-xxl-9 col-xl-8 col-lg-8 col-md-12">
              <Tab.Content>
                <Tab.Pane eventKey="second" >
                  <section className="policyContentLeave tab-content3">
                    <div className="mainHead">
                      <h2>General Leave Policy Guidelines</h2>
                      <p className="text-muted">
                        The following guidelines apply to all employees of the company. These rules are designed
                        to ensure fairness, transparency, and operational continuity.
                      </p>
                    </div>
                    <div className="tab-content1" id="style-5">
                    <ul>
                      <li>
                        <strong>Leave Application:</strong> All leave requests must be submitted in advance through
                        the HRMS portal. Emergency leave should be informed to the reporting manager at the earliest.
                      </li>
                      <li>
                        <strong>Approval Process:</strong> Leaves will be subject to approval by the employee’s
                        reporting manager and HR department based on business requirements.
                      </li>
                      <li>
                        <strong>Carry Forward:</strong> Unused Earned Leaves may be carried forward up to a maximum
                        of 30 days. Casual and Sick Leaves cannot be carried forward.
                      </li>
                      <li>
                        <strong>Leave Encashment:</strong> Earned Leaves beyond the carry forward limit can be
                        encashed at the end of the financial year as per company policy.
                      </li>
                      <li>
                        <strong>Holiday Adjustment:</strong> If a company-declared holiday falls within the leave
                        period, it will not be counted as part of the leave days.
                      </li>
                      <li>
                        <strong>Unauthorized Absence:</strong> Absence from work without prior approval or valid
                        reason will be treated as <em>Leave Without Pay (LWP)</em> and may attract disciplinary action.
                      </li>
                      <li>
                        <strong>Special Leaves:</strong> Maternity, Paternity, and Bereavement Leaves are provided
                        as per statutory requirements and company rules.
                      </li>
                      <li>
                        <strong>Half-Day Leave:</strong> Employees may apply for half-day leave, subject to approval.
                      </li>
                    </ul>

                    <p>
                      Employees are strongly encouraged to plan their leaves well in advance to maintain
                      a healthy balance between personal commitments and professional responsibilities.
                      Proper planning ensures that teams can adjust workloads, delegate tasks where
                      necessary, and meet project deadlines without unnecessary stress or disruption.
                    </p>

                    <p>
                      Managers and team members should be informed about planned leaves ahead of time so
                      that critical functions and client deliverables remain unaffected. In cases where
                      extended leave is required, employees are expected to coordinate with their reporting
                      manager to ensure adequate handover of responsibilities and continuity of operations.
                    </p>

                    <p>
                      The company emphasizes a culture of mutual respect and accountability. While the
                      organization fully supports employees in availing their rightful leave benefits,
                      employees must also recognize the importance of aligning their leave schedules with
                      team priorities. Responsible leave planning not only minimizes disruption but also
                      strengthens collaboration, trust, and productivity within the workplace.
                    </p>                  
                    </div>
                  </section>
                </Tab.Pane>
                <Tab.Pane eventKey="notification" >
                  <div className="space-y-4 tab-contentFrom"   id="style-5">                        
                    <h2>Notification Access / Permission</h2>
                    <p>Enable notifications to stay updated with important alerts such as approvals, leave requests, payroll updates, and company announcements, ensuring you never miss critical information.</p>
                    <div className="formPayout"> 
                      <div className="form-group">
                        <label className="d-flex gap-2 align-items-center"><img src={IMAGES.NotificationAccessIcon} alt="Icon" /> Show Noticications</label>
                      </div>  
                      {/* Save Button */}
                      <div className="d-flex gap-2">
                        <button  className="cusMainBTN w-100">Allow</button>
                        <button className="cusMainBTN w-100 cusMainBTNCancel">Block</button>
                      </div>
                    </div>
                  </div>
                </Tab.Pane>
              </Tab.Content>
            </div>
          </div>
        </Tab.Container>
      </div>
      
    </>
  );
}

export default EmployeeSetting;
