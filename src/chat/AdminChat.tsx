import React, { useEffect, useState, useRef } from "react";
import { supabase } from "../supabase/supabaseClient";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setMessages, addMessage } from "../store/chatSlice";
import ChatMessageList from "./ChatMessageList";
import ChatInput from "./ChatInput";
import type { Message } from "../store/chatSlice";
import { IMAGES } from "../assets/images";

interface Props {
  support: any;
  getEmployeeName: (id: number) => { id: number; name: string };
  onClose: () => void;
 
}

const AdminChat: React.FC<Props> = ({ support, getEmployeeName, onClose  }) => {
  
  const dispatch = useAppDispatch();
  const chatMessages = useAppSelector(
    (state) => state.chat.messages[support.id] || []
  );
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch messages from Supabase
  useEffect(() => {
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("query_id", support.id)
        .order("created_at", { ascending: true });

      if (data) {
        const formattedMessages = data.map((msg: any) => ({
          ...msg,
          time: new Date(msg.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }));
        dispatch(setMessages({ query_id: support.id, messages: formattedMessages }));
      }
    };
    fetchMessages();
  }, [support.id, dispatch]);

const capitalize = (str: any) =>
  typeof str === "string" && str.length > 0
    ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
    : "";

  // Realtime subscription
useEffect(() => {
  const channel = supabase.channel(`admin_chat_${support.id}`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `query_id=eq.${support.id}`,
      },
      (payload) => {
        const newMsg: Message = {
          ...(payload.new as Message),
          time: new Date(payload.new.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };

        dispatch(addMessage({ query_id: support.id, message: newMsg }));
      }
    )
    .subscribe(); // ✅ No .then() needed

  // ✅ Cleanup
  return () => {
    supabase.removeChannel(channel);
  };
}, [support.id, dispatch]);



  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Send message
  const handleSend = async () => {
    if (!newMessage.trim()) return;

    const tempMessage: Message = {
      id: Date.now(),
      query_id: support.id,
      sender: 0, // ADMIN
      message: newMessage,
      created_at: new Date().toISOString(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    dispatch(addMessage({ query_id: support.id, message: tempMessage }));
    setNewMessage("");

    await supabase.from("messages").insert({
      query_id: support.id,
      sender: 0,
      message: newMessage,
    });
  };

  const truncate = (str: string, n: number) =>
    str.length > n ? str.slice(0, n - 1) + "..." : str;

  return (
 <>
  <div className="modal show d-block custu-modal-popup supportChatCus" tabIndex={-1}>
    <div className="modal-dialog modal-xl modal-dialog-centered">
      <div className="modal-content d-flex flex-column" style={{ height: "80vh" }}>
        {/* ✅ Header with employee info + query details */}
        <div className="modal-header border-bottom pb-3">
          <span>
            <h5>{capitalize(getEmployeeName(support.employee_id))}</h5>
            {support.subject && <p className="mb-1"><strong>Reason:</strong> {capitalize(support.subject)}</p>}
            {support.description && <p className="mb-0 text-break"><strong>Description:</strong> {truncate(capitalize(support.description),94)}</p>}
          </span>
          
          <button
            type="button"
            className="close"
            onClick={onClose}
            aria-label="Close"
          ><img src={IMAGES.CloseButtonIcon} alt="Close Icon" />
        </button>

        </div>

        {/* ✅ Chat body */}
        <div className="modal-body flex-grow-1 overflow-auto" id="style-5">
          <ChatMessageList
            messages={chatMessages}
            currentSender={0} // Admin as current sender
            getEmployeeName={getEmployeeName}
            
            
          />
          <div ref={messagesEndRef} />
        </div>

        {/* ✅ Chat input */}
        <div className="modal-footer border-top d-flex gap-2 flex-nowrap">
 {support.status === "open" ? (
                <ChatInput
                  value={newMessage}
                  onChange={setNewMessage}
                  onSend={handleSend}
                />
              ) : (
                <div className="w-100 text-center p-3 bg-light rounded border">
                  <p className="mb-0 text-muted">
                    <strong>Chat Closed</strong> — You can’t send new messages
                    because this support ticket is marked as{" "}
                    <span className="text-danger">closed</span>.
                  </p>
                </div>
              )}          
        </div>
      </div>
    </div>
  </div>

  {/* Backdrop */}
  <div className="modal-backdrop show"></div>
</>

  );
};

export default AdminChat;
