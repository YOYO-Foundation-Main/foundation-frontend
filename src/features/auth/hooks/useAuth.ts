"use client";

import { useAuthStore } from "../store/auth.store";
import { sendOtp, verifyOtp } from "../api/auth.api";

export default function useAuth() {
  const { user, setUser, logout } = useAuthStore();

  // ================= SEND OTP =================
  const sendLoginOtp = async (email: string) => {
    try {
      const res = await sendOtp(email);

      return res;
    } catch (err: any) {
      throw err;
    }
  };

  // ================= VERIFY OTP =================
  const verifyLoginOtp = async (email: string, otp: string) => {
    try {
      const res = await verifyOtp(email, otp);

      if (res?.user && res?.token) {
        setUser(res.user);
      }

      return res;
    } catch (err: any) {
      throw err;
    }
  };

  return {
    user,
    sendLoginOtp,
    verifyLoginOtp,
    logout,
  };
}