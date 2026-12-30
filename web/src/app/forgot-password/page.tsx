"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { RootsLogoMark } from "@/components/roots/HeritageArtwork";
import { ApiError, apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [email, setEmail] = useState("");
  const [uid, setUid] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiFetch<{ message: string }>(
        "/auth/password-reset/request",
        { method: "POST", body: JSON.stringify({ email }) },
        false
      );
      setNotice(res.message);
      setStep("confirm");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Request failed.");
    }
  };

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch(
        "/auth/password-reset/confirm",
        { method: "POST", body: JSON.stringify({ uid, token, new_password: newPassword }) },
        false
      );
      setNotice("Password updated! You can sign in now.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Reset failed.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F0E3] px-4 py-16 text-[#292D29]">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-[#D7CCB4] bg-[#FDF9F1] p-8 shadow-sm">
        <Link href="/" className="flex items-center gap-2.5">
          <RootsLogoMark className="h-9 w-9" />
          <span className="font-serif text-base font-semibold tracking-[0.08em] text-[#183B2D]">
            ROOTS &amp; RELICS
          </span>
        </Link>
        <h1 className="font-serif text-2xl font-semibold text-[#183B2D]">Reset Password</h1>
        {notice && (
          <div className="rounded-xl border border-[#183B2D]/20 bg-[#EAE3D3] p-3 text-xs text-[#183B2D]">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your account email"
              className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#183B2D] py-2.5 text-sm font-semibold text-[#F7F0E3] transition hover:bg-[#263B30]"
            >
              Send Reset Instructions
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-3">
            <input
              required
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="Reset UID from email"
              className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-xs focus:border-[#C9A45C] focus:outline-none"
            />
            <input
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Reset token from email"
              className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-xs focus:border-[#C9A45C] focus:outline-none"
            />
            <input
              required
              minLength={10}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 10 chars)"
              className="w-full rounded-xl border border-[#D7CCB4] bg-[#F7F0E3] px-3.5 py-2.5 text-sm focus:border-[#C9A45C] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#183B2D] py-2.5 text-sm font-semibold text-[#F7F0E3] transition hover:bg-[#263B30]"
            >
              Update Password
            </button>
          </form>
        )}

        <p className="text-center text-sm text-[#5B6258]">
          <Link href="/login" className="font-semibold text-[#183B2D] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
