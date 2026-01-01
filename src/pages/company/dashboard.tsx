import React, { useEffect, useState } from "react";
import { Sidebar } from "../../components/Sidebar";
import { HeaderView } from "../../components/header";
import { Outlet } from "react-router-dom";
import { fetchEmployees } from "../../store/employeesSlice";
import { useAppDispatch } from "../../store/hooks";
import { supabase } from "../../supabase/supabaseClient";


const Dashboard: React.FC = () => {
  const dispatch = useAppDispatch();
  const [togglebody, setToggleBody] = useState(false);

  useEffect(() => {
    dispatch(fetchEmployees());
  }, [dispatch]);



  return (
    <div className={togglebody ? "mainBody sortingMain" : "mainBody maindrowerRes"}>      
      <Sidebar />
      <div className="wapper">
        <HeaderView showBody={togglebody} setShowBody={setToggleBody} />
        <div className="main-container">
          <Outlet />
        </div>        
      </div>
    </div>
  );
};
export default Dashboard;


// ✅ Function to get employee_id by user_id
  export async function getEmployeeIdByUserId(userId: number) {
  const { data, error } = await supabase
    .from("users")
    .select("id, employee_id")
    .eq("id", userId)
    .single(); // agar 1-1 mapping hai

  if (error) {
    console.error("Error fetching employee_id", error.message);
    return null;
  }

  return data?.employee_id || null;
}


