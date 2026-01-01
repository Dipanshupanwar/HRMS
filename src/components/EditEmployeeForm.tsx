import React, { useState, useEffect } from "react";
import type { Employee, NewEmployee } from "../types/employee";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import Select from "react-select";
import toast from "react-hot-toast";
import { supabase } from "../supabase/supabaseClient";
import { Country, State, City } from "country-state-city";
import CreatableSelect from "react-select/creatable";
import parsePhoneNumberFromString from "libphonenumber-js";

type Props = {
  initial?: Partial<Employee>;
  onSubmit: (values: NewEmployee) => void;

  onClose?: () => void;
  currentUserId?: number;
};

const empty: NewEmployee = {
  employee_id: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  address: "",
  joining_date: "",
  department: "Engineering",
  position: "",
  password: "",
  city: "",
  state: "",
  pincode: "",
  profile_image_path: "",
};

export const EditEmployeeForm: React.FC<Props> = ({
  initial,
  onSubmit,

  onClose,
  currentUserId,
}) => {
  const [values, setValues] = useState<NewEmployee & { IsoCode?: string; countrys?: string; state_code?: string; city_code?: string; }>({ 
    ...empty, 
    ...initial,
    IsoCode: initial?.isoCode || "IN", // Ensure IsoCode is set
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [departments, setDepartments] = useState<
    { value: number; label: string }[]
  >([]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isValid = await validate();
    if (!isValid) return;

    try {
      setIsSubmitting(true);
      await onSubmit(values);
      toast.success("Employee updated successfully!");
      if (onClose) onClose();
    } catch (err) {
      toast.error("Failed to save changes!");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchDepartments = async () => {
    const { data, error } = await supabase
      .from("departments")
      .select("id, name");
    if (error) {
      toast.error("Failed to load departments");
      return;
    }
    if (data) {
      setDepartments(data.map((d) => ({ value: d.id, label: d.name })));
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handle = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = async () => {
    const newErrors: Record<string, string> = {};
    if (!values.first_name.trim())
      newErrors.first_name = "First name is required";
    if (!values.last_name.trim()) newErrors.last_name = "Last name is required";

    if (!values.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      newErrors.email = "Enter a valid email";
    } else {
      setCheckingEmail(true);
      const { data: existingUser } = await supabase
        .from("users")
        .select("id")
        .eq("is_active" , true)
        .eq("email", values.email)
        .single();
      setCheckingEmail(false);
      if (existingUser && existingUser.id !== currentUserId)
        newErrors.email = "Email already exists!";
    }

if (!values.phone.trim()) {
  newErrors.phone = "Phone number is required";
} else {
  try {

    console.log("values", typeof(values.phone));

    console.log("sn", values.phone)
    console.log("iso " , values.IsoCode)
    const phoneNumber = parsePhoneNumberFromString(values.phone, (values.IsoCode?.toUpperCase() as any));
    console.log("phone ", phoneNumber)
    

    if (!phoneNumber || !phoneNumber.isValid()) {
      newErrors.phone = `Enter a valid phone number for ${values.countrys}`;
    }
  } catch (err) {
    newErrors.phone = `Enter a valid phone number for ${values.country}`;
  }
}

    if (!values.joining_date)
      newErrors.joining_date = "Joining date is required";
    if (!values.department) newErrors.department = "Department is required";
    if (!values.position.trim()) newErrors.position = "Position is required";
    if (!values.address.trim()) newErrors.address = "Address is required";
    if (!(values.city || "").trim()) newErrors.city = "City is required";
    if (!(values.state || "").trim()) newErrors.state = "State is required";
    if (!(values.pincode || "").trim()) newErrors.pincode = "Pincode is required";
    else if (!/^\d{6}$/.test(values.pincode || ""))
      newErrors.pincode = "Enter valid 6-digit pincode";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // const submit = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   const isValid = await validate();
  //   if (!isValid) return;
  //   onSubmit(values);
  //   toast.success("Employee updated successfully!");
  // };

  return (
    <form onSubmit={submit} className="p-4">
      <div className="row g-3">
        {/* Employee ID */}
        <div className="col-md-6">
          <label>Employee ID</label>
          <input
            name="employee_id"
            value={values.employee_id}
            onChange={handle}
            className="form-control"
            disabled
          />
        </div>

        {/* Email */}
        <div className="col-md-6">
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
          {checkingEmail && (
            <small className="text-muted">Checking email...</small>
          )}
          {errors.email && (
            <small className="text-danger">{errors.email}</small>
          )}
        </div>

        {/* First / Last Name */}
        <div className="col-md-6">
          <label>First Name</label>
          <input
            name="first_name"
            value={values.first_name}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee first name"
            maxLength={25}
          />
          {errors.first_name && (
            <small className="text-danger">{errors.first_name}</small>
          )}
        </div>

        <div className="col-md-6">
          <label>Last Name</label>
          <input
            name="last_name"
            value={values.last_name}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee last name"
            maxLength={25}
          />
          {errors.last_name && (
            <small className="text-danger">{errors.last_name}</small>
          )}
        </div>

        {/* Joining Date */}
        <div className="col-md-6">
          <label>Joining Date</label>
          <input
            type="date"
            name="joining_date"
            value={values.joining_date}
            onChange={handle}
            className="form-control"
            placeholder="Select joining date"
          />
          {errors.joining_date && (
            <small className="text-danger">{errors.joining_date}</small>
          )}
        </div>

        {/* Department */}
        <div className="col-md-6">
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
        <div className="col-md-6">
          <label>Position</label>
          <input
            name="position"
            value={values.position}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee position"
            maxLength={20}
          />
          {errors.position && (
            <small className="text-danger">{errors.position}</small>
          )}
        </div>

           {/* 📞 Phone (with country flag + code auto) */}
<div className="col-12 col-md-6">
  <label>Phone</label>
  <PhoneInput
    country={values.IsoCode?.toLowerCase() || "in"}
    value={values.country_code + values.phone}
    onChange={(value, countryData: any) => {
      const countryCode = "+" + countryData.dialCode;
      const phoneNumber = value.replace(countryData.dialCode, "");
      const IsoCode = countryData.countryCode

      console.log("country", countryData);
      console.log("line 55", value);

      setValues((prev) => ({
        ...prev,
        country: countryData.name, // Fix: use 'country', not 'countrys'
        country_code: countryCode,
        phone: phoneNumber,
        IsoCode: IsoCode?.toUpperCase(), // Fix: Uppercase
        state: "", // Fix: Reset state
        state_code: "",
        city: "", // Fix: Reset city
        city_code: "",
      }));
    }}
    enableSearch
    disableSearchIcon={false}
    inputProps={{
      name: "phone",
      required: true,
      placeholder: "Enter phone number",
      className:"cuscountLib form-control"
    }}
    containerStyle={{ width: "100%" }}
    inputStyle={{ width: "100%" }}
  />
  {errors.phone && <small className="text-danger">{errors.phone}</small>}
</div>
        {/* Country */}
        <div className="col-12 col-md-6">
          <label>Country</label>
          <Select
            options={Country.getAllCountries().map((c) => ({
              value: c.isoCode,
              label: c.name,
            }))}
            className="form-control p-0"
            classNamePrefix="select"
            placeholder="Select country"
            value={
              values.IsoCode
                ? { value: values.IsoCode, label: values.country }
                : null
            }
            onChange={(val) => {
              const selectedCountry = Country.getAllCountries().find(
                (c) => c.isoCode === val?.value
              );
              setValues((prev) => ({
                ...prev,
                country: val?.label || "",
                country_code: selectedCountry ? `+${selectedCountry.phonecode}` : "",
                IsoCode: val?.value || "",
                phone: "", // Fix: Clear phone number
                state: "",
                state_code: "",
                city: "",
                city_code: "",
              }));
            }}
          />
          {errors.country && (
            <small className="text-danger">{errors.country}</small>
          )}
        </div>

        {/* State */}
        <div className="col-12 col-md-6">
          <label>State</label>
          <Select
            options={
              values.IsoCode
                ? State.getStatesOfCountry(values.IsoCode).map((s) => ({
                    value: s.isoCode,
                    label: s.name,
                  }))
                : []
            }
            className="form-control p-0"
            classNamePrefix="select"
            placeholder={
              values.IsoCode ? "Select state..." : "Select country first"
            }
            value={
              values.state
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
            isDisabled={!values.IsoCode}
          />
          {errors.state && (
            <small className="text-danger">{errors.state}</small>
          )}
        </div>

        {/* City */}
        <div className="col-12 col-md-6">
          <label>City</label>
          <CreatableSelect
            options={City.getCitiesOfState(
              values.IsoCode || "",
              values.state_code || ""
            ).map((c) => ({
              value: c.name,
              label: c.name,
            }))}
            className="form-control p-0"
            classNamePrefix="select"
            value={
              values.city ? { value: values.city, label: values.city } : null
            }
           onChange={(val) =>
  setValues((prev) => ({
    ...prev,
    city: val?.label || "",
    city_code: val?.value || "", // store code for backend
  }))
}
          
            placeholder="Select city..."
            isClearable
          />
          {errors.city && <small className="text-danger">{errors.city}</small>}
        </div>

        {/* Pincode */}
        <div className="col-md-6">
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

        {/* Address */}
        <div className="col-12">
          <label>Address</label>
          <textarea
            rows={2}
            name="address"
            value={values.address}
            onChange={handle}
            className="form-control"
            placeholder="Enter employee address"
            maxLength={50}
          />
          {errors.address && (
            <small className="text-danger">{errors.address}</small>
          )}
        </div>
      </div>

      {/* Footer Buttons */}
      <div className="p-0 modal-footer">
        <button type="button" className="btn-secondary-cust" onClick={onClose}>
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || checkingEmail}
          className="btn-primary-cust"
        >
          {isSubmitting ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
};
