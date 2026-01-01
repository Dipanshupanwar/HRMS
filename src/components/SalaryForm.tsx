import * as React from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import {
  fetchSalariesByEmployee,
  addSalary,
  updateSalary,
} from "../store/salariesSlice";
import { Pencil } from "lucide-react";
import { Oval } from "react-loader-spinner";

interface SalaryFormProps {
  employeeId: number;
  currentPosition?: string;
  onCancel: () => void;
  onSubmit?: (data: any) => void | Promise<void>;
}

const SalaryForm: React.FC<SalaryFormProps> = ({ employeeId, onCancel, currentPosition }) => {
  const dispatch = useAppDispatch();
  const { employeeSalaries, loading } = useAppSelector(
    (state) => state.salaries
  );

  const salaries = [...(employeeSalaries[employeeId] || [])].sort(
    (a, b) =>
      new Date(b.effective_date).getTime() - new Date(a.effective_date).getTime()
  );

  const [showForm, setShowForm] = React.useState(false);
  const [increment, setIncrement] = React.useState<number>();
  const [position, setPosition] = React.useState<string>(""); // ✅ Added position state

  const latestSalary = salaries[0];

  // Form states
  const [basicSalary, setBasicSalary] = React.useState<number>(0);
  const [effectiveDate, setEffectiveDate] = React.useState<string>("");
  const [pfAmount, setPfAmount] = React.useState<number>(
    latestSalary?.provident_fund || 0
  );
  const [empText, setEmpText] = React.useState<number | undefined>(
    latestSalary?.professional_tax
  );
  const [otherDeduction, setOtherDeduction] = React.useState<number | undefined>(
    latestSalary?.other_deduction
  );
  const [hra, setHra] = React.useState<number | undefined>(latestSalary?.hra);
const [other_allowance, setOtherAllowance] = React.useState<number | undefined>(
  latestSalary?.other_allowance
);


  // Error states
  const [basicSalaryError, setBasicSalaryError] = React.useState<string>("");
  const [pfAmountError, setPfAmountError] = React.useState<string>("");
  const [empTextError, setEmpTextError] = React.useState<string>("");
  const [otherDeductionError, setOtherDeductionError] = React.useState<string>("");
  const [incrementError, setIncrementError] = React.useState<string>("");

  const [editRowId, setEditRowId] = React.useState<number | null>(null);
  const [hraError, setHraError] = React.useState<string>("");
const [otherAllowanceError, setOtherAllowanceError] = React.useState<string>("");

  React.useEffect(() => {
    if (employeeId) {
      dispatch(fetchSalariesByEmployee(employeeId));
    }
  }, [employeeId, dispatch]);

  React.useEffect(() => {
    setEmpText(latestSalary?.professional_tax);
    setOtherDeduction(latestSalary?.other_deduction);
  }, [latestSalary]);

  const handleNumberChange = (
    value: number,
    setter: any,
    errorSetter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(value);
    if (value < 0) {
      errorSetter("Negative numbers are not allowed");
    } else {
      errorSetter("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent submission if any error exists
    if (
      basicSalaryError ||
      pfAmountError ||
      empTextError ||
      otherDeductionError ||
      incrementError||
      otherAllowanceError
    ) {
      return;
    }

 dispatch(
  addSalary({
    employee_id: employeeId,
    basic_salary: basicSalary + (increment || 0),
    provident_fund: pfAmount,
    effective_date: effectiveDate,
    professional_tax: empText ?? 0,
    other_deduction: otherDeduction ?? 0,
    hra: hra ?? 0,
    other_allowance: other_allowance ?? 0,
    position: position, // ✅ Pass position
  })
)

      .unwrap()
      .then(() => {
        setBasicSalary(0);
        setPfAmount(0);
        setEffectiveDate("");
        setIncrement(0);
        setEmpText(undefined);
        setEmpText(undefined);
        setOtherDeduction(undefined);
        setPosition(""); // ✅ Reset position
        setShowForm(false);
        dispatch(fetchSalariesByEmployee(employeeId));
      })
      .catch((err) => console.error("Failed to add salary:", err));
  };

  const handleEditSave = (salary: any) => {
    if (empTextError || otherDeductionError) return;

    dispatch(
      updateSalary({
        ...salary,
        professional_tax: empText !== undefined ? empText : salary.professional_tax,
        other_deduction:
          otherDeduction !== undefined
            ? otherDeduction
            : salary.other_deduction,
      })
    )
      .unwrap()
      .then(() => {
        setEditRowId(null);
        setEmpText(undefined);
        setOtherDeduction(undefined);
      })
      .catch((err) => console.error("Failed to update salary:", err));
  };

  return (
    <div className="mb-4">
      {/* Salary form */}
      {!latestSalary ? (
      <form onSubmit={handleSubmit} className="p-4 rounded pb-0">
  <div className="row">
    {/* Left side: Payouts */}
    <div className="col-md-6 mb-3">
      <div className="card shadow-sm border-0 h-100">
        <div className="card-header bg-success text-white fw-bold">
          💰 Payouts
        </div>
        <div className="card-body">
          {/* Basic Salary */}
          <div className="mb-3">
            <label className="form-label">Basic Salary</label>
            <input
              type="number"
              value={basicSalary}
              placeholder="enter basic salary.."
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setBasicSalary,
                  setBasicSalaryError
                )
              }
              className="form-control"
              required
            />
            {basicSalaryError && (
              <small className="text-danger">{basicSalaryError}</small>
            )}
          </div>

          {/* HRA */}
          <div className="mb-3">
            <label className="form-label">HRA</label>
            <input
              type="number"
              value={hra ?? ""}
              placeholder="enter hra.."
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setHra,
                  setHraError
                )
              }
              className="form-control"
            />
            {hraError && <small className="text-danger">{hraError}</small>}
          </div>

          {/* Other Allowance */}
          <div className="mb-3">
            <label className="form-label">Other Allowance</label>
            <input
              type="number"
              value={other_allowance ?? ""}
              placeholder=" enter other allowance.."
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setOtherAllowance,
                  setOtherAllowanceError
                )
              }
              className="form-control"
            />
            {otherAllowanceError && (
              <small className="text-danger">{otherAllowanceError}</small>
            )}
          </div>
        </div>
      </div>
    </div>

    {/* Right side: Deductions */}
    <div className="col-md-6 mb-3">
      <div className="card shadow-sm border-0 h-100">
        <div className="card-header bg-danger text-white fw-bold">
          💸 Deductions
        </div>
        <div className="card-body">
          {/* Provident Fund */}
          <div className="mb-3">
            <label className="form-label">Provident Fund</label>
            <input
              type="number"
              value={pfAmount}
              placeholder="enter pf amount.."
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setPfAmount,
                  setPfAmountError
                )
              }
              className="form-control"
              required
            />
            {pfAmountError && (
              <small className="text-danger">{pfAmountError}</small>
            )}
          </div>

          {/* Professional Tax */}
          <div className="mb-3">
            <label className="form-label">Professional Tax</label>
            <input
              type="number"
              value={empText ?? ""}
              placeholder="enter professinal tax.."
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setEmpText,
                  setEmpTextError
                )
              }
              className="form-control"
            />
            {empTextError && (
              <small className="text-danger">{empTextError}</small>
            )}
          </div>

          {/* Other Deduction */}
          <div className="mb-3">
            <label className="form-label">Other Deduction</label>
            <input
              type="number"
              value={otherDeduction ?? ""}
              placeholder="enter other deduction.."
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setOtherDeduction,
                  setOtherDeductionError
                )
              }
              className="form-control"
            />
            {otherDeductionError && (
              <small className="text-danger">{otherDeductionError}</small>
            )}
          </div>
        </div>
      </div>
    </div>

    {/* Bottom Section - Increment & Date */}
    {/* <div className="col-md-6 mb-3">
      <label className="form-label">Increment Amount</label>
      <input
        type="number"
        value={increment}
        onChange={(e) =>
          handleNumberChange(
            Number(e.target.value),
            setIncrement,
            setIncrementError
          )
        }
        className="form-control"
        placeholder="Enter increment amount"
      />
      {incrementError && (
        <small className="text-danger">{incrementError}</small>
      )}
    </div> */}

    <div className="col-md-6 mb-3">
      <label className="form-label">Effective Date</label>
      <input
        type="date"
        value={effectiveDate}
        onChange={(e) => setEffectiveDate(e.target.value)}
        className="form-control"
        required
      />
    </div>
  </div>

  {/* Footer buttons */}
  <div className="modal-footer mt-0">
    <button type="button" className="btn-secondary-cust" onClick={onCancel}>
      Cancel
    </button>
    <button type="submit" className="btn-primary-cust">
      Save
    </button>
  </div>
</form>

      ) : (
        <>
          <button
            className="cusMainBTN m-3"
            onClick={() => {
              setShowForm(true);
              setBasicSalary(latestSalary.basic_salary);
              setPfAmount(latestSalary.provident_fund);
              setEmpText(latestSalary.professional_tax);
              setOtherDeduction(latestSalary.other_deduction);
              setHra(latestSalary.hra);
              setEffectiveDate("");
              setPosition(latestSalary.position || currentPosition || "");
            }}
          >
            Add / Increment Salary
          </button>

          {showForm && (
            <form onSubmit={handleSubmit} className="p-4 rounded pb-0">
  <div className="row">
    {/* Left side: Payouts */}
    <div className="col-md-6 mb-3">
      <div className="card shadow-sm border-0 h-100">
        <div className="card-header bg-success text-white fw-bold">
          💰 Payouts
        </div>
        <div className="card-body">
          {/* Basic Salary */}
          <div className="mb-3">
            <label className="form-label">Basic Salary</label>
            <input
              type="number"
              value={basicSalary}
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setBasicSalary,
                  setBasicSalaryError
                )
              }
              className="form-control"
              required
            />
            {basicSalaryError && (
              <small className="text-danger">{basicSalaryError}</small>
            )}
          </div>

          {/* HRA */}
          <div className="mb-3">
            <label className="form-label">HRA</label>
            <input
              type="number"
              value={hra ?? ""}
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setHra,
                  setHraError
                )
              }
              className="form-control"
            />
            {hraError && <small className="text-danger">{hraError}</small>}
          </div>

          {/* Other Allowance */}
          <div className="mb-3">
            <label className="form-label">Other Allowance</label>
            <input
              type="number"
              value={other_allowance ?? ""}
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setOtherAllowance,
                  setOtherAllowanceError
                )
              }
              className="form-control"
            />
            {otherAllowanceError && (
              <small className="text-danger">{otherAllowanceError}</small>
            )}
          </div>
        </div>
      </div>
    </div>

    {/* Right side: Deductions */}
    <div className="col-md-6 mb-3">
      <div className="card shadow-sm border-0 h-100">
        <div className="card-header bg-danger text-white fw-bold">
          💸 Deductions
        </div>
        <div className="card-body">
          {/* Provident Fund */}
          <div className="mb-3">
            <label className="form-label">Provident Fund</label>
            <input
              type="number"
              value={pfAmount}
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setPfAmount,
                  setPfAmountError
                )
              }
              className="form-control"
              required
            />
            {pfAmountError && (
              <small className="text-danger">{pfAmountError}</small>
            )}
          </div>

          {/* Professional Tax */}
          <div className="mb-3">
            <label className="form-label">Professional Tax</label>
            <input
              type="number"
              value={empText ?? ""}
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setEmpText,
                  setEmpTextError
                )
              }
              className="form-control"
            />
            {empTextError && (
              <small className="text-danger">{empTextError}</small>
            )}
          </div>

          {/* Other Deduction */}
          <div className="mb-3">
            <label className="form-label">Other Deduction</label>
            <input
              type="number"
              value={otherDeduction ?? ""}
              onChange={(e) =>
                handleNumberChange(
                  Number(e.target.value),
                  setOtherDeduction,
                  setOtherDeductionError
                )
              }
              className="form-control"
            />
            {otherDeductionError && (
              <small className="text-danger">{otherDeductionError}</small>
            )}
          </div>
        </div>
      </div>
    </div>

                {/* Bottom Section - Increment & Date & Position */}
    <div className="col-md-6 mb-3">
      <label className="form-label">Increment Amount</label>
      <input
        type="number"
        value={increment}
        onChange={(e) =>
          handleNumberChange(
            Number(e.target.value),
            setIncrement,
            setIncrementError
          )
        }
        className="form-control"
        placeholder="Enter increment amount"
      />
      {incrementError && (
        <small className="text-danger">{incrementError}</small>
      )}
    </div>

    {latestSalary && (
      <div className="col-md-6 mb-3">
        <label className="form-label">New Position (Designation)</label>
        <input
           type="text"
           value={position || ""}
           onChange={(e) => setPosition(e.target.value)}
           className="form-control"
           placeholder="Update Position (Optional)"
        />
        <small className="text-muted">Updates employee position if effective immediately.</small>
      </div>
    )}

    <div className="col-md-6 mb-3">
      <label className="form-label">Effective Date</label>
      <input
        type="date"
        value={effectiveDate}
        onChange={(e) => setEffectiveDate(e.target.value)}
        className="form-control"
        required
      />
    </div>
  </div>

  {/* Footer buttons */}
  <div className="modal-footer mt-0 p-0">
    <button type="button" className="btn-secondary-cust" onClick={onCancel}>
      Cancel
    </button>
    <button type="submit" className="btn-primary-cust">
      Save
    </button>
  </div>
</form>

          )}
        </>
      )}

      {/* Previous salaries table */}
      <div className="m-3 p-3 rounded proviewSalaryBg">
      

        {loading && (       <div className="d-flex justify-content-center align-items-center py-5">
    <Oval
      height={50}
      width={50}
      color="#0d6efd"
      secondaryColor="#e0e0e0"
      strokeWidth={4}
      strokeWidthSecondary={4}
      visible={true}
      ariaLabel="loading"
    />
  </div>)}

        {salaries.length === 0 ? (
          <p className="text-danger m-0">No previous salaries found</p>
        ) : (
          
          <div className="table-responsive">
              <h3 className="proviewSalaryId">Previous Salaries for Employees</h3>
            <table className="table setSalary">
              <thead className="table-light">
                <tr>
                  <th>Basic Salary</th>
                  <th>Provident Fund</th>
                  <th>Effective Date</th>
                  <th>Position</th> 
                  <th>Professional Tax</th>
                  <th>Other Deduction</th>
                   <th>Other Allowance</th>
                  <th>HRA</th>
                  
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {salaries.map((salary) => (
                  <tr key={salary.id}>
                    <td>{salary.basic_salary}</td>
                    <td>{salary.provident_fund}</td>
                    <td>{salary.effective_date}</td>
                    <td>{salary.position || "-"}</td>
                    <td>
                      {editRowId === salary.id ? (
                        <>
                          <input
                            type="number"
                            defaultValue={salary.professional_tax || ""}
                            onChange={(e) =>
                              handleNumberChange(Number(e.target.value), setEmpText, setEmpTextError)
                            }
                            className="form-control form-control-sm"
                          />
                          {empTextError && <small className="text-danger">{empTextError}</small>}
                        </>
                      ) : (
                        salary.professional_tax || <span className="text-muted">Not set</span>
                      )}
                    </td>
                    <td>
                      {editRowId === salary.id ? (
                        <>
                          <input
                            type="number"
                            defaultValue={salary.other_deduction || ""}
                            onChange={(e) =>
                              handleNumberChange(Number(e.target.value), setOtherDeduction, setOtherDeductionError)
                            }
                            className="form-control form-control-sm"
                          />
                          {otherDeductionError && <small className="text-danger">{otherDeductionError}</small>}
                        </>
                      ) : (
                        salary.other_deduction ?? <span className="text-muted">Not set</span>
                      )}
                    </td>
                     <td>{salary.other_allowance}</td>
                        <td>{salary.hra}</td>
                     
                    <td className="text-end">
                      {editRowId === salary.id ? (
                        <button
                          className="cusMainBTN"
                          onClick={() => handleEditSave(salary)}
                        >
                          Save
                        </button>
                      ) : (
                        <button
                          className="cusMainBTNedit"
                          onClick={() => setEditRowId(salary.id)}
                        >
                          <Pencil size={20} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SalaryForm;
