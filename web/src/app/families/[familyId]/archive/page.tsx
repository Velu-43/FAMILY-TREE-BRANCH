"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, FileText, ImageIcon, Upload, Video } from "lucide-react";
import { RootsShell } from "@/components/roots/RootsShell";
import { ApiError, apiFetch } from "@/lib/api";

interface MediaItem {
  id: string;
  title: string;
  media_type: "PHOTO" | "VIDEO" | "DOCUMENT";
  mime_type: string;
  file_size_bytes: number;
  status: string;
  visibility: string;
  exif_stripped: boolean;
  created_at: string;
}

export default function MediaArchivePage() {
  const { familyId } = useParams<{ familyId: string }>();
  const router = useRouter();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState("FAMILY_ONLY");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<MediaItem[] | { results?: MediaItem[] }>(`/families/${familyId}/media`);
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
      else setError(err instanceof ApiError ? err.message : "Could not load archive.");
    }
  }, [familyId, router]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError("");
    setNotice("");
    try {
      const req = await apiFetch<{
        media: MediaItem;
        upload_url: string | null;
        policy_warning: string;
      }>("/media/upload-request", {
        method: "POST",
        body: JSON.stringify({
          family_id: familyId,
          title: title || file.name,
          filename: file.name,
          mime_type: file.type || "image/jpeg",
          file_size_bytes: file.size,
          visibility,
        }),
      });

      if (req.upload_url) {
        const putResp = await fetch(req.upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        });
        if (!putResp.ok) throw new Error("Direct upload to storage bucket failed.");
        await apiFetch(`/media/${req.media.id}/complete`, { method: "POST" });
        setNotice("Uploaded securely! EXIF/GPS stripping and thumbnail processing queued.");
      } else {
        setNotice(
          "Media record registered (PENDING). Configure MinIO/S3 credentials in backend/.env to enable direct file storage."
        );
      }
      setFile(null);
      setTitle("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <RootsShell activeFamilyId={familyId} maxWidth="max-w-6xl">
        <Link href={`/families/${familyId}`} className="btn-secondary mb-6 px-3 py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Family
        </Link>
        <div className="mb-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A45C]">
            Relics &amp; Heirloom Media
          </p>
          <h1 className="font-serif text-2xl font-semibold">Photos, Videos &amp; Document Archive</h1>
          <p className="text-sm opacity-70">
            Private S3-compatible uploads with magic-byte verification and automatic EXIF/GPS stripping.
          </p>
        </div>

        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Privacy Guardrail:</strong> Please do <strong>not</strong> upload Aadhaar, PAN, Passport,
            Voter ID, or bank documents to the family archive.
          </p>
        </div>

        {notice && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {items.length === 0 ? (
              <div className="card col-span-full p-10 text-center text-sm opacity-70">
                No archived photos or documents yet.
              </div>
            ) : (
              items.map((item) => {
                const Icon =
                  item.media_type === "VIDEO" ? Video : item.media_type === "DOCUMENT" ? FileText : ImageIcon;
                return (
                  <div key={item.id} className="card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183B2D] text-[#DFC48A]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-[#C9A45C]/15 px-2.5 py-0.5 text-[11px] font-semibold">
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-3 truncate font-serif font-semibold">{item.title}</p>
                    <p className="mt-0.5 text-xs opacity-70">
                      {item.mime_type} · {(item.file_size_bytes / 1024).toFixed(1)} KB
                    </p>
                    <p className="mt-2 text-[11px] opacity-60">
                      {item.exif_stripped ? "EXIF/GPS stripped" : "Awaiting processing"} · {item.visibility}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleUpload} className="card h-fit space-y-3 p-5">
            <h2 className="flex items-center gap-2 font-serif font-semibold">
              <Upload className="h-4 w-4 text-[#C9A45C]" /> Upload Media
            </h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g., Madurai Wedding 1985)"
              className="input-field text-sm"
            />
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="input-field text-sm"
            >
              <option value="FAMILY_ONLY">Family Only</option>
              <option value="BRANCH_ONLY">Branch Only</option>
              <option value="PRIVATE">Private (Admins/Self)</option>
            </select>
            <input
              required
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-800 hover:file:bg-brand-100"
            />
            <button type="submit" disabled={uploading || !file} className="btn-primary w-full text-sm">
              {uploading ? "Uploading..." : "Request Secure Upload"}
            </button>
          </form>
        </div>
    </RootsShell>
  );
}
