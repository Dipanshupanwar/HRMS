import React, { useEffect, useState } from "react";
import { IMAGES } from "../assets/images";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { supabase } from "../supabase/supabaseClient";
import toast from "react-hot-toast";
import {
  fetchProfile,
  updateProfile,
  updateLocalProfile,
} from "../store/profileSlice";

export const EditProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();



  const [departments, setDepartments] = useState<string[]>([]);
  const [deptLoading, setDeptLoading] = useState(true);

  // 🧠 Fetch departments from Supabase
  useEffect(() => {
    const fetchDepartments = async () => {
      const { data, error } = await supabase
        .from("departments")
        .select("name")
        .order("name", { ascending: true });

      if (error) {
        console.error("Error fetching departments:", error);
        toast.error("Failed to load departments");
      } else {
        setDepartments(data.map((d) => d.name));
      }

      setDeptLoading(false);
    };

    fetchDepartments();
  }, []);
  const reduxUserId = useAppSelector((state) => state.auth.user?.id);
  const {
    profile: user,
    loading,
    saving,
  } = useAppSelector((state) => state.profile);
    const [localProfile, setLocalProfile] = useState({ ...user });

  const [uploading, setUploading] = useState(false);

  // Fetch user profile from slice
  useEffect(() => {
    if (reduxUserId) dispatch(fetchProfile(reduxUserId));
  }, [reduxUserId, dispatch]);

  if (loading) return <div>Loading profile...</div>;
  if (!user) return <div>User not found.</div>;

const handleChange = (
  e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
) => {
  const { name, value } = e.target;
  setLocalProfile((prev) => ({ ...prev, [name]: value }));
};

  // Sync local state when user loads
  useEffect(() => {
    if (user) setLocalProfile(user);
  }, [user]);

  const handleSave = () => {
    if (!localProfile.id) return toast.error("User ID missing.");

if (!localProfile.first_name?.trim()) return toast.error("First name is required.");
if (!localProfile.last_name?.trim()) return toast.error("Last name is required.");
if (!localProfile.phone?.trim()) return toast.error("Phone number is required.");
if (localProfile.phone?.length !== 10) return toast.error("Phone number must be 10 digits.");
if (!/^\d+$/.test(localProfile.phone)) return toast.error("Phone must be numeric.");
if (!localProfile.department?.trim()) return toast.error("Department is required.");
if (!localProfile.state?.trim()) return toast.error("State is required.");
if (!localProfile.city?.trim()) return toast.error("City is required.");
if (!localProfile.pincode?.trim()) return toast.error("Pin code is required.");
if (!/^\d+$/.test(localProfile.pincode)) return toast.error("Pin code must be numeric.");
if (!localProfile.address?.trim()) return toast.error("Address is required.");


      dispatch(updateProfile(localProfile as any));
  toast.success("Profile updated successfully!");
  };

  const handleImageUpload = async (file: File) => {
    if (!user) return;
    setUploading(true);

    const fileUrl = URL.createObjectURL(file);
    dispatch(updateLocalProfile({ profile_image_path: fileUrl }));

    const fileExt = file.name.split(".").pop();
const timestamp = Date.now(); // milliseconds since 1970
const fileName = `${user.id}_${timestamp}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("profile_pics")
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      toast.error("Failed to upload image.");
      toast.error("Failed to upload image.");
      setUploading(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from("profile_pics")
      .getPublicUrl(fileName);

    const publicUrl = publicUrlData?.publicUrl;
    if (!publicUrl) {
      toast.error("Could not get public URL.");
      setUploading(false);
      return;
    }

    const { data: updatedUser, error: updateError } = await supabase
      .from("users")
      .update({ profile_image_path: publicUrl })
      .eq("id", user.id)
      .select()
      .single();

    if (updateError) {
      toast.error("Failed to update profile photo.");
    } else {
      dispatch(updateLocalProfile(updatedUser));
      toast.success("Profile photo updated successfully!");
    }

    setUploading(false);
    
  };

  return (
    <>
      <div className="main-heading">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 mb-4">
          <div>
            <h1>Edit Profile Details</h1>
            <p>Edit and review your account information</p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              className="cusMainBTN px-3"
              onClick={() =>{ user.role === "admin" ? navigate("/admin/profile") :navigate("/employee/profile")}}
            >
              <img src={IMAGES.BackArrowIcon} alt="Back Icon" /> &nbsp; Back
            </button>
          </div>
        </div>
      </div>

      <div className="create-company">
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="row">
            {/* Profile Image Section */}
            <div className="col-lg-4">
              <div className="company-add-img" style={{ position: "relative" }}>
                <div className="circle">
                  <img
                    key={user.profile_image_path} // ✅ force re-render jab URL change ho
                    className="profile-pic"
                    id="profile-pic"
                    src={user.profile_image_path || IMAGES.ProfilePicUSER}
                    alt="Profile"
                    onError={(e) => {
                      console.error(
                        "Image failed to load:",
                        user.profile_image_path
                      );
                      e.currentTarget.src = IMAGES.ProfilePicUSER;
                    }}
                  />
                </div>
                <div className="p-image ml-auto">
                  <label htmlFor="profile-upload" className="upload-button">
                    <img
                      src={IMAGES.CameraIcon}
                      alt="Upload"
                      style={{ width: "20px", height: "20px" }}
                    />
                  </label>
                  <input
                    type="file"
                    id="profile-upload"
                    style={{ display: "none" }}
                    accept="image/*"
                    onChange={(e) => {
                      if (!e.target.files?.[0]) return;
                      handleImageUpload(e.target.files[0]);
                    }}
                  />
                </div>
              </div>
              <div className="compnaylogo">
                {uploading ? "Uploading..." : "Profile Img"}
              </div>
            </div>

            {/* Form Section */}
            <div className="col-lg-8">
              <div className="row">
                {/* First Name */}
                <div className="col-md-6">
                  <div className="form-group">
                    <label>First Name</label>
                    <input
                      type="text"
                      name="first_name"
                      className="form-control"
                    value={localProfile.first_name || ""} 
                      onChange={handleChange}
                      maxLength={25}
                    />
                  </div>
                </div>
                {/* Last Name */}
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Last Name</label>
                    <input
                      type="text"
                      name="last_name"
                      className="form-control"
                     value={localProfile.last_name || ""} 
                      onChange={handleChange}
                      maxLength={25}
                    />
                  </div>
                </div>
                {/* Email */}
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="text"
                      name=""
                      className="form-control"
                      value={localProfile.email}
                      disabled
                      maxLength={50}
                    />
                  </div>
                </div>
                {/* Company ID */}
                <div className="col-lg-6">
                  <div className="form-group">
                    <label>Employee ID</label>
                    <input
                      type="type"
                      name=""
                      className="form-control"
                      value={localProfile.employee_id}
                      disabled
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* More fields */}
          <div className="row">
            <div className="col-lg-3">
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="text"
                  name="phone"
                  className="form-control"
                  value={localProfile.phone || ""}
                  onChange={handleChange}
                  maxLength={10}
                />
              </div>
            
            </div>
 <div className="col-lg-3">
      <div className="form-group">
        <label>Department</label>

        {/* ✅ Standard Select Box */}
        <select
          className="form-control"
          value={localProfile.department || ""}
          onChange={(e) =>
            setLocalProfile((prev: any) => ({
              ...prev,
              department: e.target.value,
            }))
          }
          disabled={deptLoading}
        >
          <option value="">
            {deptLoading ? "Loading..." : "Select Department"}
          </option>

          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>
    </div>

            <div className="col-lg-3">
              <div className="form-group">
                <label>Join Date</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="dd-mm-yyyy"
                  value={localProfile.joining_date}
                  disabled
                />
              </div>
            </div>
            <div className="col-lg-3">
              <div className="form-group">
                <label>Role Type</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter Role Type"
                  value={localProfile.role}
                  disabled
                />
              </div>
            </div>
            <div className="col-lg-3">
              <div className="form-group">
                <label>Country</label>
                <input
                  type="text"
                  className="form-control"
                  value="India"
                  disabled
                />
              </div>
            </div>
            <div className="col-lg-3">
              <div className="form-group">
                <label>State</label>
                <input
                  type="text"
                  name="state"
                  className="form-control"
                  value={localProfile.state || ""}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="col-lg-3">
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  className="form-control"
                  value={localProfile.city || ""}
                  onChange={handleChange}
                  maxLength={50}
                />
              </div>
            </div>
            <div className="col-lg-3">
              <div className="form-group">
                <label>Pin Code</label>
                <input
                  type="text"
                  name="pincode"
                  className="form-control"
                  value={localProfile.pincode || ""}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-12">
              <div className="form-group">
                <label>Address</label>
                <textarea
                  className="form-control"
                  name="address"
                  rows={4}
                  value={localProfile.address || ""}
                  onChange={handleChange}
                  maxLength={100}
                />
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-6 col-md-4">
              <div className="form-group">
                <div className="add-btn-part">
                  <button type="button" onClick={handleSave} disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
};
