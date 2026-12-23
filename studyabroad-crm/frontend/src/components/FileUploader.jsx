import React, { useRef, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';

export default function FileUploader({
  label = 'Upload File',
  accept = 'image/jpeg,image/png,application/pdf',
  helperText = 'JPG, PNG, or PDF',
  onFileSelect,
  selectedFile,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFile = (file) => {
    if (!file) return;
    onFileSelect?.(file);
  };

  return (
    <div>
      {label && <label className="m3-label">{label}</label>}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition ${
          dragActive
            ? 'border-m3-primary bg-m3-primaryContainer/50'
            : 'border-m3-border bg-m3-surfaceVariant hover:border-m3-primary/60 hover:bg-m3-primaryContainer/20'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {selectedFile ? (
          <div className="flex items-center justify-between gap-3 bg-[#111827] rounded-xl border border-m3-border px-3.5 py-2.5 text-left">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="w-5 h-5 text-m3-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-m3-text truncate">{selectedFile.name}</p>
                <p className="text-xs text-m3-textMuted">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFileSelect?.(null);
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="p-1.5 rounded-full hover:bg-m3-surfaceContainer text-m3-textSecondary"
              aria-label="Remove file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-m3-primaryContainer text-m3-primary flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-m3-text">Click to browse or drag & drop</p>
            <p className="text-xs text-m3-textMuted">{helperText}</p>
          </div>
        )}
      </div>
    </div>
  );
}

