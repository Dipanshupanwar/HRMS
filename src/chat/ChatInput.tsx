

const ChatInput = ({ value, onChange, onSend }: any) => {
  const handleSend = () => {
    if (!value.trim()) return;

    // Get current time dynamically
    const now = new Date();
    const time = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Send both message and time
    onSend({ text: value, time });

    onChange(""); // clear input
  };

  return (
    <> 
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="form-control flex-grow-1"
          placeholder="Type your message..."
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button
          // className={`btn ${value.trim() ? "btn-success" : "btn-secondary"} px-4`}
          className={` ${value.trim() ? "btn-primary-cust" : "btn-secondary dissebleCuspaye"} px-4`}
          onClick={handleSend}
          disabled={!value.trim()}
        >
          Send
        </button>
    </>
  );
};

export default ChatInput;
