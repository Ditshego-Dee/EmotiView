import React, { useState } from 'react';
import { 
  LayoutDashboard, UploadCloud, Settings, BrainCircuit, 
  Database, CheckCircle2, FlaskConical 
} from 'lucide-react';
import { Dashboard } from './components/BatchAnalysis';
import { AnalysisResult, Sentiment } from './types';

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<'single' | 'batch'>('single');
  const [results, setResults] = useState<AnalysisResult[]>([]);

  const loadSampleData = () => {
    const samples: AnalysisResult[] = [
      // Source A: Product Launch (Mostly Positive)
      { id: '1', source: 'Product Launch v2', text: 'I absolutely love this product! It has changed my life.', sentiment: Sentiment.Positive, emotion: 'Excitement', isSarcastic: false, confidence: 0.98, keywords: ['love', 'changed my life'], explanation: 'Strong positive expression.' },
      { id: '4', source: 'Product Launch v2', text: 'Truly grateful for the opportunity to lead this team.', sentiment: Sentiment.Positive, emotion: 'Gratitude', isSarcastic: false, confidence: 0.99, keywords: ['grateful', 'opportunity'], explanation: 'Expression of thanks.' },
      { id: '5', source: 'Product Launch v2', text: 'I trust this brand with my data completely.', sentiment: Sentiment.Positive, emotion: 'Trust', isSarcastic: false, confidence: 0.96, keywords: ['trust', 'completely'], explanation: 'High trust indicator.' },
      
      // Source B: Support Tickets (Mixed/Negative)
      { id: '2', source: 'Legacy Support', text: 'The service was terrible and I waited for 2 hours.', sentiment: Sentiment.Negative, emotion: 'Anger', isSarcastic: false, confidence: 0.95, keywords: ['terrible', 'waited'], explanation: 'Complaint about wait time.' },
      { id: '3', source: 'Legacy Support', text: 'Oh great, another delay. Just what I needed today.', sentiment: Sentiment.Negative, emotion: 'Annoyance', isSarcastic: true, confidence: 0.88, keywords: ['great', 'delay'], explanation: 'Sarcastic remark about delay.' },
      { id: '6', source: 'Legacy Support', text: 'The agent was helpful, but the policy is annoying.', sentiment: Sentiment.Neutral, emotion: 'Ambivalence', isSarcastic: false, confidence: 0.82, keywords: ['helpful', 'annoying'], explanation: 'Mixed sentiment regarding agent vs policy.' },
    ];
    setResults(samples);
  };

  return (
    <div className="min-h-screen bg-sky-50 flex font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r-2 border-black flex flex-col fixed h-full z-20">
        <div className="p-6 border-b-2 border-black bg-sky-100">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white">
               <BrainCircuit className="w-6 h-6" />
             </div>
             <div>
               <h1 className="text-lg font-black text-slate-900 leading-none">EmotiView</h1>
               <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mt-1">AI Analytics</p>
             </div>
          </div>
        </div>

        <div className="p-4">
           <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 px-2">Analysis Mode</p>
           <nav className="space-y-2">
             <button 
               onClick={() => setActiveMode('single')}
               className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 font-bold transition-all ${
                 activeMode === 'single'
                   ? 'bg-sky-200 border-black text-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                   : 'border-transparent text-slate-600 hover:bg-slate-100'
               }`}
             >
               <LayoutDashboard className="w-5 h-5"/> Single Text
             </button>
             <button 
               onClick={() => setActiveMode('batch')}
               className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 font-bold transition-all ${
                 activeMode === 'batch'
                   ? 'bg-sky-200 border-black text-slate-900 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                   : 'border-transparent text-slate-600 hover:bg-slate-100'
               }`}
             >
               <UploadCloud className="w-5 h-5"/> Batch / File
             </button>
           </nav>
        </div>

        <div className="p-4 mt-auto">
           <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 px-2">Quick Actions</p>
           <button 
             onClick={loadSampleData}
             className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 border-transparent hover:border-sky-200 font-bold text-sky-600 hover:bg-sky-50 transition-all"
           >
             <FlaskConical className="w-5 h-5"/> Load Sample Data
           </button>
        </div>

        <div className="p-4 border-t-2 border-black bg-slate-50">
          <button className="w-full flex items-center justify-between px-4 py-3 bg-white border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-sm font-bold">
            <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500"/> API Configured</span>
            <Settings className="w-4 h-4 text-slate-400"/>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 lg:p-12 overflow-y-auto">
        <header className="mb-8">
           <h2 className="text-4xl font-black text-slate-900">Dashboard</h2>
        </header>

        <div className="max-w-7xl mx-auto">
           <Dashboard 
             mode={activeMode} 
             results={results} 
             setResults={setResults}
           />
        </div>
      </main>
    </div>
  );
};

export default App;