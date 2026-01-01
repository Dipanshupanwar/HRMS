import React, { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { IMAGES } from "../../assets/images";
import {
  markNotificationRead,
  deleteNotifications, // ✅ multiple delete
  deleteNotification, // ✅ single delete
} from "../../store/notificationsSlice";

export const NotificationPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { items: notifications } = useAppSelector((state) => state.notifications);
  const { items: users } = useAppSelector((state) => state.employees);

  const [selected, setSelected] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // ✅ Get employee full name by ID
  const getUserName = (id: number) => {
    const user = users.find((u) => u.id === id);
    return user ? `${user.first_name} ${user.last_name}` : "Unknown User";
  };

  // ✅ Format notification timestamp
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ✅ Toggle individual selection
  const toggleSelect = (id: number) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((sid) => sid !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  // ✅ Select all toggle
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelected([]);
      setSelectAll(false);
    } else {
      setSelected(notifications.map((n) => n.id));
      setSelectAll(true);
    }
  };

  // ✅ Bulk delete
  const handleBulkDelete = () => {
    if (selected.length > 0) {
      dispatch(deleteNotifications(selected));
      setSelected([]);
      setSelectAll(false);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="main-heading">
        <div className="row">
          <div className="col-lg-12">
            <h1>Notifications</h1>
            <p>View and manage your notifications</p>
          </div>
        </div>
      </div>

      {/* Notification Section */}
      <div className="notifica-page">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="d-flex align-items-center gap-2">
            <input
              type="checkbox"
              id="customcheck-all"
              checked={selectAll}
              onChange={toggleSelectAll}
            />
            <label htmlFor="customcheck-all" className="mb-0">
              Select All
            </label>
          </div>

          <div className="d-flex gap-2">
            {/* <input
              type="search"
              placeholder="Search..."
              className="form-control input-search-box"
              style={{ maxWidth: "250px" }}
            /> */}
            {selected.length > 0 && (
              <button
                className="btn btn-danger btn-sm"
                onClick={handleBulkDelete}
              >
                Delete Selected ({selected.length})
              </button>
            )}
          </div>
        </div>

        {/* Today Notifications */}
        <h2 className="mb-3">Today</h2>
        <ul className="listing-notifica">
          {notifications.length === 0 ? (
            <p className="text-center text-muted">No notifications available</p>
          ) : (
            notifications.map((n) => (
              <li key={n.id} className="mb-2">
                <div className="d-flex justify-content-between align-items-center noti-card">
                  {/* Notification Content */}
                  <div
                    className="d-flex align-items-center flex-grow-1"
                    style={{ cursor: "pointer" }}
                    onClick={() => dispatch(markNotificationRead(n.id))}
                  >
                    <div className="check-box-part me-2">
                      <input
                        type="checkbox"
                        id={`check-${n.id}`}
                        checked={selected.includes(n.id)}
                        onChange={() => toggleSelect(n.id)}
                        onClick={(e) => e.stopPropagation()} // prevent mark as read when clicking checkbox
                      />
                    </div>
                    <div className="noti-80">
                      <h6
                        className={
                          n.status === "unread" ? "fw-bold mb-1" : "mb-1"
                        }
                      >
                        {getUserName(n.employee_id)}{" "}
                        <span className="fw-normal">{n.message}</span>
                      </h6>
                      <p className="mb-1 text-muted">{n.title}</p>
                      <p className="text-secondary">
                        {formatDate(n.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Single Delete Button */}
                  <div className="noti-20">
                    <button
                      onClick={() => dispatch(deleteNotification(n.id))}
                      className="btn btn-link p-0"
                    >
                      <img src={IMAGES.DeleteDetailsIcon} alt="Delete" />
                    </button>
                  </div>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </>
  );
};
