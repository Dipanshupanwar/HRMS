import * as React from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { fetchSettings } from "../../store/settingsSlice";
import type { RootState } from "../../store";
import { supabase } from "../../supabase/supabaseClient";
import toast from "react-hot-toast";
import { Nav, Tab } from "react-bootstrap";
import { IMAGES } from "../../assets/images";
import DepartmentForm from "../../components/DepartmentForm";

function Setting() {
  const dispatch = useAppDispatch();
  const { data: settings, loading } = useAppSelector(
    (s: RootState) => s.setting
  );

  const [payoutDate, setPayoutDate] = React.useState<number>(1);
  const [paidLeave, setPaidLeave] = React.useState<number>(1);
  const [effectiveFrom, setEffectiveFrom] = React.useState<string>("");
  const [ruleType, setRuleType] = React.useState<string>("");
  const [restrictedEffectiveFrom, setRestrictedEffectiveFrom] =
    React.useState<string>("");
  
  // New State for Yearly Leaves
  const [commonLeavesAllowed, setCommonLeavesAllowed] = React.useState<number>(12);
  const [leaveResetDate, setLeaveResetDate] = React.useState<string>("");

  // New State for Work Hours
  const [minFullDayHours, setMinFullDayHours] = React.useState<string>("09:00");
  const [minHalfDayHours, setMinHalfDayHours] = React.useState<string>("05:00");
  
    React.useEffect(() => {
      if (settings) {
        setPayoutDate(settings.payout_date);
        setPaidLeave(settings.paid_leave_per_month);
        setEffectiveFrom(settings.paid_leave_effective_from?.split("T")[0] || "");
        // Set new fields
        setCommonLeavesAllowed(settings.common_leaves_allowed || 12);
        setLeaveResetDate(settings.leave_reset_date || "");
        setMinFullDayHours(settings.min_full_day_hours || "09:00");
        setMinHalfDayHours(settings.min_half_day_hours || "05:00");
      }
    }, [settings]);
  
    const handleSaveRestricted = async () => {
      if (!ruleType || !restrictedEffectiveFrom) {
        toast.error("Please select rule and effective date");
        return;
      }
  
      try {
        // Close previous rule (set effective_to = day before new)
        const { error: closeError } = await supabase
          .from("restricted_leave_rules")
          .update({
            effective_to: new Date(
              new Date(restrictedEffectiveFrom).getTime() - 86400000
            ).toISOString(),
          })
          .is("effective_to", null);
  
        if (closeError) console.error("Close error", closeError);
  
        // Insert new rule
        const { error: insertError } = await supabase
          .from("restricted_leave_rules")
          .insert({
            rule_type: ruleType,
            effective_from: restrictedEffectiveFrom,
            created_at: new Date().toISOString(),
          });
  
        if (insertError) throw insertError;
  
        toast.success("Restricted leave rule saved!");
      } catch (err: any) {
        console.error(err);
        toast.error("Failed to save restricted leave rule: " + err.message);
      }
    };
  
    React.useEffect(() => {
      dispatch(fetchSettings());
    }, [dispatch]);
  
    const handleSave = async () => {
    
        console.log("click ")
    
        try {
          // 1. Update settings
          const { error: settingsError } = await supabase
            .from("settings")
            .update({
              payout_date: payoutDate,
              paid_leave_per_month: paidLeave,
              paid_leave_effective_from: effectiveFrom,
              common_leaves_allowed: commonLeavesAllowed,
              leave_reset_date: leaveResetDate,
              min_full_day_hours: minFullDayHours,
              min_half_day_hours: minHalfDayHours
            })
            .eq("id", 1);
    
          if (settingsError) throw settingsError;
    
          // 2. Hamesha new leave_policies row insert karo
          const totalLeaves = paidLeave * 12;
          const yearFromEffective = new Date(effectiveFrom).getFullYear(); // ← yahi chahiye
    
          const { error: insertError } = await supabase
            .from("leave_policies")
            .insert({
              year: yearFromEffective,
              total_leaves: totalLeaves,
              effective_date: effectiveFrom,
              created_at: new Date().toISOString(),
            });
    
          if (insertError) throw insertError;
    
          toast.success("Settings & new leave policy saved successfully!");
        } catch (err: any) {
          console.error(err);
          toast.error("Failed to save settings: " + err.message);
        }
      };

      const handleSaveWorkHours = async () => {
          try {
            const { error: settingsError } = await supabase
              .from("settings")
              .update({
                min_full_day_hours: minFullDayHours,
                min_half_day_hours: minHalfDayHours
              })
              .eq("id", 1);
      
            if (settingsError) throw settingsError;
      
            toast.success("Work hours set successfully!");
          } catch (err: any) {
            console.error(err);
            toast.error("Failed to save work hours: " + err.message);
          }
        };
  
  
  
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
          <Tab.Container id="left-tabs-example" defaultActiveKey="first">
            <div className="row">
              <div className="col-xxl-3 col-xl-4 col-lg-4 col-md-12">
                <Nav variant="pills" className="flex-column">
                  <Nav.Item>
                    <Nav.Link
                      eventKey="first"
                      className="d-flex gap-3 justify-content-start align-items-center"
                    >
                      <img src={IMAGES.PayoutIcon} alt="Icon" />
                      <h2>
                        Paid Leaves{" "}
                        <span>Manage monthly leaves and effective dates </span>
                      </h2>
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link
                      eventKey="restricted"
                      className="d-flex gap-3 justify-content-start align-items-center"
                    >
                      <img src={IMAGES.PayoutIcon} alt="Icon" />
                      <h2>
                        Restricted Leaves{" "}
                        <span>Manage restrictions around holidays</span>
                      </h2>
                    </Nav.Link>
                  </Nav.Item>

                  <Nav.Item>
                    <Nav.Link
                      eventKey="workhours"
                      className="d-flex gap-3 justify-content-start align-items-center"
                    >
                      <img src={IMAGES.PayoutIcon} alt="Icon" /> 
                       {/* Assuming ShiftIcon exists or reuse PayoutIcon if not */}
                      <h2>
                        Work Hours{" "}
                        <span>Set minimum hours for full/half day</span>
                      </h2>
                    </Nav.Link>
                  </Nav.Item>
  
                  <Nav.Item>
                    <Nav.Link
                      eventKey="second"
                      className="d-flex gap-3 justify-content-start align-items-center"
                    >
                      <img src={IMAGES.LeavePoliciesIcon} alt="Icon" />
                      <h2>
                        Leave Policies{" "}
                        <span>Set rules for leaves and approvals</span>
                      </h2>
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link
                      eventKey="notification"
                      className="d-flex gap-3 justify-content-start align-items-center"
                    >
                      <img src={IMAGES.NotificationAccessIcon} alt="Icon" />
                      <h2>
                        Department{" "}
                        <span>you can always update your departments</span>
                      </h2>
                    </Nav.Link>
                  </Nav.Item>
                </Nav>
              </div>
              <div className="col-xxl-9 col-xl-8 col-lg-8 col-md-12">
                <Tab.Content>
                  <Tab.Pane eventKey="first">
                    {loading ? (
                      <p>Loading...</p>
                    ) : (
                      <div className="space-y-4 tab-contentFrom" id="style-5">
                        <h2>Paid Leave Manage</h2>
                        <p>
                          Configure monthly paid leaves and define effective dates
                        </p>
                        <div className="formPayout">
                          {/* Paid Leaves per Month */}
                          <div className="row">
                            <div className="col-md-6">
                              <div className="form-group">
                                <label className="">Paid Leaves per Month</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={paidLeave}
                                  onChange={(e) =>
                                    setPaidLeave(Number(e.target.value))
                                  }
                                  className="form-control"
                                />
                              </div>
                            </div>
                            <div className="col-md-6">
                              <div className="form-group">
                                <label className="">Paid Leave Effective From</label>
                                <input
                                  type="date"
                                  value={effectiveFrom}
                                  onChange={(e) => setEffectiveFrom(e.target.value)}
                                  className="form-control"
                                />
                              </div>
                            </div>
                          </div>
  
                          {/* Yearly Paid Leaves & Reset Date */}
                          <div className="row mt-3">
                            <div className="col-md-6">
                              <div className="form-group">
                                <label className="">Paid Leaves Per Year (Common)</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={commonLeavesAllowed}
                                  onChange={(e) =>
                                    setCommonLeavesAllowed(Number(e.target.value))
                                  }
                                  className="form-control"
                                />
                              </div>
                            </div>
                            <div className="col-md-6">
                              <div className="form-group">
                                <label className="">Leave Reset Date</label>
                                <div className="d-flex gap-2">
                                  <select
                                    className="form-control"
                                    value={leaveResetDate.split("-")[0] || ""}
                                    onChange={(e) => {
                                      const m = e.target.value;
                                      const d = leaveResetDate.split("-")[1] || "01";
                                      setLeaveResetDate(`${m}-${d}`);
                                    }}
                                  >
                                    <option value="" disabled>Month</option>
                                    {Array.from({ length: 12 }, (_, i) => {
                                      const m = (i + 1).toString().padStart(2, "0");
                                      const name = new Date(2000, i, 1).toLocaleString("default", { month: "long" });
                                      return <option key={m} value={m}>{name}</option>;
                                    })}
                                  </select>
                                  <select
                                    className="form-control"
                                    value={leaveResetDate.split("-")[1] || ""}
                                    onChange={(e) => {
                                      const d = e.target.value;
                                      const m = leaveResetDate.split("-")[0] || "01";
                                      setLeaveResetDate(`${m}-${d}`);
                                    }}
                                  >
                                    <option value="" disabled>Day</option>
                                    {(() => {
                                      const m = parseInt(leaveResetDate.split("-")[0] || "1");
                                      const daysInMonth = new Date(2000, m, 0).getDate(); // Year 2000 for leap year support if needed, or generic
                                      return Array.from({ length: daysInMonth }, (_, i) => {
                                        const d = (i + 1).toString().padStart(2, "0");
                                        return <option key={d} value={d}>{d}</option>;
                                      });
                                    })()}
                                  </select>
                                </div>
                              </div>
                            </div>
                          </div>
  
                          {/* Save Button */}
                          <div className="mt-4">
                            <button
                              onClick={handleSave}
                              className="cusMainBTN w-100"
                            >
                              Save Settings
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </Tab.Pane>
                  <Tab.Pane eventKey="restricted">
                    <div className="space-y-4 tab-contentFrom" id="style-5">
                      <h2>Restricted Leave Settings</h2>
                      <p>
                        Define restrictions for applying leave around public
                        holidays and weekends
                      </p>
  
                      <div className="formPayout">
                        {/* Rule Type */}
                        <div className="form-group">
                          <label className="">Restriction Rule</label>
                          <select
                            className="form-control"
                            value={ruleType}
                            onChange={(e) => setRuleType(e.target.value)}
                          >
                            <option value="">-- Select Rule --</option>
                            <option value="NEAR_HOLIDAY">
                              Near Public Holiday
                            </option>
                            <option value="NEAR_HOLIDAY_WEEKEND">
                              Near Public Holiday + Weekend
                            </option>
                          </select>
                        </div>
  
                        {/* Effective From */}
                        <div className="form-group">
                          <label className="">Effective From</label>
                          <input
                            type="date"
                            value={restrictedEffectiveFrom}
                            onChange={(e) =>
                              setRestrictedEffectiveFrom(e.target.value)
                            }
                            className="form-control"
                          />
                        </div>
  
                        {/* Save Button */}
                        <div>
                          <button
                            onClick={handleSaveRestricted}
                            className="cusMainBTN w-100"
                          >
                            Save Restricted Rule
                          </button>
                        </div>
                      </div>
                    </div>
                  </Tab.Pane>
                    
                  <Tab.Pane eventKey="workhours">
                      <div className="space-y-4 tab-contentFrom" id="style-5">
                      <h2>Work Hours Configuration</h2>
                      <p>
                          Define minimum working hours required for Full Day and Half Day attendance statuses.
                      </p>

                      <div className="formPayout">
                          <div className="row">
                          <div className="col-md-6">
                              <div className="form-group">
                              <label className="">Min Duration for Full Day</label>
                              <div className="d-flex align-items-center gap-2">
                                  <div className="input-group">
                                      <input
                                          type="number"
                                          min="0"
                                          max="23"
                                          className="form-control"
                                          placeholder="HH"
                                          value={minFullDayHours.split(":")[0]}
                                          onChange={(e) => {
                                              const h = e.target.value.padStart(2, "0");
                                              const m = minFullDayHours.split(":")[1] || "00";
                                              setMinFullDayHours(`${h}:${m}`);
                                          }}
                                      />
                                      <span className="input-group-text">Hrs</span>
                                  </div>
                                  <span className="font-weight-bold">:</span>
                                  <div className="input-group">
                                      <input
                                          type="number"
                                          min="0"
                                          max="59"
                                          className="form-control"
                                          placeholder="MM"
                                          value={minFullDayHours.split(":")[1]}
                                          onChange={(e) => {
                                              const m = e.target.value.padStart(2, "0");
                                              const h = minFullDayHours.split(":")[0] || "00";
                                              setMinFullDayHours(`${h}:${m}`);
                                          }}
                                      />
                                      <span className="input-group-text">Mins</span>
                                  </div>
                              </div>
                              <small className="text-muted">Format: HH:MM (e.g. 09:00 for 9 hours)</small>
                              </div>
                          </div>
                          <div className="col-md-6">
                              <div className="form-group">
                              <label className="">Min Duration for Half Day</label>
                              <div className="d-flex align-items-center gap-2">
                                  <div className="input-group">
                                      <input
                                          type="number"
                                          min="0"
                                          max="23"
                                          className="form-control"
                                          placeholder="HH"
                                          value={minHalfDayHours.split(":")[0]}
                                          onChange={(e) => {
                                              const h = e.target.value.padStart(2, "0");
                                              const m = minHalfDayHours.split(":")[1] || "00";
                                              setMinHalfDayHours(`${h}:${m}`);
                                          }}
                                      />
                                      <span className="input-group-text">Hrs</span>
                                  </div>
                                  <span className="font-weight-bold">:</span>
                                  <div className="input-group">
                                      <input
                                          type="number"
                                          min="0"
                                          max="59"
                                          className="form-control"
                                          placeholder="MM"
                                          value={minHalfDayHours.split(":")[1]}
                                          onChange={(e) => {
                                              const m = e.target.value.padStart(2, "0");
                                              const h = minHalfDayHours.split(":")[0] || "00";
                                              setMinHalfDayHours(`${h}:${m}`);
                                          }}
                                      />
                                      <span className="input-group-text">Mins</span>
                                  </div>
                              </div>
                               <small className="text-muted">Format: HH:MM (e.g. 05:00 for 5 hours)</small>
                              </div>
                          </div>
                          </div>

                          <div className="mt-4">
                          <button
                              onClick={handleSaveWorkHours}
                              className="cusMainBTN w-100"
                          >
                              Save Work Hours
                          </button>
                          </div>
                      </div>
                      </div>
                  </Tab.Pane>

                  <Tab.Pane eventKey="notification">
                    <div className="space-y-4 tab-contentFrom" id="style-5">
                      <h2>Department Management</h2>
                      <p>
                        Add, view, and manage departments within your
                        organization.
                      </p>
  
                      <DepartmentForm />
                    </div>
                  </Tab.Pane>
  
                  <Tab.Pane eventKey="second">
                    <section className="policyContentLeave tab-content3">
                      <div className="mainHead">
                        <h2>General Leave Policy Guidelines</h2>
                        <p className="text-muted">
                          The following guidelines apply to all employees of the
                          company. These rules are designed to ensure fairness,
                          transparency, and operational continuity.
                        </p>
                      </div>
                      <div className="tab-content1" id="style-5">
                        <ul>
                          <li>
                            <strong>Leave Application:</strong> All leave requests
                            must be submitted in advance through the HRMS portal.
                            Emergency leave should be informed to the reporting
                            manager at the earliest.
                          </li>
                          <li>
                            <strong>Approval Process:</strong> Leaves will be
                            subject to approval by the employee’s reporting
                            manager and HR department based on business
                            requirements.
                          </li>
                          <li>
                            <strong>Carry Forward:</strong> Unused Earned Leaves
                            may be carried forward up to a maximum of 30 days.
                            Casual and Sick Leaves cannot be carried forward.
                          </li>
                          <li>
                            <strong>Leave Encashment:</strong> Earned Leaves
                            beyond the carry forward limit can be encashed at the
                            end of the financial year as per company policy.
                          </li>
                          <li>
                            <strong>Holiday Adjustment:</strong> If a
                            company-declared holiday falls within the leave
                            period, it will not be counted as part of the leave
                            days.
                          </li>
                          <li>
                            <strong>Unauthorized Absence:</strong> Absence from
                            work without prior approval or valid reason will be
                            treated as <em>Leave Without Pay (LWP)</em> and may
                            attract disciplinary action.
                          </li>
                          <li>
                            <strong>Special Leaves:</strong> Maternity, Paternity,
                            and Bereavement Leaves are provided as per statutory
                            requirements and company rules.
                          </li>
                          <li>
                            <strong>Half-Day Leave:</strong> Employees may apply
                            for half-day leave, subject to approval.
                          </li>
                        </ul>
  
                        <p>
                          Employees are strongly encouraged to plan their leaves
                          well in advance to maintain a healthy balance between
                          personal commitments and professional responsibilities.
                          Proper planning ensures that teams can adjust workloads,
                          delegate tasks where necessary, and meet project
                          deadlines without unnecessary stress or disruption.
                        </p>
  
                        <p>
                          Managers and team members should be informed about
                          planned leaves ahead of time so that critical functions
                          and client deliverables remain unaffected. In cases
                          where extended leave is required, employees are expected
                          to coordinate with their reporting manager to ensure
                          adequate handover of responsibilities and continuity of
                          operations.
                        </p>
  
                        <p>
                          The company emphasizes a culture of mutual respect and
                          accountability. While the organization fully supports
                          employees in availing their rightful leave benefits,
                          employees must also recognize the importance of aligning
                          their leave schedules with team priorities. Responsible
                          leave planning not only minimizes disruption but also
                          strengthens collaboration, trust, and productivity
                          within the workplace.
                        </p>
                      </div>
                    </section>
                  </Tab.Pane>
                {/* <Tab.Pane eventKey="notification">
                  <div className="space-y-4 tab-contentFrom" id="style-5">
                    <h2>Notification Access / Permission</h2>
                    <p>
                      Enable notifications to stay updated with important alerts
                      such as approvals, leave requests, payroll updates, and
                      company announcements, ensuring you never miss critical
                      information.
                    </p>
                    <div className="formPayout">
                      <div className="form-group">
                        <label className="d-flex gap-2 align-items-center">
                          <img src={IMAGES.NotificationAccessIcon} alt="Icon" />{" "}
                          Show Noticications
                        </label>
                      </div>
                      {/* Save Button */}
                {/* <div className="d-flex gap-2">
                        <button className="cusMainBTN w-100">Allow</button>
                        <button className="cusMainBTN w-100 cusMainBTNCancel">
                          Block
                        </button>
                      </div>
                    </div>
                  </div> */}
                {/* </Tab.Pane> */}
              </Tab.Content>
            </div>
          </div>
        </Tab.Container>
      </div>
    </>
  );
}

export default Setting;
