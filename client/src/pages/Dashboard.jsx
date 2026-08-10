import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../services/api';
import { 
  FileText, CheckCircle2, AlertCircle, HelpCircle, ThumbsUp, ThumbsDown, 
  BarChart3, Clock, Sparkles, Folder, ArrowRight, ShieldAlert, Loader2 
} from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboardStats();
      if (res.success) {
        setStats(res.data);
      } else {
        setError('Failed to load dashboard metrics.');
      }
    } catch (err) {
      setError('An error occurred while loading metrics.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
        <p>Loading your knowledge dashboard...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-8 space-y-4">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h3 className="text-lg font-semibold">Error Loading Dashboard</h3>
        <p className="text-sm text-slate-500">{error || 'Something went wrong.'}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  const maxCategoryCount = Math.max(...(stats.documentsByCategory?.map(c => c.count) || [1]), 1);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold">Knowledge Dashboard</h2>
          <p className="text-sm text-slate-500">Overview of your documents, query activity, and accuracy metrics</p>
        </div>
        <div className="flex space-x-3">
          <Link
            to="/ask"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition-colors flex items-center space-x-2 shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Ask AI</span>
          </Link>
          <Link
            to="/upload"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium rounded-xl text-sm transition-colors"
          >
            Upload Document
          </Link>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Docs</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-3xl font-bold">{stats.totalDocuments}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Ready</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{stats.readyDocuments}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Failed</span>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-3xl font-bold text-red-600 dark:text-red-400">{stats.failedDocuments}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Questions</span>
            <HelpCircle className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">{stats.totalQuestions}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Helpful</span>
            <ThumbsUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{stats.helpfulFeedback}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Not Helpful</span>
            <ThumbsDown className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{stats.notHelpfulFeedback}</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 columns */}
        <div className="lg:col-span-2 space-y-8">
          {/* Recent Documents */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
              <h3 className="font-bold text-lg flex items-center space-x-2">
                <Clock className="w-5 h-5 text-blue-500" />
                <span>Recent Documents</span>
              </h3>
              <Link to="/documents" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center space-x-1">
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {stats.recentDocuments?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No documents uploaded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {stats.recentDocuments?.map((doc) => (
                  <div key={doc.id} className="py-3 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Link to={`/document/${doc.id}`} className="font-semibold text-sm hover:text-blue-600 dark:hover:text-blue-400 truncate max-w-sm block">
                        {doc.title}
                      </Link>
                      <div className="flex items-center space-x-2 text-xs text-slate-400">
                        <span>{doc.category}</span>
                        <span>•</span>
                        <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                      doc.processing_status === 'ready' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {doc.processing_status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Questions */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-3">
              <h3 className="font-bold text-lg flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-indigo-500" />
                <span>Recent Questions</span>
              </h3>
              <Link to="/history" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center space-x-1">
                <span>Full History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {stats.recentQuestions?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No questions asked yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {stats.recentQuestions?.map((q) => (
                  <div key={q.question_id} className="py-3 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="font-medium text-sm text-slate-900 dark:text-slate-100">
                        {q.question}
                      </p>
                      <p className="text-xs text-slate-400">
                        {new Date(q.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 capitalize">
                      {q.answer_status || 'supported'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-8">
          {/* Category Distribution Chart */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 space-y-4">
            <h3 className="font-bold text-lg flex items-center space-x-2 border-b border-slate-100 dark:border-slate-700/60 pb-3">
              <BarChart3 className="w-5 h-5 text-emerald-500" />
              <span>Documents by Category</span>
            </h3>

            {stats.documentsByCategory?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No categories recorded.</p>
            ) : (
              <div className="space-y-3">
                {stats.documentsByCategory?.map((cat) => {
                  const pct = Math.round((cat.count / maxCategoryCount) * 100);
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span>{cat.category}</span>
                        <span className="text-slate-400">{cat.count}</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Most Referenced Documents */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 space-y-4">
            <h3 className="font-bold text-lg flex items-center space-x-2 border-b border-slate-100 dark:border-slate-700/60 pb-3">
              <Folder className="w-5 h-5 text-amber-500" />
              <span>Most Cited Documents</span>
            </h3>

            {stats.mostReferencedDocuments?.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No cited documents yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.mostReferencedDocuments?.map((doc) => (
                  <div key={doc.document_id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                    {doc.document_id ? (
                      <Link to={`/document/${doc.document_id}`} className="font-medium text-xs text-blue-600 dark:text-blue-400 hover:underline truncate max-w-xs">
                        {doc.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-xs text-slate-500 truncate max-w-xs">
                        {doc.title}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 dark:bg-blue-900/30 text-xs font-semibold">
                      {doc.citation_count} refs
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unsupported Questions Summary */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-6 flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-600">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.unsupportedQuestions}</p>
              <p className="text-xs text-slate-500">Unsupported / Ungrounded queries caught by guardrails</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
