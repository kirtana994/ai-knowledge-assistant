import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getDocumentById, updateDocument, deleteDocument } from '../services/api';
import { ArrowLeft, Loader2, Save, Trash2, Edit2, FileText, CheckCircle2, AlertCircle } from 'lucide-react';

export default function DocumentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchDocument();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchDocument = async () => {
    setLoading(true);
    try {
      const res = await getDocumentById(id);
      if (res.success) {
        setDocument(res.data);
        setFormData({
          title: res.data.title || '',
          category: res.data.category || 'General',
          description: res.data.description || '',
          department: res.data.department || '',
          version: res.data.version || '',
          status: res.data.status || 'active'
        });
      } else {
        setError('Document not found');
      }
    } catch (err) {
      setError('Failed to fetch document details');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await updateDocument(id, formData);
      if (res.success) {
        setDocument(prev => ({ ...prev, ...formData }));
        setIsEditing(false);
      } else {
        alert(res.error?.message || 'Failed to update document');
      }
    } catch (err) {
      alert('An error occurred while saving');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this document permanently?')) return;
    
    setIsDeleting(true);
    try {
      const res = await deleteDocument(id);
      if (res.success) {
        navigate('/documents');
      } else {
        alert(res.error?.message || 'Failed to delete document');
      }
    } catch (err) {
      alert('An error occurred while deleting');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="text-center py-20">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold">Error</h2>
        <p className="text-slate-500">{error || 'Document not found'}</p>
        <Link to="/documents" className="inline-block mt-4 text-blue-600 hover:underline">
          Return to Documents
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link to="/documents" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h2 className="text-2xl font-bold truncate max-w-lg">{document.title}</h2>
        </div>
        
        <div className="flex items-center space-x-2">
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors text-sm font-medium"
            >
              <Edit2 className="w-4 h-4" />
              <span>Edit Metadata</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors text-sm font-medium disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Changes</span>
              </button>
            </>
          )}
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 transition-colors text-sm font-medium disabled:opacity-50 ml-4"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-4">
              <h3 className="font-semibold flex items-center space-x-2">
                <FileText className="w-5 h-5 text-blue-500" />
                <span>Extracted Text Preview</span>
              </h3>
            </div>
            <div className="p-4">
              {document.processing_status === 'processing' ? (
                <div className="flex flex-col items-center justify-center py-10 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-2" />
                  <p>Document is currently processing...</p>
                </div>
              ) : document.processing_status === 'failed' ? (
                <div className="flex flex-col items-center justify-center py-10 text-red-500">
                  <AlertCircle className="w-8 h-8 mb-2" />
                  <p>Processing failed: {document.processing_error}</p>
                </div>
              ) : document.extracted_text_preview ? (
                <div className="whitespace-pre-wrap font-mono text-sm text-slate-700 dark:text-slate-300 max-h-96 overflow-y-auto">
                  {document.extracted_text_preview}
                  {document.extracted_text_preview.length >= 1000 && '... (truncated)'}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-slate-500">
                  <p>No text was extracted from this document.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <h3 className="font-semibold border-b border-slate-200 dark:border-slate-700 pb-2">Document Metadata</h3>
            
            {isEditing ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">Title</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="Human Resources">Human Resources</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Security">Security</option>
                    <option value="Finance">Finance</option>
                    <option value="Operations">Operations</option>
                    <option value="Project Delivery">Project Delivery</option>
                    <option value="Sales">Sales</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">Department</label>
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    onChange={handleInputChange}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">Version</label>
                  <input
                    type="text"
                    name="version"
                    value={formData.version}
                    onChange={handleInputChange}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm resize-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Category</p>
                  <p className="font-medium">{document.category}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">File Type</p>
                    <p className="font-medium text-sm">{document.file_type.split('/')[1] || document.file_type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">File Size</p>
                    <p className="font-medium text-sm">{(document.file_size / 1024).toFixed(1)} KB</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Department</p>
                    <p className="font-medium text-sm">{document.department || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Version</p>
                    <p className="font-medium text-sm">{document.version || '-'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Description</p>
                  <p className="text-sm">{document.description || '-'}</p>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Uploaded At</p>
                  <p className="text-sm">{new Date(document.created_at).toLocaleString()}</p>
                </div>
              </div>
            )}
          </div>
          
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 space-y-4">
             <h3 className="font-semibold border-b border-slate-200 dark:border-slate-700 pb-2">Processing Status</h3>
             <div className="flex items-center space-x-3">
               {document.processing_status === 'ready' ? (
                 <CheckCircle2 className="w-6 h-6 text-emerald-500" />
               ) : document.processing_status === 'failed' ? (
                 <AlertCircle className="w-6 h-6 text-red-500" />
               ) : (
                 <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
               )}
               <div>
                 <p className="font-medium capitalize">{document.processing_status}</p>
                 <p className="text-xs text-slate-500">
                   {document.processing_status === 'ready' ? 'Text extracted successfully' :
                    document.processing_status === 'failed' ? 'Extraction failed' : 'In queue'}
                 </p>
               </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
