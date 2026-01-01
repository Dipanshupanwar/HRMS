import React, { useEffect, useState } from "react";
import { Sidebar } from "../../components/employees_component/Sidebar";
import { HeaderView } from "../../components/header";
import { Outlet } from "react-router-dom";
import { fetchEmployees } from "../../store/employeesSlice";
import { useAppDispatch } from "../../store/hooks";

const EmployeeDashboard: React.FC = () => {
  const dispatch = useAppDispatch();
  const [togglebody, setToggleBody] = useState(false);

  useEffect(() => {
    dispatch(fetchEmployees());
  }, [dispatch]);

  return (
    <div className={togglebody ? "mainBody sortingMain" : "mainBody"}>      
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

export default EmployeeDashboard;