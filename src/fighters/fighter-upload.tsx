"use client";

import type { ChangeEvent } from "react";
import { MAX_FIGHTERS } from "@/game/types";

interface FighterUploadProps {
  fighterCount: number;
  isUploading: boolean;
  uploadError?: string;
  onUploadFiles: (files: File[]) => void;
  onAddDemoRoster: () => void;
  onClearRoster: () => void;
}

export function FighterUpload({
  fighterCount,
  isUploading,
  uploadError,
  onUploadFiles,
  onAddDemoRoster,
  onClearRoster,
}: FighterUploadProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onUploadFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  return (
    <section className="uploadPanel" aria-label="Upload fighters">
      <div className="panelHeader">
        <div>
          <h2>Roster</h2>
          <p>
            {fighterCount} / {MAX_FIGHTERS} fighters stored locally
          </p>
        </div>
        <button type="button" className="secondaryButton" onClick={onClearRoster}>
          Clear
        </button>
      </div>

      <label className="uploadDrop">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleChange}
          disabled={fighterCount >= MAX_FIGHTERS || isUploading}
        />
        <span>{isUploading ? "Normalizing images..." : "Upload fighter images"}</span>
        <small>PNG, JPEG, or WebP. Images are converted into billboard sprites.</small>
        <small>Use at least two original or licensed images to begin a run.</small>
      </label>

      {uploadError ? <p className="errorText">{uploadError}</p> : null}

      <div className="buttonRow">
        <button
          type="button"
          className="secondaryButton"
          onClick={onAddDemoRoster}
          disabled={fighterCount >= MAX_FIGHTERS}
        >
          Add demo roster
        </button>
      </div>
    </section>
  );
}
