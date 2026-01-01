import { useEffect } from "react";
import { supabase } from "../supabase/supabaseClient";
import { toast } from "react-hot-toast";

export function NotificationsListener({ employeeId }: { employeeId: number }) {
  useEffect(() => {
    if (!employeeId) return;

    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `employee_id=eq.${employeeId}`,
        },
        (payload) => {
          const notification = payload.new;
          toast.success(`${notification.title}: ${notification.message}`);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeId]);

  return null;
}
