import React, { useEffect, useState } from "react";
import { MD5 } from "crypto-js";
import { supabase } from "../supabase/supabaseClient";
import type { Employee, NewEmployee } from "../types/employee";
import toast from "react-hot-toast";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import Select from "react-select";
import { Country, State, City } from "country-state-city";
import CreatableSelect from "react-select/creatable";
import { parsePhoneNumberFromString } from "libphonenumber-js";

type Props = {
  initial?: Partial<Employee>;
  onSubmit: (values: NewEmployee & { leave_allowed: number }) => void;
  submitting?: boolean;
  onCancel?: () => void;
  onClose?: () => void;
};

const empty: NewEmployee = {
  employee_id: "",
  first_name: "",
  last_name: "",
  email: "",
  country: "India",
  country_code: "+91",
  isoCode: "IN",
  phone: "",
  address: "",
  joining_date: "",
  department: "",
  position: "",
  password: "",
  city: "",
  state: "",
  pincode: "",
  profile_image_path: "",
};

export const EmployeeForm: React.FC<Props> = ({
  initial,
  onSubmit,
  onClose,
}) => {
  const [values, setValues] = useState<NewEmployee>({ ...empty, ...initial });
  const [leaveAllowed, setLeaveAllowed] = useState<number>(12);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");

  const [departments, setDepartments] = useState<
    { value: number; label: string }[]
  >([]);

  const fetchDepartments = async () => {
    let { data: departmentsData, error } = await supabase
      .from("departments") // table name
      .select("id, name"); // select only id and name

    if (error) {
      console.error("Error fetching departments:", error);
      return;
    }

    if (departmentsData) {
      const formatted = departmentsData.map((d: any) => ({
        value: d.id, // unique id for dropdown
        label: d.name, // display name
      }));
      setDepartments(formatted);
      console.log("Departments loaded:", formatted);
    }
  };

  // 🔹 Auto-generate Employee ID
  const generateEmployeeId = async () => {
    try {
      // Fetch all existing employee IDs
      const { data, error } = await supabase
        .from("users")
        .select("employee_id");

      if (error) {
        console.error("Error fetching employee IDs:", error);
        return;
      }

      if (!data || data.length === 0) {
        setValues((s) => ({ ...s, employee_id: "EMP01" }));
        return;
      }

      // Extract numbers and find max
      let maxId = 0;
      data.forEach((user) => {
        if (user.employee_id && user.employee_id.startsWith("EMP")) {
          const numPart = parseInt(user.employee_id.replace("EMP", ""), 10);
          if (!isNaN(numPart) && numPart > maxId) {
            maxId = numPart;
          }
        }
      });

      // Generate next ID
      const nextId = `EMP${String(maxId + 1).padStart(2, "0")}`;
      setValues((s) => ({ ...s, employee_id: nextId }));
    } catch (err) {
      console.error("Error generating ID:", err);
      setValues((s) => ({ ...s, employee_id: "EMP01" })); // Fallback
    }
  };

  // const countries = useMemo(() => countryList().getData(), []);

  useEffect(() => {
    generateEmployeeId();
    fetchDepartments();
  }, []);

  // 🔹 Check if email exists

  const checkEmailExists = async (email: string) => {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("email")
        .eq("is_active", true)
        .eq("email", email);

      if (error) {
        console.error("Error checking email:", error);
        return false;
      }

      // Agar koi row mila to email already exists
      return data && data.length > 0;
    } catch (err) {
      console.error("Unexpected error checking email:", err);
      return false;
    }
  };

  // All countries
  const countries = Country.getAllCountries();

  // 🔹 Auto-fill location from Pincode
  const fetchLocationByPincode = async (pincode: string) => {
    if (!/^\d{6}$/.test(pincode)) return;
    try {
      const res = await fetch(
        `https://api.postalpincode.in/pincode/${pincode}`
      );
      const data = await res.json();
      if (data[0].Status === "Success") {
        const postOffice = data[0].PostOffice[0];
        setValues((s) => ({
          ...s,
          city: postOffice.District,
          state: postOffice.State,
          country: "India",
        }));
      }
    } catch (err) {
      console.error("Pincode lookup failed:", err);
    }
  };

  // 🔹 Validate function
  const validate = async () => {
    const newErrors: Record<string, string> = {};

    if (!String(values.employee_id).trim())
      newErrors.employee_id = "Employee ID is required";

    if (!values.first_name.trim())
      newErrors.first_name = "First name is required";
    else if (!/^[A-Za-z]{2,30}$/.test(values.first_name))
      newErrors.first_name = "First name must be 2-30 letters only";

    if (!values.last_name.trim()) newErrors.last_name = "Last name is required";
    else if (!/^[A-Za-z]{2,30}$/.test(values.last_name))
      newErrors.last_name = "Last name must be 2-30 letters only";

    if (!values.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      newErrors.email = "Enter a valid email";
    } else if (values.email.length > 50) {
      newErrors.email = "Email must be under 50 characters";
    } else if (await checkEmailExists(values.email)) {
      newErrors.email = "Email already exists";
    }

    if (!values.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else {
      try {
        console.log("values", typeof values.phone);

        console.log("sn", values.phone);
        console.log("iso ", values.isoCode);
        const phoneNumber = parsePhoneNumberFromString(
          values.phone,
          values.isoCode?.toUpperCase() as any
        );
        console.log("phone ", phoneNumber);

        if (!phoneNumber || !phoneNumber.isValid()) {
          newErrors.phone = `Enter a valid phone number for ${values.country}`;
        }
      } catch (err) {
        newErrors.phone = `Enter a valid phone number for ${values.country}`;
      }
    }

    if (!values.joining_date)
      newErrors.joining_date = "Joining date is required";
    if (values.password !== confirmPassword) {
      newErrors.confirm_password = "Passwords do not match";
    }
    if (!confirmPassword.trim())
      newErrors.confirm_password = "Confirm password is required";
    if (!values.department || String(values.department).trim() === "") {
      newErrors.department = "Department is required";
    }
    if (!values.position.trim()) newErrors.position = "Position is required";
    if (!values.address.trim()) newErrors.address = "Address is required";
    if (!values.city?.trim()) newErrors.city = "City is required";
    if (!values.state?.trim()) newErrors.state = "State is required";
    if (!values.country?.trim()) newErrors.country = "Country is required";

    if (!values.pincode?.trim()) {
      newErrors.pincode = "Pincode is required";
    } else if (!/^\d{6}$/.test(values.pincode || "")) {
      newErrors.pincode = "Enter a valid 6-digit pincode";
    }

    if (!values.password?.trim()) {
      newErrors.password = "Password is required";
    } else if ((values.password || "").length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 🔹 Handle field change
  const handle = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setValues((s) => ({ ...s, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));

    if (name === "pincode" && value.length === 6) {
      fetchLocationByPincode(value);
    }
  };

  // 🔹 Auto recalc leaves
  const calculateLeaves = async (joiningDate: string) => {
    if (!joiningDate) return;
    const joinMonth = new Date(joiningDate).getMonth() + 1;
    const joinYear = new Date(joiningDate).getFullYear();

    const { data: policyData, error } = await supabase
      .from("leave_policies")
      .select("*")
      .eq("year", joinYear)
      .order("effective_date", { ascending: false })
      .limit(1)
      .single();

    if (error) {
      console.error("Error fetching leave policy:", error);
      return;
    }

    if (policyData) {
      const totalLeaves = policyData.total_leaves || 0;
      const remainingMonths = 12 - joinMonth + 1;
      const allocatedLeaves = Math.round((totalLeaves / 12) * remainingMonths);
      setLeaveAllowed(allocatedLeaves);
      return policyData.policy_id;
    }
  };

  useEffect(() => {
    if (values.joining_date) calculateLeaves(values.joining_date);
  }, [values.joining_date]);

  // 🔹 Submit
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (localSubmitting) return;
    if (!(await validate())) return;

    setLocalSubmitting(true);

    try {
      const payload = {
        employee_id: values.employee_id,
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        password: values.password ? MD5(values.password).toString() : "",
        phone: values.phone,
        country_code: values.country_code,
        address: values.address,
        city: values.city,
        state: values.state,
        country: values.country,
        pincode: values.pincode,
        joining_date: values.joining_date,
        department: values.department,
        position: values.position,
        role: "employee",
        is_active: true,
        leave_allowed: leaveAllowed,
        IsoCode: values.isoCode, // Map isoCode to IsoCode (DB column)
        state_code: values.state_code,
        // profile_image_path: values.profile_image_path // Add if needed
      };

      const { data: employeeData, error: empError } = await supabase
        .from("users")
        .insert([payload])
        .select()
        .single();

      if (empError || !employeeData) {
        console.error("Employee insert error:", empError);
        throw new Error("Failed to create employee record.");
      }

      const employee_id = employeeData.id;
      const joinMonth = new Date(values.joining_date).getMonth() + 1;
      const joinYear = new Date(values.joining_date).getFullYear();

      // Step 2️⃣: Fetch Leave Policy for the joining year
      const { data: policyData, error: policyError } = await supabase
        .from("leave_policies")
        .select("*")
        .eq("year", joinYear)
        .order("effective_date", { ascending: false })
        .limit(1)
        .maybeSingle(); // ✅ safer than .single()

      if (policyError) {
        console.warn("Policy fetch error:", policyError);
      }

      // Step 3️⃣: Handle case when policy not found
      if (!policyData) {
        console.warn(
          `⚠️ No leave policy found for ${joinYear}. Skipping leave allocation.`
        );

        toast.success(
          "Employee created successfully (No leave policy found for this year)"
        );
        onSubmit({ ...values, leave_allowed: 0 }); // leave 0 if no policy
        generateEmployeeId();
        return; // ✅ Stop here (no allocation insert)
      }

      // Step 4️⃣: Calculate Leaves based on policy
      const totalLeaves = policyData.total_leaves || 0;
      const remainingMonths = 12 - joinMonth + 1;
      const allocatedLeaves = Math.round((totalLeaves / 12) * remainingMonths);

      // Step 5️⃣: Insert into leave_allocations
      const { error: leaveError } = await supabase
        .from("leave_allocations")
        .insert([
          {
            employee_id,
            allocated_leaves: allocatedLeaves,
            valid_from_month: joinMonth,
            valid_to_month: 12,
            year: joinYear,
            policy_id: policyData.policy_id,
            created_at: new Date().toISOString(),
            remark: "Auto-allocated leave on joining",
          },
        ]);

      if (leaveError) {
        console.error("Leave allocation insert error:", leaveError);
        toast.success("Employee created, but leave allocation failed!");
      } else {
        toast.success("Employee created successfully with leave allocation!");
      }

      // Step 6️⃣: Trigger parent callback
      onSubmit({ ...values, leave_allowed: allocatedLeaves });
      generateEmployeeId();
    } catch (err) {
      console.error("❌ Error during submission:", err);
      toast.error("Failed to save employee");
    } finally {
      setLocalSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="p-4">
      <div className="row g-3">
        {/* Employee ID */}
        <div className="col-12 col-md-6">
          <label>Employee ID</label>
          <input
            name="employee_id"
            value={values.employee_id}
            onChange={handle}
            className="form-control"
            readOnly
          />
          {errors.employee_id && (
            <small className="text-danger">{errors.employee_id}</small>
          )}
        </div>

        {/* Email */}
        <div className="col-12 col-md-6">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={values.email}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee email address"
            maxLength={50}
          />
          {errors.email && (
            <small className="text-danger">{errors.email}</small>
          )}
        </div>

        {/* First Name */}
        <div className="col-12 col-md-6">
          <label>First Name</label>
          <input
            name="first_name"
            value={values.first_name}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee first name"
            maxLength={30}
          />
          {errors.first_name && (
            <small className="text-danger">{errors.first_name}</small>
          )}
        </div>

        {/* Last Name */}
        <div className="col-12 col-md-6">
          <label>Last Name</label>
          <input
            name="last_name"
            value={values.last_name}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee last name"
            maxLength={30}
          />
          {errors.last_name && (
            <small className="text-danger">{errors.last_name}</small>
          )}
        </div>

        {/* Joining Date */}
        <div className="col-12 col-md-6">
          <label>Joining Date</label>
          <input
            type="date"
            name="joining_date"
            value={values.joining_date}
            onChange={handle}
            placeholder="Select joining date"
            className="form-control"
          />
          {errors.joining_date && (
            <small className="text-danger">{errors.joining_date}</small>
          )}
        </div>

        {/* department */}
        <div className="col-12 col-md-6">
          <label>Department</label>
          <Select
            options={departments}
            className="form-control p-0"
            classNamePrefix="select"
            placeholder="Select department"
            value={
              values.department
                ? departments.find((d) => d.label === values.department) || null
                : null
            }
            onChange={(val) =>
              setValues((prev) => ({
                ...prev,
                department: val?.label || "",
              }))
            }
          />
          {errors.department && (
            <small className="text-danger">{errors.department}</small>
          )}
        </div>

        {/* Position */}
        <div className="col-12 col-md-6">
          <label>Position</label>
          <input
            name="position"
            value={values.position}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee position"
            maxLength={30}
          />
          {errors.position && (
            <small className="text-danger">{errors.position}</small>
          )}
        </div>

        {/* phone */}
        <div className="col-12 col-md-6">
          <label>Phone</label>
          <PhoneInput
            country={
              values.isoCode?.toLowerCase() || "in"
            }
            value={values.country_code + values.phone}
            onChange={(value, countryData: any) => {
              const countryCode = "+" + countryData.dialCode;
              const phoneNumber = value.replace(countryData.dialCode, "");
              const isoCode = countryData.countryCode;

              setValues((prev) => ({
                ...prev,
                country: countryData.name,
                country_code: countryCode,
                phone: phoneNumber,
                isoCode: isoCode?.toUpperCase(),
                state: "",
                state_code: "",
                city: "",
              }));
            }}
            enableSearch
            disableSearchIcon={false}
            inputProps={{
              name: "phone",
              required: true,
              placeholder: "Enter phone number",
              className: "cuscountLib form-control",
            }}
            containerStyle={{ width: "100%" }}
            inputStyle={{ width: "100%" }}
          />
          {errors.phone && (
            <small className="text-danger">{errors.phone}</small>
          )}
        </div>

        {/* Address */}
        <div className="col-12">
          <label>Address</label>
          <textarea
            rows={2}
            name="address"
            value={values.address}
            onChange={handle}
            placeholder="Enter employee address"
            className="form-control"
            maxLength={100}
          />
          {errors.address && (
            <small className="text-danger">{errors.address}</small>
          )}
        </div>

        {/* Country */}
        <div className="col-12 col-md-6">
          <label>Country</label>
          <Select
            options={countries.map((c) => ({
              value: c.isoCode,
              label: c.name,
            }))}
            value={
              values.isoCode
                ? { value: values.isoCode, label: values.country }
                : null
            }
            onChange={(val) => {
              const selectedCountry = countries.find(
                (c) => c.isoCode === val?.value
              );
              setValues((prev) => ({
                ...prev,
                country: val?.label || "",
                country_code: selectedCountry
                  ? `+${selectedCountry.phonecode}`
                  : "",
                isoCode: val?.value || "",
                state: "",
                state_code: "",
                city: "",
              }));
            }}
          />
        </div>

        {/* State */}
        <div className="col-12 col-md-6">
          <label>State</label>
          <Select
            options={
              values.isoCode
                ? State.getStatesOfCountry(values.isoCode).map((s) => ({
                    value: s.isoCode,
                    label: s.name,
                  }))
                : []
            }
            value={
              values.state_code
                ? { value: values.state_code, label: values.state }
                : null
            }
            onChange={(val) =>
              setValues((prev) => ({
                ...prev,
                state: val?.label || "",
                state_code: val?.value || "",
                city: "",
              }))
            }
            isDisabled={!values.isoCode}
          />
        </div>

        {/* City */}
        <div className="col-12 col-md-6">
          <label>City</label>
          <CreatableSelect
            options={
              values.state_code
                ? City.getCitiesOfState(
                    values.isoCode || "",
                    values.state_code
                  ).map((c) => ({ value: c.name, label: c.name }))
                : []
            }
            value={
              values.city ? { value: values.city, label: values.city } : null
            }
            onChange={(val) =>
              setValues((prev) => ({
                ...prev,
                city: val?.label || "",
              }))
            }
            isDisabled={!values.state_code}
          />
          {errors.city && <small className="text-danger">{errors.city}</small>}
        </div>

        {/* Pincode */}
        <div className="col-12 col-md-6">
          <label>Pincode</label>
          <input
            name="pincode"
            value={values.pincode}
            onChange={handle}
            className="form-control"
            placeholder="Enter 6-digit pincode"
            maxLength={6}
          />
          {errors.pincode && (
            <small className="text-danger">{errors.pincode}</small>
          )}
        </div>

        {/* Password */}
        <div className="col-12 col-md-6">
          <label>Password</label>
          <input
            type="password"
            name="password"
            value={values.password}
            placeholder="Enter password"
            onChange={handle}
            className="form-control"
            maxLength={20}
          />
          {errors.password && (
            <small className="text-danger">{errors.password}</small>
          )}
        </div>

        {/* Confirm Password */}
        <div className="col-12 col-md-6">
          <label>Confirm Password</label>
          <input
            type="password"
            name="confirm_password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="form-control"
            maxLength={20}
          />
          {errors.confirm_password && (
            <small className="text-danger">{errors.confirm_password}</small>
          )}
        </div>
      </div>

      {/* Leave Details Section */}
      <div className="mt-4">
        <h5 className="mb-3">Leave Details</h5>
        <div className="row g-3">
          <div className="col-12 col-md-12">
            <label>Leave Allowed (auto-calculated)</label>
            <input
              type="number"
              value={leaveAllowed}
              onChange={(e) => setLeaveAllowed(Number(e.target.value))}
              className="form-control"
              placeholder="Auto-calculated leaves (editable if needed)"
              min={0}
            />
            <small className="text-muted">
              Auto-calculated from joining date × monthly leave setting
            </small>
          </div>
        </div>
      </div>

      {/* Footer Buttons */}
      <div className="modal-footer p-0 mt-4">
        <button type="button" className="btn-secondary-cust" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          disabled={localSubmitting}
          className="btn-primary-cust"
        >
          {localSubmitting ? "Saving..." : "Save Employee"}
        </button>
      </div>
    </form>
  );
};
