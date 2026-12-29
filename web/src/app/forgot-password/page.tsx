"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="card space-y-5 p-8">
          <h1 className="text-2xl font-bold text-stone-900">Reset Password</h1>
          {notice && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</div>}
          {error && <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

          {step === "request" ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your account email"
                className="input-field"
              />
              <button type="submit" className="btn-primary w-full">
                Send Reset Instructions
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-3">
              <input required value={uid} onChange={(e) => setUid(e.target.value)} placeholder="Reset UID from email" className="input-field text-xs" />
              <input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Reset token from email" className="input-field text-xs" />
              <input required minLength={10} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 10 chars)" className="input-field" />
              <button type="submit" className="btn-primary w-full">
                Update Password
              </button>
            </form>
          )}

          <p className="text-center text-sm text-stone-600">
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
