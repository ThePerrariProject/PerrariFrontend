import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export const authRoutes = {
  login: "/auth/login",
  sendVerificationCode: "/auth/send-verification-code",
  verifyCode: "/auth/verify-code",
};

export default api;
