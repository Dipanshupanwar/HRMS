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

const EmployeeChat: React.FC<Props> = ({
  support,
  getEmployeeName,
  onClose,
}) => {
  const dispatch = useAppDispatch();
const chatMessages = useAppSelector(
  (state) => state.chat.messages[support.id] ?? []
);


  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch messages
  useEffect(() => {
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("query_id", support.id)
        .order("created_at", { ascending: true });

      if (data) {
        const formatted = data.map((msg: any) => ({
          ...msg,
          time: new Date(msg.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }));
        dispatch(setMessages({ query_id: support.id, messages: formatted }));
      }
    };
    fetchMessages();
  }, [support.id, dispatch]);

  // Realtime subscription
useEffect(() => {
  const channel = supabase
    .channel(`employee_chat_${support.id}`, {
      config: { broadcast: { self: false } },
    })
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
          ...(payload.new as Message), // ✅ type assertion to avoid TS error
          time: new Date(payload.new.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        dispatch(addMessage({ query_id: support.id, message: newMsg }));
      }
    );

  // ✅ subscribe without callback
  channel.subscribe();



  // ✅ cleanup function
  return () => {
    supabase.removeChannel(channel);
  };
}, [support.id, dispatch]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    const tempMessage: Message = {
      id: Date.now(),
      query_id: support.id,
      sender: support.employee_id,
      message: newMessage,
      created_at: new Date().toISOString(),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    dispatch(addMessage({ query_id: support.id, message: tempMessage }));
    setNewMessage("");

    await supabase.from("messages").insert({
      query_id: support.id,
      sender: support.employee_id,
      message: newMessage,
    });
  };

  return (
    <>
      <div
        className="modal show d-block custu-modal-popup supportChatCus"
        tabIndex={-1}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered">
          <div
            className="modal-content d-flex flex-column"
            style={{ height: "80vh" }}
          >
            <div className="modal-header border-bottom pb-3">
              <span>
                <h5>Admin</h5>
                {support.subject && (
                  <p className="mb-1">
                    <strong>Reason:</strong> {support.subject}
                  </p>
                )}
                {support.description && (
                  <p className="mb-0  text-break">
                    <strong>Description:</strong> {support.description  }
                  </p>
                )}
              </span>
              <button
                type="button"
                className="close"
                onClick={onClose}
                aria-label="Close"
              >
                <img src={IMAGES.CloseButtonIcon} alt="Close Icon" />
              </button>
            </div>

            <div className="modal-body flex-grow-1 overflow-auto">
              <ChatMessageList
                messages={chatMessages}
                currentSender={support.employee_id}
                getEmployeeName={getEmployeeName}
              />
              <div ref={messagesEndRef} />
            </div>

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
      <div className="modal-backdrop show"></div>
    </>
  );
};

export default EmployeeChat;
