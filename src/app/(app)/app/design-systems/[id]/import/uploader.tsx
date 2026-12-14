"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { prepareUploadAction, stageImportAction } from "./actions";

const MAX_BYTES = 50 * 1024 * 1024;

/**
 * Uploads the plugin's file straight to storage (a function request body is capped at 4.5 MB),
 * then asks the server to validate it. Nothing is imported until the person confirms on the next
 * screen, so a mistake here costs nothing.
 */
export function ImportUploader({ designSystemId }: { designSystemId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function upload(file: File) {
    setError(null);
    if (!/\.json$/i.test(file.name))
      return setError("Choose the .json file downloaded from the DocuMode plugin.");
    if (file.size > MAX_BYTES)
      return setError("That file is larger than 50 MB. Export fewer pages from Figma.");

    start(async () => {
      setStep("Preparing upload…");
      const prepared = await prepareUploadAction(designSystemId, file.size);
      if ("error" in prepared) {
        setStep(null);
        return setError(prepared.error);
      }
      setStep("Uploading…");
      const { bucket, path, token } = prepared.data;
      const result = await createSupabaseBrowserClient()
        .storage.from(bucket)
        .uploadToSignedUrl(path, token, file, { contentType: "application/json" });
      if (result.error) {
        setStep(null);
        return setError("The upload did not complete. Check your connection and try again.");
      }
      setStep("Checking the file…");
      const staged = await stageImportAction(designSystemId, path);
      // A successful stage redirects, so reaching here means it was refused.
      setStep(null);
      if (staged?.error) setError(staged.error);
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div>
      <label
        htmlFor="import-file"
        className="focus-within:ring-ring flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed border-border-strong bg-surface px-6 py-10 text-center transition-colors hover:border-primary hover:bg-primary-soft"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file && !pending) upload(file);
        }}
      >
        <span className="font-semibold text-foreground">
          {pending ? (step ?? "Working…") : "Choose the export file"}
        </span>
        <span className="text-muted-foreground">or drop it here · .json, up to 50 MB</span>
        <input
          ref={input}
          id="import-file"
          type="file"
          accept=".json,application/json"
          className="sr-only"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </label>
      <div aria-live="polite" className="mt-3">
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {error && (
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => input.current?.click()}
          >
            Choose another file
          </Button>
        )}
      </div>
    </div>
  );
}
