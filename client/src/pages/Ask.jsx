import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { askQuestion, submitFeedback } from '../services/api';
import { Sparkles, Send, Loader2, AlertCircle, FileText, CheckCircle2, HelpCircle, AlertTriangle, ShieldAlert, ThumbsUp, ThumbsDown, Check } from 'lucide-react';

export default function Ask() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);

  // Feedback state
  const [feedbackRating, setFeedbackRating] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await askQuestion(question);
      if (res.success) {
        setResponse(res.data);
      } else {
        setError(res.error?.message || 'Failed to generate answer.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while communicating with the assistant.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'supported':
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Supported by Context</span>
          </span>
        );
      case 'partial':
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-300 dark:border-blue-700">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Partially Supported</span>
          </span>
        );
      case 'conflicting':
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-300 dark:border-amber-700">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Conflicting Information</span>
          </span>
        );
      case 'unsupported':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border border-red-300 dark:border-red-700">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Unsupported / No Evidence</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 mb-2">
          <Sparkles className="w-6 h-6" />
        </div>
        <h2 className="text-3xl font-bold">Ask AI Knowledge Assistant</h2>
        <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto text-sm">
          Get grounded answers directly from your internal company documentation with strict citation verification.
        </p>
      </div>

      {/* Input Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <textarea
              rows={3}
              placeholder="Ask a question (e.g., 'How many work-from-home days are allowed each month?')..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full p-4 pr-14 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500 outline-none resize-none text-base transition-all"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="absolute right-3 bottom-4 p-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl transition-colors shadow-md shadow-blue-500/20"
              title="Send question"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </form>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 border border-red-200 dark:border-red-800/40 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Searching knowledge base & validating evidence...
          </p>
        </div>
      )}

      {/* Response Area */}
      {response && !loading && (
        <div className="space-y-6 animate-fadeIn">
          {/* Answer Card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/40 p-4 sm:px-6 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <span>Generated Answer</span>
              </h3>
              {getStatusBadge(response.status)}
            </div>

            <div className="p-6">
              <div className="prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-base leading-relaxed whitespace-pre-wrap">
                {response.answer}
              </div>

              {/* Feedback Section */}
              {response.answerId && (
                <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Was this answer helpful?
                  </span>

                  {feedbackSubmitted ? (
                    <div className="inline-flex items-center space-x-2 text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-lg">
                      <Check className="w-4 h-4" />
                      <span>Thank you for your feedback!</span>
                    </div>
                  ) : (
                    <div className="flex flex-col space-y-3">
                      <div className="flex items-center space-x-3">
                        <button
                          type="button"
                          onClick={async () => {
                            setFeedbackRating('helpful');
                            setIsSubmittingFeedback(true);
                            try {
                              await submitFeedback(response.answerId, { rating: 'helpful' });
                              setFeedbackSubmitted(true);
                            } catch (e) {
                              alert('Failed to submit feedback');
                            } finally {
                              setIsSubmittingFeedback(false);
                            }
                          }}
                          disabled={isSubmittingFeedback}
                          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            feedbackRating === 'helpful'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>Helpful</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFeedbackRating('not_helpful')}
                          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            feedbackRating === 'not_helpful'
                              ? 'bg-red-50 text-red-700 border-red-300 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                          <span>Not helpful</span>
                        </button>
                      </div>

                      {feedbackRating === 'not_helpful' && (
                        <div className="space-y-2 pt-2">
                          <input
                            type="text"
                            placeholder="Optional: Tell us what was missing or incorrect..."
                            value={feedbackComment}
                            onChange={(e) => setFeedbackComment(e.target.value)}
                            className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 outline-none"
                          />
                          <button
                            type="button"
                            disabled={isSubmittingFeedback}
                            onClick={async () => {
                              setIsSubmittingFeedback(true);
                              try {
                                await submitFeedback(response.answerId, { rating: 'not_helpful', comment: feedbackComment });
                                setFeedbackSubmitted(true);
                              } catch (e) {
                                alert('Failed to submit feedback');
                              } finally {
                                setIsSubmittingFeedback(false);
                              }
                            }}
                            className="px-3 py-1 rounded bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors"
                          >
                            {isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Citations & Sources Grid */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-slate-400" />
              <span>Supporting Sources & Evidence ({response.citations?.length || 0})</span>
            </h4>

            {response.citations?.length === 0 ? (
              <div className="p-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl text-center text-sm text-slate-500">
                No supporting source citations found for this response.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {response.citations.map((cit, idx) => (
                  <div
                    key={idx}
                    className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/50 pb-3">
                      <Link
                        to={`/document/${cit.documentId}`}
                        className="text-base font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center space-x-2"
                      >
                        <FileText className="w-4 h-4" />
                        <span>{cit.documentTitle || 'Document Details'}</span>
                      </Link>
                      <div className="flex items-center space-x-2 text-xs text-slate-500">
                        {cit.sectionHeading && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">
                            Section: {cit.sectionHeading}
                          </span>
                        )}
                        {cit.pageNumber && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">
                            Page {cit.pageNumber}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Verified Excerpt:
                      </p>
                      <blockquote className="text-sm font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-200/60 dark:border-slate-700/60 border-l-4 border-l-blue-500">
                        "{cit.excerpt}"
                      </blockquote>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
