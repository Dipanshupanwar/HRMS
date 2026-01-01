import React from "react";

interface ChatMessageListProps {
  messages: {
    id: number;
    sender: number;
    message: string;
    time: string;
    avatar?: string; // ✅ optional profile image
  }[];
  currentSender: number;
  getEmployeeName: (id: number) => { id: number; name: string };
  avatar?:string
  
}

const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  currentSender,
  getEmployeeName,
  avatar
}) => {
  return (
    <div className="d-flex flex-column gap-3">
      
      
      {
      messages.map((msg) => {
        const isCurrentUser = msg.sender === currentSender;

 const emp = getEmployeeName(msg.sender);
const employeeName = emp?.name || "User";
const firstName = employeeName.split(" ")[0];
const initials = firstName[0]?.toUpperCase() || "U";




        return (
          <div
            key={msg.id}
            className={`d-flex ${isCurrentUser ? "justify-content-end" : "justify-content-start"}`}
          >
            {/* ✅ Avatar / Initials (Only for others) */}
            {!isCurrentUser && (
              <div className="me-2">
                {avatar ? (
                  
                  <img
                    src={msg.avatar}
                    alt={firstName}
                    className="rounded-circle object-fit-cover"
                    style={{
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center"
                    style={{
                      width: 40,
                      height: 40,
                      fontSize: 14,
                      flexShrink: 0,
                    }}
                  >
                    {initials}
                  </div>
                )}
              </div>
            )}

            {/* ✅ Message bubble */}
            <div
              style={{
                maxWidth: "70%",
                whiteSpace: "pre-wrap",
                wordWrap: "break-word",
                overflowWrap: "anywhere",
                borderTopRightRadius: isCurrentUser ? "0.3rem" : "1rem",
                borderTopLeftRadius: isCurrentUser ? "1rem" : "0.3rem",
              }}
            >
              {/* Sender name (only for others) */}
              {!isCurrentUser && (
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: "bold",
                    marginBottom: "4px",
                    opacity: 0.7,
                  }}
                >
                  {firstName}
                </div>
              )}

              {/* Message Content */}
              <div
                className={`p-3 rounded-3 shadow-sm ${
                  isCurrentUser ? "bg-success text-white" : "bg-light text-dark"
                }`}
              >
                {msg.message}
              </div>

              {/* Timestamp */}
              <div
                style={{
                  fontSize: "0.7rem",
                  marginTop: "4px",
                  opacity: 0.6,
                  textAlign: isCurrentUser ? "right" : "left",
                }}
              >
                {msg.time}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ChatMessageList;
