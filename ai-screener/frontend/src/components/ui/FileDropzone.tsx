"use client";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, Sheet, File, X, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  uploading?: boolean;
  uploadResult?: { imported: number; skipped: number; errors?: string[] } | null;
  accept?: Record<string, string[]>;
  maxFiles?: number;
}

const DEFAULT_ACCEPT = {
  "text/csv": [".csv"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/pdf": [".pdf"],
};

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return <File className="text-danger-400" size={18} />;
  if (ext === "csv") return <FileText className="text-accent-400" size={18} />;
  return <Sheet className="text-brand-400" size={18} />;
}

export default function FileDropzone({
  onFilesSelected,
  uploading = false,
  uploadResult,
  accept = DEFAULT_ACCEPT,
  maxFiles = 20,
}: FileDropzoneProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const onDrop = useCallback((accepted: File[]) => {
    setSelectedFiles(accepted);
    onFilesSelected(accepted);
  }, [onFilesSelected]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept,
    maxFiles,
    disabled: uploading,
  });

  const removeFile = (index: number) => {
    const updated = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updated);
    onFilesSelected(updated);
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300",
          isDragActive && !isDragReject && "border-brand-400 bg-brand-500/10 scale-[1.01]",
          isDragReject && "border-danger-400 bg-danger-500/10",
          !isDragActive && !isDragReject && "border-white/10 hover:border-brand-500/40 hover:bg-white/[0.02]",
          uploading && "opacity-60 cursor-not-allowed"
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div className={cn(
            "w-14 h-14 rounded-2xl flex items-center justify-center transition-colors",
            isDragActive ? "bg-brand-500/20" : "bg-white/[0.04]"
          )}>
            <Upload
              size={24}
              className={isDragActive ? "text-brand-300" : "text-white/30"}
            />
          </div>
          <div>
            <p className="font-display font-semibold text-white/70 mb-1">
              {isDragActive ? "Drop files here" : "Drop candidate files or click to browse"}
            </p>
            <p className="text-xs text-white/30 font-body">
              Supports CSV, Excel (.xlsx/.xls), and PDF resumes · Max {maxFiles} files
            </p>
          </div>

          {/* Format pills */}
          <div className="flex items-center gap-2 mt-1">
            {[
              { label: "CSV", color: "bg-accent-500/15 text-accent-400 border-accent-500/20" },
              { label: "XLSX", color: "bg-brand-500/15 text-brand-400 border-brand-500/20" },
              { label: "PDF", color: "bg-danger-500/15 text-danger-400 border-danger-500/20" },
            ].map(({ label, color }) => (
              <span key={label} className={cn("text-xs px-2.5 py-1 rounded-lg border font-mono font-medium", color)}>
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* File List */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-white/40 font-mono uppercase tracking-wider">
            {selectedFiles.length} file(s) selected
          </p>
          {selectedFiles.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]"
            >
              <FileIcon name={file.name} />
              <span className="flex-1 text-sm text-white/70 font-body truncate">{file.name}</span>
              <span className="text-xs text-white/30 font-mono">
                {(file.size / 1024).toFixed(0)}KB
              </span>
              {!uploading && (
                <button
                  onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                  className="text-white/20 hover:text-danger-400 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload Result */}
      {uploadResult && (
        <div className="p-4 rounded-xl border bg-accent-500/5 border-accent-500/20 space-y-1">
          <div className="flex items-center gap-2 text-accent-400">
            <CheckCircle2 size={16} />
            <span className="font-display font-semibold text-sm">
              {uploadResult.imported} candidate(s) imported successfully
            </span>
          </div>
          {uploadResult.skipped > 0 && (
            <p className="text-xs text-white/40 pl-6">{uploadResult.skipped} row(s) skipped</p>
          )}
          {uploadResult.errors?.map((e, i) => (
            <div key={i} className="flex items-start gap-2 text-warn-400 pl-6">
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              <span className="text-xs">{e}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
