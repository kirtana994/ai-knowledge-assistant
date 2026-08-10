import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { searchKnowledgeBase } from '../services/api';
import { Search as SearchIcon, Loader2, AlertCircle, FileText, ChevronRight } from 'lucide-react';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState('');
  const [processingStatus, setProcessingStatus] = useState('ready'); // Default to ready for search
  
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const performSearch = async (searchQuery) => {
    if (!searchQuery || !searchQuery.trim()) return;
    
    setLoading(true);
    setError(null);
    setHasSearched(true);
    
    try {
      const params = { q: searchQuery };
      if (category) params.category = category;
      if (processingStatus) params.processingStatus = processingStatus;
      
      const res = await searchKnowledgeBase(params);
      if (res.success) {
        setResults(res.data.results || []);
      }
    } catch (err) {
      setError('Search failed. Please try again.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setSearchParams({ q: query });
    performSearch(query);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold">Search Knowledge Base</h2>
        <p className="text-sm text-slate-500">Find information across all your internal documents</p>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="relative">
            <SearchIcon className="w-6 h-6 absolute left-4 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="What are you looking for?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-lg"
            />
            <button 
              type="submit" 
              className="absolute right-2 top-2 bottom-2 px-6 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              Search
            </button>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-500">Filter by Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="">All Categories</option>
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
              <label className="text-xs font-medium text-slate-500">Document Status</label>
              <select
                value={processingStatus}
                onChange={(e) => setProcessingStatus(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="ready">Ready (Extracted & Indexed)</option>
                <option value="">Any Status</option>
              </select>
            </div>
          </div>
        </form>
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
          <p>Searching knowledge base...</p>
        </div>
      ) : hasSearched && results.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          <SearchIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">No results found</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Try adjusting your keywords or filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {hasSearched && (
            <p className="text-sm font-medium text-slate-500">
              Found {results.length} relevant {results.length === 1 ? 'passage' : 'passages'}
            </p>
          )}
          
          {results.map((result, idx) => (
            <div key={`${result.chunkId}-${idx}`} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-3">
                <Link to={`/document/${result.documentId}`} className="group flex items-center text-lg font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  <FileText className="w-5 h-5 mr-2" />
                  {result.documentTitle}
                  <ChevronRight className="w-4 h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
                <div className="flex flex-wrap gap-2">
                  {result.status === 'archived' && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                      Archived
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    {result.category}
                  </span>
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" title="Relevance Score">
                    Score: {result.relevance?.toFixed(2) || 'N/A'}
                  </span>
                </div>
              </div>
              
              {result.sectionHeading && (
                <div className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">
                  Section: {result.sectionHeading}
                </div>
              )}
              
              <div className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-slate-100 dark:border-slate-700/50">
                {result.snippet.length > 500 
                  ? result.snippet.substring(0, 500) + '...' 
                  : result.snippet}
              </div>
              
              <div className="flex items-center space-x-4 mt-3 text-xs text-slate-500">
                {result.version && <span>Version: {result.version}</span>}
                {result.effectiveDate && <span>Effective: {new Date(result.effectiveDate).toLocaleDateString()}</span>}
                {result.pageNumber && <span>Page: {result.pageNumber}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
