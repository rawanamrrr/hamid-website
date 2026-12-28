"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImageUp, Loader2 } from "lucide-react";
import { useErrorText, useUi } from "@/components/site/locale-provider";
import { presignCheckoutPaymentProofUploadAction, confirmCheckoutPaymentProofAction } from "@/lib/payments/actions";

/** Uploads to private storage and returns the media id to attach to the order. */
async function uploadProof(file: File): Promise<{ mediaId: number } | { error: string }> {
  const presign = await presignCheckoutPaymentProofUploadAction({ filename: file.name, mime: file.type, sizeBytes: file.size });
  if ("error" in presign) return presign;

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", presign.data.apiKey);
  form.append("timestamp", String(presign.data.timestamp));
  form.append("signature", presign.data.signature);
  form.append("folder", presign.data.folder);
  form.append("type", presign.data.type);
  if (presign.data.transformation) form.append("transformation", presign.data.transformation);
  const upload = await fetch(presign.data.uploadUrl, { method: "POST", body: form });
  if (!upload.ok) return { error: "Upload failed. Please try again." };
  const uploaded = await upload.json();

  const confirmed = await confirmCheckoutPaymentProofAction({
    publicId: uploaded.public_id,
    format: uploaded.format,
    width: uploaded.width,
    height: uploaded.height,
    bytes: uploaded.bytes,
  });
  return "error" in confirmed ? confirmed : confirmed.data;
}

/** Required InstaPay screenshot upload shown at checkout, before the order is placed. */
export function InstapayProofUpload({ invalid, onUploaded }: { invalid?: boolean; onUploaded: (mediaId: number | null) => void }) {
  const t = useUi();
  const err = useErrorText();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    setPreviewUrl(null);
    onUploaded(null);
    // A dropped connection throws; without this the button stayed on "uploading".
    const result = await uploadProof(file).catch(() => ({ error: "Upload failed. Please try again." }));
    setUploading(false);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    onUploaded(result.mediaId);
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Cleared so choosing the same file again after a failure still fires.
          e.target.value = "";
          if (file) handleFile(file);
        }}
      />
      <button
        type="button"
        id="payment-proof"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={`flex min-h-20 w-full items-center gap-3 rounded-2xl border-2 border-dashed bg-white p-3 text-start text-sm font-semibold text-[#57392D] transition-colors hover:bg-[#FFF8EF] disabled:opacity-70 ${
          invalid || error ? "border-error" : "border-[#57392D]/40"
        }`}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={previewUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#FFE2C6]">
            {uploading ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <ImageUp size={22} aria-hidden="true" />}
          </span>
        )}
        <span className="min-w-0" aria-live="polite">
          {uploading ? t.uploading : previewUrl ? t.checkout.replaceProof : t.checkout.uploadProof}
          {previewUrl && (
            <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-[#2e7d32]">
              <CheckCircle2 size={14} aria-hidden="true" /> {t.checkout.proofUploaded}
            </span>
          )}
        </span>
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-error">{err(error)}</p>}
    </div>
  );
}
