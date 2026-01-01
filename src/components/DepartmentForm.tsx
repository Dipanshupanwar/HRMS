import React, { useEffect, useState } from "react";
import { supabase } from "../supabase/supabaseClient";
import toast from "react-hot-toast";
import { IMAGES } from "../assets/images";
import Modals from "./Modals";
interface Department {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

const DepartmentForm: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteDeptId, setDeleteDeptId] = useState<number | null>(null);

  console.log("this is deleted", deleteDeptId);

  // Fetch all departments
  const fetchDepartments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("departments")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      toast.error("Failed to load departments");
      console.error(error);
    } else {
      setDepartments(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  // Add new department
  const handleAddDepartment = async () => {
    if (!name.trim()) {
      toast.error("Department name is required");
      return;
    }

    const { error } = await supabase
      .from("departments")
      .insert([{ name, description }]);

    if (error) {
      toast.error("Failed to add department");
      console.error(error);
    } else {
      toast.success("Department added successfully!");
      setName("");
      setDescription("");
      fetchDepartments();
    }
  };



  return (
    <div className="department-section">
      {/* Add Form */}
      <div className="formPayout mb-4">
        <div className="form-group">
          <label>Department Name</label>
          <input
            type="text"
            className="form-control"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter department name..."
            maxLength={25}
          />
        </div>
        <div className="form-group">
          <label>Description (optional)</label>
          <textarea
            className="form-control"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter Short description..."
            maxLength={100}
          ></textarea>
        </div>
        <button onClick={handleAddDepartment} className="cusMainBTN w-100">
          Add Department
        </button>
      </div>

      {/* Department List */}
      <div className="department-list tableMain">
        <h5>Existing Departments</h5>
        {loading ? (
          <p>Loading...</p>
        ) : departments.length === 0 ? (
          <p>No departments added yet.</p>
        ) : (
          <div className="table-responsive rounded attendTable mb-4">
            <table className=" table table-bordered mb-0 table-sm text-center employeeTble">
              <thead className="bg-teal table-light text-white">
                <tr>
                  <th>Sr. No.</th>
                  <th>Department</th>
                  <th>Description</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d, i) => (
                  <tr
                    key={d.id}
                    className={i % 2 === 0 ? "bg-white" : "table-light"}
                  >
                    <td>{i + 1}</td>
                    <td>{d.name}</td>
                    <td>{d.description || "—"}</td>
                    <td>{new Date(d.created_at).toLocaleDateString()}</td>
                    <td>
                      <button
                        className="border-0 bg-transparent"
                        onClick={() => {
                          setDeleteDeptId(d.id);
                          setShowDeleteModal(true);
                        }}
                      >
                        <img src={IMAGES.DeleteDetailsIcon} alt="Delete" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modals
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Confirm Delete"
      >
        <div className="p-3 ">
          <img
            src={IMAGES.DeleteIcon}
            alt=""
            className="text-center m-auto d-flex mb-4 pt-3"
          />
          <p className="text-center mb-3">
            Are you sure you want to delete this document?
          </p>{" "}
          <div className="modal-footer d-flex align-items-center justify-content-center flex-nowrap">
            <button
              className="btn-secondary-cust w-100"
              onClick={() => setShowDeleteModal(false)}
            >
              Cancel
            </button>
            <button
              className="btn-delete-cust w-100"
              onClick={async () => {
                if (!deleteDeptId) return;
                setLoading(true);
                try {
                  console.log("try", deleteDeptId);
                  const { error } = await supabase
                    .from("departments")
                    .delete()
                    .eq("id", deleteDeptId);

                  if (error) throw error;

                  setDepartments((prev) =>
                    prev.filter((d) => d.id !== deleteDeptId)
                  );
                  toast.success("Document deleted successfully!");
                } catch (err) {
                  console.error(err);
                  toast.error("Failed to delete document!");
                } finally {
                  setLoading(false);
                  setShowDeleteModal(false);
                  setDeleteDeptId(null);
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </Modals>
    </div>
  );
};

export default DepartmentForm;
