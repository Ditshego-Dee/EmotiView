import React, { useState, useRef } from 'react';
import { AnalysisResult, Sentiment } from '../types';
import { analyzeBatch, analyzeTextSingle } from '../services/geminiService';
import { 
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid 
} from 'recharts';
import { 
  Upload, FileText, Download, Loader2, BarChart2, FileJson, 
  Trash2, Copy, Filter, Sparkles, AlertCircle, Activity,
  CheckCircle2, XCircle, MinusCircle, Smile, Frown, Meh, Terminal,
  GitCompare, Layers, X
} from 'lucide-react';
import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable';

interface DashboardProps {
  mode: 'single' | 'batch';
  results: AnalysisResult[];
  setResults: React.Dispatch<React.SetStateAction<AnalysisResult[]>>;
}

const COLORS = {
  [Sentiment.Positive]: '#10B981', // emerald-500
  [Sentiment.Negative]: '#F43F5E', // rose-500
  [Sentiment.Neutral]: '#94A3B8',  // slate-400
};

export const Dashboard: React.FC<DashboardProps> = ({ mode, results, setResults }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [filter, setFilter] = useState<'All' | Sentiment>('All');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Actions ---

  const handleSingleAnalyze = async () => {
    if (!manualInput.trim()) return;
    setIsProcessing(true);
    try {
      const analysis = await analyzeTextSingle(manualInput);
      const newResult: AnalysisResult = {
        id: `manual-${Date.now()}`,
        text: manualInput,
        source: sourceLabel || 'Manual Input',
        ...analysis
      };
      setResults(prev => [newResult, ...prev]);
      setManualInput('');
    } catch (e) {
      console.error(e);
      alert("Analysis failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      const rawTexts = lines.map(line => line.split(',')[0].replace(/"/g, '')).slice(0, 50);
      
      const label = sourceLabel.trim() || file.name;
      const batchResults = await analyzeBatch(rawTexts, label);
      setResults(prev => [...batchResults, ...prev]);
      setIsProcessing(false);
      setSourceLabel(''); // Reset label after upload for convenience
    };
    reader.readAsText(file);
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const deleteResult = (id: string) => {
    setResults(prev => prev.filter(r => r.id !== id));
  };

  const deleteSource = (sourceName: string) => {
    setResults(prev => prev.filter(r => r.source !== sourceName));
  };

  // --- Stats Calculation ---

  const totalAnalyzed = results.length;
  const avgConfidence = totalAnalyzed > 0 
    ? (results.reduce((acc, r) => acc + r.confidence, 0) / totalAnalyzed) * 100 
    : 0;
  const sarcasmCount = results.filter(r => r.isSarcastic).length;
  const negativeRate = totalAnalyzed > 0 
    ? (results.filter(r => r.sentiment === Sentiment.Negative).length / totalAnalyzed) * 100 
    : 0;

  // --- Chart Data ---

  const sentimentData = [
    { name: Sentiment.Positive, value: results.filter(r => r.sentiment === Sentiment.Positive).length },
    { name: Sentiment.Negative, value: results.filter(r => r.sentiment === Sentiment.Negative).length },
    { name: Sentiment.Neutral, value: results.filter(r => r.sentiment === Sentiment.Neutral).length },
  ];

  const emotionCounts = results.reduce((acc, r) => {
    acc[r.emotion] = (acc[r.emotion] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const emotionData = Object.entries(emotionCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => (b.value as number) - (a.value as number))
    .slice(0, 5);

  // --- Comparative Logic ---
  const uniqueSources = Array.from(new Set(results.map(r => r.source)));
  const showComparison = uniqueSources.length > 1;

  const comparisonData = uniqueSources.map(source => {
    const sourceResults = results.filter(r => r.source === source);
    return {
      source,
      [Sentiment.Positive]: sourceResults.filter(r => r.sentiment === Sentiment.Positive).length,
      [Sentiment.Negative]: sourceResults.filter(r => r.sentiment === Sentiment.Negative).length,
      [Sentiment.Neutral]: sourceResults.filter(r => r.sentiment === Sentiment.Neutral).length,
    };
  });

  // --- Export ---

  const exportCSV = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Source,Text,Sentiment,Emotion,IsSarcastic,Confidence,Keywords\n"
      + results.map(r => `"${r.source}","${r.text.replace(/"/g, '""')}","${r.sentiment}","${r.emotion}",${r.isSarcastic},${r.confidence},"${r.keywords.join(';')}"`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "emotiview_results.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportJSON = () => {
    const jsonString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(results, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", jsonString);
    link.setAttribute("download", "emotiview_results.json");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("EmotiView Analysis Report", 14, 22);
    
    const tableData = results.map(r => [
      r.source,
      r.sentiment,
      r.emotion,
      `${(r.confidence * 100).toFixed(0)}%`,
      r.text.substring(0, 40) + '...'
    ]);

    autoTable(doc, {
      head: [['Source', 'Sentiment', 'Emotion', 'Conf', 'Preview']],
      body: tableData,
      startY: 40,
    });
    doc.save("emotiview_report.pdf");
  };

  const filteredResults = filter === 'All' ? results : results.filter(r => r.sentiment === filter);

  // --- Helpers ---

  const getEmoji = (emotion: string) => {
    const lower = emotion.toLowerCase();
    
    // --- High Intensity Positive ---
    if (lower.includes('ecsta') || lower.includes('euphor') || lower.includes('thrill')) return '🤩'; 
    if (lower.includes('love') || lower.includes('ador') || lower.includes('cherish')) return '🥰'; 
    if (lower.includes('passion')) return '🔥'; 
    
    // --- Social Positive ---
    if (lower.includes('grati') || lower.includes('thank') || lower.includes('apprecia')) return '🙏'; 
    if (lower.includes('trust') || lower.includes('faith') || lower.includes('loyalt')) return '🤝'; 
    if (lower.includes('proud') || lower.includes('pride') || lower.includes('triumph') || lower.includes('accomplish')) return '🏆'; 
    if (lower.includes('admir') || lower.includes('respect')) return '🫡'; 
    
    // --- Moderate/Low Positive ---
    if (lower.includes('joy') || lower.includes('happy') || lower.includes('delight') || lower.includes('glad')) return '😄'; 
    if (lower.includes('content') || lower.includes('calm') || lower.includes('peace') || lower.includes('relief') || lower.includes('relax')) return '😌'; 
    if (lower.includes('optimi') || lower.includes('hope')) return '🌅'; 
    if (lower.includes('confident') || lower.includes('strong') || lower.includes('empower')) return '💪'; 
    
    // --- Humor/Wit ---
    if (lower.includes('amuse') || lower.includes('funny') || lower.includes('laugh') || lower.includes('humor')) return '😂'; 
    if (lower.includes('sarcas') || lower.includes('irony') || lower.includes('witty')) return '🙃'; 
    if (lower.includes('playful') || lower.includes('cheeky')) return '😜'; 

    // --- High Intensity Negative ---
    if (lower.includes('rage') || lower.includes('furious') || lower.includes('hate')) return '🤬'; 
    if (lower.includes('terror') || lower.includes('horri') || lower.includes('panic')) return '😱'; 
    if (lower.includes('disgust') || lower.includes('revol') || lower.includes('gross')) return '🤢'; 
    if (lower.includes('devastat') || lower.includes('grief')) return '😭'; 
    
    // --- Active Negative ---
    if (lower.includes('anger') || lower.includes('mad') || lower.includes('aggress')) return '😡'; 
    if (lower.includes('frustrat') || lower.includes('aggravat')) return '😤'; 
    if (lower.includes('annoy') || lower.includes('irritat') || lower.includes('bother')) return '🙄'; 
    if (lower.includes('jealous') || lower.includes('envy')) return '😒'; 
    
    // --- Passive Negative ---
    if (lower.includes('sad') || lower.includes('unhappy') || lower.includes('depress') || lower.includes('misery')) return '😢'; 
    if (lower.includes('disappoint') || lower.includes('letdown')) return '😞'; 
    if (lower.includes('lonely') || lower.includes('isola')) return '🥀'; 
    if (lower.includes('remorse') || lower.includes('guilt') || lower.includes('sorry') || lower.includes('regret')) return '😔'; 
    if (lower.includes('shame') || lower.includes('embarrass')) return '😳'; 
    if (lower.includes('tired') || lower.includes('exhaust') || lower.includes('fatigu')) return '😫'; 
    if (lower.includes('bore')) return '🥱'; 

    // --- Cognitive/State ---
    if (lower.includes('fear') || lower.includes('scared') || lower.includes('afraid')) return '😨'; 
    if (lower.includes('anxi') || lower.includes('nervous') || lower.includes('worri') || lower.includes('stress')) return '😰'; 
    if (lower.includes('confus') || lower.includes('perplex')) return '😵‍💫'; 
    if (lower.includes('curious') || lower.includes('interest') || lower.includes('inquisi')) return '🧐'; 
    if (lower.includes('surprise') || lower.includes('shock') || lower.includes('amaz')) return '😲'; 
    if (lower.includes('anticipat') || lower.includes('eager')) return '🫣'; 
    if (lower.includes('overwhelm')) return '🤯'; 
    if (lower.includes('indiffer') || lower.includes('apathy')) return '😐'; 
    
    return '✨'; 
  };

  const getSentimentIcon = (s: Sentiment) => {
    if (s === Sentiment.Positive) return <Smile className="w-4 h-4 mr-1"/>;
    if (s === Sentiment.Negative) return <Frown className="w-4 h-4 mr-1"/>;
    return <Meh className="w-4 h-4 mr-1"/>;
  };

  // --- Render ---

  return (
    <div className="space-y-8 font-sans text-slate-800">
      
      {/* Header Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <span className="bg-sky-100 text-sky-800 text-xs font-semibold px-2.5 py-0.5 rounded border border-sky-200">Gemini 2.5 Flash</span>
          <span className="bg-indigo-100 text-indigo-800 text-xs font-semibold px-2.5 py-0.5 rounded border border-indigo-200">Advanced NLP</span>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-black rounded-lg text-sm font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all">
            <Download className="w-4 h-4" /> CSV
          </button>
          <button onClick={exportJSON} className="flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-black rounded-lg text-sm font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all">
            <FileJson className="w-4 h-4" /> JSON
          </button>
          <button onClick={exportPDF} className="flex items-center gap-1 px-3 py-1.5 bg-white border-2 border-black rounded-lg text-sm font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all">
            <FileText className="w-4 h-4" /> PDF
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { title: 'TOTAL ANALYZED', value: totalAnalyzed, sub: 'Text segments', icon: <FileText className="w-6 h-6"/>, color: 'bg-blue-100' },
          { title: 'AVG. CONFIDENCE', value: `${avgConfidence.toFixed(0)}%`, sub: 'Model certainty', icon: <Activity className="w-6 h-6"/>, color: 'bg-green-100' },
          { title: 'SARCASM DETECTED', value: sarcasmCount, sub: 'Potential irony', icon: <Sparkles className="w-6 h-6"/>, color: 'bg-purple-100' },
          { title: 'NEGATIVE RATE', value: `${negativeRate.toFixed(0)}%`, sub: 'Critical feedback', icon: <AlertCircle className="w-6 h-6"/>, color: 'bg-red-100' },
        ].map((m, i) => (
          <div key={i} className="bg-white border-2 border-black rounded-xl p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">{m.title}</p>
              <h3 className="text-3xl font-black text-slate-900">{m.value}</h3>
              <p className="text-xs text-slate-600 mt-1 font-medium">{m.sub}</p>
            </div>
            <div className={`p-3 rounded-lg border-2 border-black ${m.color}`}>
              {m.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Input Section */}
      <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
          <Terminal className="w-5 h-5 text-indigo-600" />
          {mode === 'single' ? 'Analyze Text' : 'Batch File Upload'}
        </h3>

        <div className="mb-4">
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Source Label (Optional)</label>
          <input 
            type="text" 
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
            placeholder='e.g., "Twitter", "Email", "Survey 2024"'
            className="w-full md:w-1/3 bg-slate-800 text-white px-4 py-2 rounded-lg border-2 border-slate-700 focus:outline-none focus:border-indigo-500 text-sm"
          />
          <p className="text-[10px] text-slate-400 mt-1">Use this to group and compare results. Different labels create separate groups in the comparison chart.</p>
        </div>

        {mode === 'single' ? (
          <div className="space-y-3">
            <textarea
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Type or paste text here to analyze sentiment, emotion, and sarcasm..."
              className="w-full h-24 p-4 bg-slate-50 rounded-lg border-2 border-slate-200 focus:border-indigo-500 focus:bg-white transition-all outline-none resize-none font-medium text-slate-700"
            />
            <div className="flex justify-end">
               <button
                onClick={handleSingleAnalyze}
                disabled={isProcessing || !manualInput.trim()}
                className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white border-2 border-black rounded-lg font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4"/>}
                Run Analysis
              </button>
            </div>
          </div>
        ) : (
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".csv,.txt" />
            <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="font-bold text-slate-700">Click to upload CSV or TXT</p>
            <p className="text-sm text-slate-500">Max 50 lines per batch. <br/><span className="text-indigo-600">Upload multiple files to automatically generate a comparison!</span></p>
            {isProcessing && <div className="mt-4 flex justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>}
          </div>
        )}
      </div>

      {/* Active Sources Management */}
      {uniqueSources.length > 0 && (
        <div className="bg-white border-2 border-black rounded-xl p-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <h3 className="text-sm font-bold uppercase text-slate-500 mb-3 flex items-center gap-2">
            <Layers className="w-4 h-4"/> Active Data Sources
          </h3>
          <div className="flex flex-wrap gap-2">
            {uniqueSources.map(source => (
              <div key={source} className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-1.5 text-sm font-bold text-indigo-900">
                <span>{source}</span>
                <span className="text-xs font-normal text-indigo-600 bg-white px-1.5 rounded border border-indigo-100">
                  {results.filter(r => r.source === source).length} items
                </span>
                <button 
                  onClick={() => deleteSource(source)}
                  className="ml-1 hover:bg-red-100 hover:text-red-600 rounded p-0.5 transition-colors"
                  title={`Remove ${source}`}
                >
                  <X className="w-3 h-3"/>
                </button>
              </div>
            ))}
          </div>
          {uniqueSources.length === 1 && (
             <p className="text-xs text-slate-400 mt-3 flex items-center gap-1">
               <GitCompare className="w-3 h-3"/> Tip: Add another source label above and analyze more text to see a comparison chart!
             </p>
          )}
        </div>
      )}

      {/* Comparison Chart */}
      {showComparison && (
        <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
           <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><GitCompare className="w-5 h-5"/> Comparative Analysis</h3>
           <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="source" tick={{fontSize: 12, fontWeight: 600}} />
                  <YAxis />
                  <RechartsTooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: '2px solid black' }} />
                  <Legend />
                  <Bar dataKey={Sentiment.Positive} fill={COLORS[Sentiment.Positive]} name="Positive" stroke="black" strokeWidth={1} radius={[4,4,0,0]} />
                  <Bar dataKey={Sentiment.Negative} fill={COLORS[Sentiment.Negative]} name="Negative" stroke="black" strokeWidth={1} radius={[4,4,0,0]} />
                  <Bar dataKey={Sentiment.Neutral} fill={COLORS[Sentiment.Neutral]} name="Neutral" stroke="black" strokeWidth={1} radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
           </div>
        </div>
      )}

      {/* Standard Charts */}
      {results.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Activity className="w-5 h-5"/> Overall Distribution</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sentimentData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={2}>
                    {sentimentData.map((entry, index) => <Cell key={index} fill={COLORS[entry.name as Sentiment]} strokeWidth={2} stroke="black" />)}
                  </Pie>
                  <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '2px solid black', boxShadow: '4px 4px 0px 0px rgba(0,0,0,0.1)' }} />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
             <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Sparkles className="w-5 h-5"/> Top Emotions</h3>
             <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emotionData} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={80} tick={{fontSize: 12, fontWeight: 600}} />
                  <RechartsTooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: '2px solid black' }} />
                  <Bar dataKey="value" fill="#0ea5e9" radius={[0, 4, 4, 0]} barSize={20} stroke="black" strokeWidth={1} />
                </BarChart>
              </ResponsiveContainer>
             </div>
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="bg-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
        
        {/* Filter Bar */}
        <div className="p-4 bg-sky-50 border-b-2 border-black flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500"/>
            <span className="font-bold text-sm">Filters:</span>
          </div>
          <div className="flex gap-2">
            {(['All', 'Positive', 'Negative', 'Neutral'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 text-xs font-bold rounded-full border-2 transition-all ${
                  filter === f 
                    ? 'bg-slate-800 text-white border-slate-800' 
                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-800'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button 
            onClick={() => { setResults([]); setFilter('All'); }}
            className="ml-auto text-xs font-bold text-red-600 flex items-center gap-1 border border-red-200 bg-red-50 px-3 py-1 rounded hover:bg-red-100"
          >
             <Trash2 className="w-3 h-3"/> Reset Data
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-sky-200 text-xs uppercase font-black border-b-2 border-black text-slate-800">
              <tr>
                <th className="px-6 py-4">Source</th>
                <th className="px-6 py-4">Sentiment</th>
                <th className="px-6 py-4">Emotion</th>
                <th className="px-6 py-4">Score</th>
                <th className="px-6 py-4 w-1/3">Analysis & Keywords</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredResults.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 font-medium">
                    No results found. Start analyzing above!
                  </td>
                </tr>
              ) : (
                filteredResults.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 group">
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-2 px-2 py-1 rounded bg-white border border-slate-200 text-xs font-bold text-slate-600 shadow-sm">
                        <Filter className="w-3 h-3 text-slate-400"/> {r.source}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-lg border-2 text-xs font-bold shadow-sm ${
                        r.sentiment === Sentiment.Positive ? 'bg-emerald-50 border-emerald-500 text-emerald-700' :
                        r.sentiment === Sentiment.Negative ? 'bg-rose-50 border-rose-500 text-rose-700' :
                        'bg-slate-50 border-slate-400 text-slate-600'
                      }`}>
                        {getSentimentIcon(r.sentiment)} {r.sentiment}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-2 px-3 py-1 bg-white border-2 border-indigo-100 text-indigo-900 rounded-lg text-xs font-bold shadow-sm">
                        <span className="text-base">{getEmoji(r.emotion)}</span> {r.emotion}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-24">
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span>{(r.confidence * 100).toFixed(0)}%</span>
                        </div>
                        <div className="h-2 w-full bg-slate-200 rounded-full border border-slate-300 overflow-hidden">
                          <div 
                            className={`h-full ${r.confidence > 0.8 ? 'bg-emerald-500' : 'bg-amber-400'}`} 
                            style={{width: `${r.confidence * 100}%`}}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-slate-800 leading-relaxed">
                          {r.text.split(' ').map((word, i) => {
                             const cleanWord = word.toLowerCase().replace(/[^a-z0-9]/g, '');
                             const isKeyword = r.keywords.some((k: string) => k.toLowerCase().includes(cleanWord));
                             return isKeyword 
                               ? <span key={i} className="bg-emerald-100 border-b-2 border-emerald-400 px-0.5 mx-0.5 rounded-sm">{word} </span>
                               : word + ' ';
                          })}
                        </p>
                        <div className="flex items-start gap-2 text-xs text-slate-500 bg-slate-50 p-2 rounded border-l-4 border-sky-400">
                          <Sparkles className="w-3 h-3 mt-0.5 text-sky-500 shrink-0"/>
                          <span className="italic">{r.explanation}</span>
                        </div>
                        {r.isSarcastic && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                            <Sparkles className="w-3 h-3"/> Sarcasm Detected
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button className="p-1.5 hover:bg-slate-200 rounded text-slate-500" title="Copy Text" onClick={() => navigator.clipboard.writeText(r.text)}>
                           <Copy className="w-4 h-4"/>
                         </button>
                         <button className="p-1.5 hover:bg-red-100 rounded text-red-500" title="Delete" onClick={() => deleteResult(r.id)}>
                           <Trash2 className="w-4 h-4"/>
                         </button>
                       </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};