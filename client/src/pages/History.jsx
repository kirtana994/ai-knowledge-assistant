import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getHistory, getHistoryById, deleteHistory, submitFeedback } from '../services/api';
import { History as HistoryIcon, Trash2, Loader2, AlertCircle, FileText, ChevronRight, CheckCircle2, HelpCircle, AlertTriangle, ShieldAlert, X, ThumbsUp, ThumbsDown, Check } from 'lucide-react';

export default function History() {
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Selected item modal/drawer state
  const [selectedItem, setSelectedItem] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Feedback state for detail modal
  const [feedbackRating, setFeedbackRating] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getHistory();
      if (res.success) {
        setHistoryList(res.data || []);
      } else {
        setError('Failed to load history.');
      }
    } catch (err) {
      setError('An error occurred while loading history.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (questionId) => {
    setLoadingDetail(true);
    setFeedbackSubmitted(false);
    setFeedbackRating(null);
    setFeedbackComment('');
    try {
      const res = await getHistoryById(questionId);
      if (res.success) {
        setSelectedItem(res.data);
        if (res.data.userFeedback) {
          setFeedbackSubmitted(true);
        }
      } else {
        alert('Failed to load item details.');
      }
    } catch (err) {
      alert('An error occurred loading item details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async (e, questionId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this question from your history?')) return;

    try {
      const res = await deleteHistory(questionId);
      if (res.success) {
        setHistoryList(prev => prev.filter(item => item.question_id !== questionId));
        if (selectedItem?.question_id === questionId) {
          setSelectedItem(null);
        }
      } else {
        alert('Failed to delete history item.');
      }
    } catch (err) {
      alert('An error occurred while deleting.');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'supported':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
            <CheckCircle2 className="w-3 h-3" />
            <span>Supported</span>
          </span>
        );
      case 'partial':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
            <HelpCircle className="w-3 h-3" />
            <span>Partial</span>
          </span>
        );
      case 'conflicting':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
            <AlertTriangle className="w-3 h-3" />
            <span>Conflicting</span>
          </span>
        );
      case 'unsupported':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
            <ShieldAlert className="w-3 h-3" />
            <span>Unsupported</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-3xl font-bold">Question History</h2>
        <p className="text-sm text-slate-500">Review your past questions and verified answers</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 border border-red-200 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
          <p>Loading history...</p>
        </div>
      ) : historyList.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-8 space-y-4">
          <HistoryIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">You haven't asked any questions yet.</h3>
            <p className="text-sm text-slate-500">Ask the knowledge assistant to build your history.</p>
          </div>
          <Link
            to="/ask"
            className="inline-block px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors text-sm"
          >
            Ask a Question
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {historyList.map((item) => (
            <div
              key={item.question_id}
              onClick={() => handleOpenDetail(item.question_id)}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 hover:border-blue-400 dark:hover:border-blue-600 cursor-pointer transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center space-x-3">
                  <h3 className="font-semibold text-base truncate text-slate-900 dark:text-slate-100">
                    {item.question}
                  </h3>
                  {getStatusBadge(item.answer_status)}
                </div>

                <p className="text-sm text-slate-500 line-clamp-1">
                  {item.answer}
                </p>

                <div className="flex items-center space-x-4 text-xs text-slate-400">
                  <span>Asked on {new Date(item.created_at).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{item.citation_count} {item.citation_count === 1 ? 'citation' : 'citations'}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2 self-end sm:self-center">
                <button
                  onClick={(e) => handleDelete(e, item.question_id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                  title="Delete from history"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Slideout Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 w-full max-w-3xl rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-700/60 flex items-start justify-between bg-slate-50/50 dark:bg-slate-900/40">
              <div className="space-y-1 pr-4">
                {getStatusBadge(selectedItem.answer_status)}
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {selectedItem.question}
                </h3>
                <p className="text-xs text-slate-400">
                  Asked on {new Date(selectedItem.created_at).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Stored Answer
                </h4>
                <div className="prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-wrap bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  {selectedItem.answer}
                </div>
              </div>

              {/* Feedback Section inside detail */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Feedback on this answer:
                </span>
                {feedbackSubmitted ? (
                  <div className="inline-flex items-center space-x-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-lg">
                    <Check className="w-3.5 h-3.5" />
                    <span>Feedback Recorded</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={async () => {
                        setFeedbackRating('helpful');
                        setIsSubmittingFeedback(true);
                        try {
                          await submitFeedback(selectedItem.answer_id, { rating: 'helpful' });
                          setFeedbackSubmitted(true);
                        } catch (e) {
                          alert('Failed to submit feedback');
                        } finally {
                          setIsSubmittingFeedback(false);
                        }
                      }}
                      disabled={isSubmittingFeedback}
                      className="px-3 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-emerald-50 hover:text-emerald-600 text-xs font-medium transition-colors flex items-center space-x-1"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Helpful</span>
                    </button>
                    <button
                      onClick={async () => {
                        setFeedbackRating('not_helpful');
                        setIsSubmittingFeedback(true);
                        try {
                          await submitFeedback(selectedItem.answer_id, { rating: 'not_helpful' });
                          setFeedbackSubmitted(true);
                        } catch (e) {
                          alert('Failed to submit feedback');
                        } finally {
                          setIsSubmittingFeedback(false);
                        }
                      }}
                      disabled={isSubmittingFeedback}
                      className="px-3 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-red-50 hover:text-red-600 text-xs font-medium transition-colors flex items-center space-x-1"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                      <span>Not helpful</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Citations list */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Citations ({selectedItem.citations?.length || 0})
                </h4>
                {selectedItem.citations?.map((cit, idx) => (
                  <div key={idx} className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/document/${cit.document_id}`}
                        className="font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center space-x-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{cit.document_title}</span>
                      </Link>
                      {cit.section_heading && <span className="text-slate-400">Section: {cit.section_heading}</span>}
                    </div>
                    <blockquote className="font-mono text-slate-700 dark:text-slate-300 border-l-2 border-blue-500 pl-3 py-1">
                      "{cit.excerpt}"
                    </blockquote>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-700 flex justify-end bg-slate-50/50 dark:bg-slate-900/40">
              <button
                onClick={() => setSelectedItem(null)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-sm font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
