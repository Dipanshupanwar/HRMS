// src/components/ProtectedRoute.tsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../store/hooks";




const ProtectedRoute: React.FC<{ allowedFor: "admin" | "employee" | "both" }> = ({
  allowedFor,
}) => {
  const { user, type } = useAppSelector((state) => state.auth);

  if (!user) {
    // agar user login nahi hai to login page bhej do
    return <Navigate to="/" replace />;
  }

  if (allowedFor !== "both" && type !== allowedFor) {
    // agar role match nahi hua to unallowed users ko hatao
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
