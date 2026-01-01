import React, { useEffect, useState } from "react";
import { IMAGES } from "../assets/images";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../store"; // adjust path to your store
import { supabase } from "../supabase/supabaseClient";
import type { Employee } from "../types";

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const reduxUser = useSelector((state: RootState) => state.auth.user);
  const userId = reduxUser?.id;

  const [user, setUser] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    const fetchUserDetails = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single(); // fetch single user

      if (error) {
        console.error("Error fetching user:", error.message);
        setUser(null);
      } else {
        setUser(data);
        console.log("my data" ,data)
      }
      setLoading(false);
    };

    fetchUserDetails();
  }, [userId]);

  if (loading) return <div>Loading profile...</div>;
  if (!user) return <div>User not found.</div>;

  return (
   <>
            <div className="main-heading">
                <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 mb-4">
                    <div>
                    <h1>Profile Details</h1>
                    <p>Overview of your account details</p>
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                    <button className="cusMainBTN px-3" onClick={()=> {
                      if (user.role == "admin"){navigate("/admin/edit-profile")}else {navigate("/employee/edit-profile")}}}>
                        <img src={IMAGES.EditIcon} alt="Edit Icon" /> &nbsp; Edit Profile
                    </button>
                    </div>
                </div>
            </div>

            <div className="create-company">
                <form>
                  <div className="row">                  
                    <div className="col-lg-4">
                      <div className="company-add-img">
                        <div className="circle">
                           <img className="profile-pic" id="profile-pic" src={user.profile_image_path || IMAGES.ProfilePicUSER}/>
                         </div>
                      </div>              
                      <div className="compnaylogo">Profile Img</div>
                    </div>
                    <div className="col-lg-8">                    
                      <div className="row">
                        <div className="col-md-6">         
                          <div className="form-group">  
                            <label>First Name</label>   
                            <input type="text" name="" className="form-control" value={user.first_name} disabled />
                          </div>
                        </div> 
                        <div className="col-md-6">  
                          <div className="form-group">  
                            <label>Last Name</label>   
                            <input type="text" name="" className="form-control" value={user.last_name} disabled />
                          </div>
                        </div>  
                        <div className="col-md-6">
                          <div className="form-group">  
                            <label>Email</label>   
                            <input type="text" name="" className="form-control" value={user.email} disabled />
                          </div>
                        </div>
                        <div className="col-lg-6">
                         <div className="form-group">
                          <label>Employee ID</label>   
                          <input type="type" name="" className="form-control" value={user.employee_id} disabled />
                         </div>
                        </div>
                      </div> 
                    </div>
                  </div> 
                  <div className="row">
                    <div className="col-lg-3">
                      <div className="form-group">
                        <label>Phone</label> 
                        <input type="text" className="form-control" placeholder="Content Number" value={user.phone} disabled />
                      </div>
                    </div>
                    {/* <div className="col-lg-4">
                      <div className="form-group">
                        <label>Emergency  Content Number</label> 
                        <input type="text" className="form-control" placeholder="Content Number" value="9876543211" disabled />
                      </div>
                    </div>
                    <div className="col-lg-4">
                      <div className="form-group">
                        <label>Gender</label>  
                        <input type="text" className="form-control"  value="Male" disabled />                         
                      </div>
                    </div> 
                  </div> 
                  <div className="row">            
                    <div className="col-lg-3">
                      <div className="form-group">
                        <label>Reporting Manager</label>  
                        <input type="text" className="form-control" placeholder="Enter Reporting Manager" value="Ajay Thakur" disabled />                         
                      </div>
                    </div> */}
                    <div className="col-lg-3">
                      <div className="form-group">
                        <label>Department</label>  
                        <input type="text" className="form-control" value={user.department} disabled />
                      </div>
                    </div>
                    <div className="col-lg-3">
                      <div className="form-group">
                        <label>Join Date</label> 
                        <input type="text" className="form-control" placeholder="dd-mm-yyyy" value={user.joining_date} disabled />
                      </div>
                    </div>                    
                    <div className="col-lg-3">
                      <div className="form-group">
                        <label>Role Type</label>  
                        <input type="text" className="form-control" placeholder="Enter Role Type" value={user.role} disabled /> 
                      </div>
                    </div>  
                  </div> 
                  <div className="row">
                    <div className="col-lg-3">
                        <div className="form-group">
                            <label>Country</label>
                            <input type="text" className="form-control" placeholder="Enter Country" value="India" disabled /> 
                        </div>
                    </div>
                    <div className="col-lg-3">
                     <div className="form-group">
                      <label>State</label>
                      <input type="text" className="form-control" placeholder="Enter State" value={user.state} disabled />                       
                      </div>
                    </div>
                    <div className="col-lg-3">
                     <div className="form-group">
                      <label>City</label>
                      <input type="text" className="form-control" placeholder="Enter State" value={user.city} disabled />                      
                      </div>
                    </div>
                    <div className="col-lg-3">
                     <div className="form-group">
                      <label>Pin Code</label>
                      <input type="text" name="" className="form-control" disabled value={user.pincode}/>
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-lg-12">
                      <div className="form-group">  
                        <label>Address</label>   
                        <textarea className="form-control" placeholder="Enter your address" value={user.address} rows={4} disabled></textarea>
                      </div> 
                    </div>
                  </div>
                </form>
              </div>
        </>
  );
};
