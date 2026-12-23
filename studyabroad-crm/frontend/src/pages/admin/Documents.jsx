import React, { useEffect, useState } from 'react';
import { FileBadge2, Trash2, Upload, ExternalLink } from 'lucide-react';
import api, { resolveFileUrl } from '../../api/axios';
import Badge from '../../components/Badge';
import FileUploader from '../../components/FileUploader';

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: '', category: 'Certificate', docNumber: '', description: '' });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadDocs = () => {
    api.get('/company-docs').then((res) => setDocs(res.data.data || []));
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file (JPG, PNG, or PDF, max 10MB).');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      data.append('file', file);
      await api.post('/company-docs', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setShowUpload(false);
      setFile(null);
      setForm({ title: '', category: 'Certificate', docNumber: '', description: '' });
      loadDocs();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this company document?')) return;
    await api.delete(`/company-docs/${id}`);
    loadDocs();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text flex items-center gap-2">
            <FileBadge2 className="w-6 h-6 text-m3-primary" />
            Company Documents & Certificates
          </h1>
          <p className="text-sm text-m3-textSecondary">Manage official licenses, certificates & sample contracts displayed on the About page</p>
        </div>
        <button onClick={() => setShowUpload((v) => !v)} className="m3-btn-primary">
          <Upload className="w-4 h-4" />
          Upload Document
        </button>
      </div>

      {showUpload && (
        <form onSubmit={handleUpload} className="m3-card p-6 space-y-4">
          <h2 className="text-base font-bold text-m3-text">Upload New Official Document</h2>
          {error && <div className="rounded-xl bg-m3-dangerContainer text-m3-danger px-4 py-2 text-sm">{error}</div>}
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="m3-label">Title *</label>
              <input required className="m3-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Partner MOU 2026" />
            </div>
            <div>
              <label className="m3-label">Category</label>
              <select className="m3-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="License">License</option>
                <option value="Certificate">Certificate</option>
                <option value="Contract">Contract</option>
                <option value="Partner Memo">Partner Memo</option>
              </select>
            </div>
            <div>
              <label className="m3-label">Document Ref #</label>
              <input className="m3-input" value={form.docNumber} onChange={(e) => setForm({ ...form, docNumber: e.target.value })} placeholder="LIC-2026-001" />
            </div>
          </div>
          <div>
            <label className="m3-label">Description</label>
            <input className="m3-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short summary shown publicly on About & Trust page" />
          </div>
          <FileUploader
            label="Document File *"
            helperText="JPG, PNG, or PDF (max 10MB)"
            selectedFile={file}
            onFileSelect={setFile}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowUpload(false)} className="m3-btn-outlined">Cancel</button>
            <button type="submit" disabled={uploading} className="m3-btn-primary">{uploading ? 'Uploading...' : 'Save Document'}</button>
          </div>
        </form>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {docs.map((doc) => {
          const url = resolveFileUrl(doc.fileUrl);
          const isPdf = doc.mimeType === 'application/pdf' || url?.toLowerCase().endsWith('.pdf');
          return (
            <div key={doc.id} className="m3-card overflow-hidden flex flex-col">
              <div className="h-44 bg-m3-surfaceVariant border-b border-m3-borderLight flex items-center justify-center overflow-hidden">
                {isPdf ? (
                  <FileBadge2 className="w-12 h-12 text-m3-primary" />
                ) : (
                  <img src={url} alt={doc.title} className="w-full h-full object-contain p-2" />
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge status="active">{doc.category}</Badge>
                  <span className="text-[11px] font-mono text-m3-textMuted">{doc.docNumber}</span>
                </div>
                <h3 className="font-bold text-m3-text text-sm">{doc.title}</h3>
                <p className="text-xs text-m3-textSecondary mt-1 flex-1">{doc.description}</p>
                <div className="pt-3 mt-3 border-t border-m3-borderLight flex items-center justify-between">
                  <a href={url} target="_blank" rel="noreferrer" className="text-xs font-medium text-m3-primary hover:underline inline-flex items-center gap-1">
                    Preview <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button onClick={() => handleDelete(doc.id)} className="p-1.5 rounded-full hover:bg-m3-dangerContainer text-m3-danger" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

