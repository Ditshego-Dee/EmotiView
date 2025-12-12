import React, { useState } from 'react';
import { analyzeTextSingle } from '../services/geminiService';
import { AnalysisResult, Sentiment } from '../types';
import { Loader2, Zap, AlertCircle, CheckCircle2 } from 'lucide-react';

interface SingleAnalysisProps {
  threshold: number;
}

export const SingleAnalysis: React.FC<SingleAnalysisProps> = ({ threshold }) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Omit<AnalysisResult, 'id' | 'source'> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeTextSingle(input);
      setResult({ ...data, text: input });
    } catch (e) {
      setError("Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getSentimentColor = (s: Sentiment) => {
    switch (s) {
      case Sentiment.Positive: return 'text-green-600 bg-green-50 border-green-200';
      case Sentiment.Negative: return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-indigo-600" />
          Real-time Analysis
        </h2>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter text to analyze sentiment..."
          className="w-full h-32 p-4 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none transition-all"
        />
        <div className="mt-4 flex justify-end">
          <button
            onClick={handleAnalyze}
            disabled={loading || !input.trim()}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Analyze Text'}
          </button>
        </div>
        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-slate-800">Results</h3>
              <span className={`px-4 py-1.5 rounded-full text-sm font-bold border ${getSentimentColor(result.sentiment)}`}>
                {result.sentiment.toUpperCase()}
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-slate-500 mb-1">Confidence Score</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${
                        result.confidence >= threshold ? 'bg-indigo-500' : 'bg-yellow-500'
                      }`}
                      style={{ width: `${result.confidence * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-mono font-medium text-slate-700">
                    {(result.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  {result.confidence >= threshold 
                    ? <span className="flex items-center gap-1 text-green-600"><CheckCircle2 className="w-3 h-3"/> High Confidence</span>
                    : <span className="flex items-center gap-1 text-yellow-600"><AlertCircle className="w-3 h-3"/> Low Confidence (Below Threshold)</span>
                  }
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500 mb-2">Key Drivers</p>
                <div className="flex flex-wrap gap-2">
                  {result.keywords.map((k, i) => (
                    <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-md border border-slate-200">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="p-6 bg-slate-50/50">
            <p className="text-sm font-semibold text-slate-700 mb-1">AI Explanation</p>
            <p className="text-slate-600 leading-relaxed text-sm">
              {result.explanation}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};