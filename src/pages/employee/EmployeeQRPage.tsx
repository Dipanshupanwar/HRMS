import React, { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useSelector } from "react-redux";
import type { RootState } from "../../store";
import { supabase } from "../../supabase/supabaseClient";

const EmployeeQRPage: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const { profile } = useSelector((state: RootState) => state.profile);

  const [qrValue, setQrValue] = useState<string>("");
  const [countdown, setCountdown] = useState<number>(50);


    const truncate = (str: string, len: number) =>
  str.length > len ? str.substring(0, len) + "..." : str;

  const capitalize = (str?: string | null) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";


  // ✅ QR Generate & Save in Supabase
  const generateQR = async () => {
    const random4Digit = Math.floor(1000 + Math.random() * 9000); // 4 digit code
    const newQR = `EMP_${random4Digit}`;

    setQrValue(newQR);
    setCountdown(50);

    if (user?.id) {
      const { error } = await supabase
        .from("users")
        .update({ qr_key: newQR })
        .eq("id", user.id);

      if (error) {
        console.error("❌ Error updating QR:", error.message);
      }
    }
  };

  // ✅ Generate QR on Mount + every 50 sec
  useEffect(() => {
    generateQR();

    const interval = setInterval(generateQR, 50000); // 50 sec
    return () => clearInterval(interval);
  }, [user?.id]);

  // ✅ Countdown Timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  return (
    <>
    <div className="flex-column qrBgBoxcus">
      <h2 className="mb-3">
        {truncate(capitalize(profile?.first_name ),20)|| "Employee"}, your attendance QR
      </h2>

      {qrValue && (
        <QRCodeCanvas
          value={qrValue}
          size={250}
          bgColor="#ffffff"
          fgColor="#000000"
          includeMargin={true}
        />
      )}

      <p className="mt-3 text-muted">
        Refreshing in <strong>{countdown}s</strong>
      </p>
    </div>
    </>
  );
};

export default EmployeeQRPage;
