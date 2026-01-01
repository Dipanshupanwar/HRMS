import * as React from "react";
import { Pencil, Trash2, Eye, DollarSign,Key } from "lucide-react";
import type { Employee } from "../types";


interface Props {
  data: Employee[];
  onView: (emp: Employee) => void;
  onEdit: (emp: Employee) => void;
  onDelete: (emp: Employee) => void;
  onSetSalary: (emp: Employee) => void;
  onResetPass: (emp: Employee) => void;// ✅ new prop
}

const EmployeeTable: React.FC<Props> = ({ data, onView, onEdit, onDelete, onSetSalary,onResetPass }) => {
  return (
    <div className="overflow-x-auto bg-white rounded-2xl shadow-sm">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-gray-50 text-left">
            <th className="p-4">Name</th>
            <th className="p-4">Email</th>
            <th className="p-4">Employee ID</th>
            <th className="p-4">Department</th>
            <th className="p-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={5} className="p-6 text-center text-gray-500">
                No employees found.
              </td>
            </tr>
          )}
          {data.map((emp) => (
            <tr key={emp.id} className="border-t">
              <td className="p-4 font-medium">{emp.first_name}</td>
              <td className="p-4 text-gray-600">{emp.email}</td>
              <td className="p-4">{emp.employee_id}</td>
              <td className="p-4">{emp.department}</td>
              <td className="p-4">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => onView(emp)}
                    title="View"
                    className="p-2 rounded-lg hover:bg-gray-100"
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    onClick={() => onEdit(emp)}
                    title="Edit"
                    className="p-2 rounded-lg hover:bg-gray-100"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    onClick={() => onSetSalary(emp)} // ✅ Salary button
                    title="Set Salary"
                    className="p-2 rounded-lg hover:bg-green-50 text-green-600"
                  >
                    <DollarSign size={18} />
                  </button>
                  <button
                    onClick={() => onDelete(emp)}
                    title="Delete"
                    className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                  >
                    <Trash2 size={18} />
                  </button>
                   <button
                    onClick={() => onResetPass(emp)}
                    title="Reset Employee Password"
                    className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                  >
                   <Key size={18} /> Reset Pass
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EmployeeTable;
