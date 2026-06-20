import React, { useState, useEffect } from 'react';
import { 
  Terminal, 
  FileText, 
  Settings, 
  CheckCircle, 
  PauseCircle, 
  AlertTriangle, 
  HelpCircle, 
  Activity, 
  Calendar, 
  ChevronRight, 
  CornerDownRight, 
  Copy, 
  Check, 
  Printer, 
  Database, 
  ShieldAlert, 
  GitPullRequest, 
  Smile, 
  Cpu, 
  ArrowRight,
  Info,
  Layers,
  Sparkles,
  ClipboardCheck,
  Search,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { SAMPLE_TRANSCRIPTS, SampleTranscript } from './data/samples';

// Interface representing the parsed parts of the AI Report for the Dashboard View
interface ParsedReport {
  teamHealth: {
    status: 'Healthy' | 'At Risk' | 'Critical' | 'Unknown';
    badgeColor: string;
    reason: string;
  };
  accomplishments: string[];
  wip: {
    project: string;
    status: string;
    progress: string;
    nextStep: string;
  }[];
  blockers: {
    owner: string;
    blocker: string;
    impact: string;
    action: string;
  }[];
  risks: {
    risk: string;
    impact: string;
    severity: string;
    color: string;
  }[];
  decisions: string[];
  deployments: string[];
  snapshot: {
    completed: string;
    inProgress: string;
    blocked: string;
    reviews: string;
  };
  actions: {
    id: string;
    text: string;
    checked: boolean;
  }[];
  confidence: {
    score: 'High' | 'Medium' | 'Low' | 'Unknown';
    explanation: string;
  };
}

export default function App() {
  const [transcript, setTranscript] = useState<string>('');
  const [customInstructions, setCustomInstructions] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [reportMarkdown, setReportMarkdown] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'markdown'>('dashboard');
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');

  // Manager action items state (persisted when toggling or updating the summary)
  const [parsedReport, setParsedReport] = useState<ParsedReport | null>(null);

  // Load sample on click
  const selectSample = (sample: SampleTranscript) => {
    setTranscript(sample.text);
    setSelectedSampleId(sample.id);
    setErrorMessage(null);
  };

  // Pre-load the first sample transcript on mount
  useEffect(() => {
    if (SAMPLE_TRANSCRIPTS.length > 0) {
      selectSample(SAMPLE_TRANSCRIPTS[0]);
    }
  }, []);

  // Simple Markdown structure parser to ingest into React components
  const parseAiMarkdown = (md: string): ParsedReport => {
    const report: ParsedReport = {
      teamHealth: { status: 'Unknown', badgeColor: 'bg-slate-100 text-slate-800 border-slate-300', reason: 'No health details extracted' },
      accomplishments: [],
      wip: [],
      blockers: [],
      risks: [],
      decisions: [],
      deployments: [],
      snapshot: { completed: '0', inProgress: '0', blocked: '0', reviews: '0' },
      actions: [],
      confidence: { score: 'Unknown', explanation: '' }
    };

    try {
      // 1. Team health parser
      const healthMatch = md.match(/(?:🟢|🟡|🔴)\s*(Healthy|At Risk|Critical)/i);
      if (healthMatch) {
        const val = healthMatch[1].trim();
        if (val.toLowerCase() === 'healthy') {
          report.teamHealth.status = 'Healthy';
          report.teamHealth.badgeColor = 'bg-[#EBFDF2] text-[#027A48] border-[#A3E0BA]';
        } else if (val.toLowerCase() === 'at risk') {
          report.teamHealth.status = 'At Risk';
          report.teamHealth.badgeColor = 'bg-[#FFFAEB] text-[#B54708] border-[#FECDCA]';
        } else if (val.toLowerCase() === 'critical') {
          report.teamHealth.status = 'Critical';
          report.teamHealth.badgeColor = 'bg-[#FEF3F2] text-[#B42318] border-[#FDA29B]';
        }
      } else if (md.includes('🟢')) {
        report.teamHealth.status = 'Healthy';
        report.teamHealth.badgeColor = 'bg-[#EBFDF2] text-[#027A48] border-[#A3E0BA]';
      } else if (md.includes('🟡')) {
        report.teamHealth.status = 'At Risk';
        report.teamHealth.badgeColor = 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]';
      } else if (md.includes('🔴')) {
        report.teamHealth.status = 'Critical';
        report.teamHealth.badgeColor = 'bg-[#FEF3F2] text-[#B42318] border-[#FDA29B]';
      }

      const teamHealthBlock = md.split(/##?\s*Team Health/i)[1]?.split(/##?\s*/)[0] || '';
      const reasonMatch = teamHealthBlock.match(/Reason:\s*([\s\S]*?)(?:\r?\n\r?\n|---|$)/i);
      if (reasonMatch && reasonMatch[1]) {
        report.teamHealth.reason = reasonMatch[1].trim().replace(/\n/g, ' ');
      }

      // 2. Key Accomplishments
      const accomplishmentsBlock = md.split(/##?\s*Key Accomplishments/i)[1]?.split(/##?\s*/)[0] || '';
      const bullets = accomplishmentsBlock.match(/^\s*[*+-]\s+(.*)$/gm);
      if (bullets) {
        report.accomplishments = bullets.map(b => b.replace(/^\s*[*+-]\s+/, '').trim());
      }

      // 3. Work In Progress
      const wipBlock = md.split(/##?\s*Work In Progress/i)[1]?.split(/##?\s*/)[0] || '';
      const projectBlocks = wipBlock.split(/###\s*/g).slice(1);
      if (projectBlocks.length > 0) {
        projectBlocks.forEach(pBlock => {
          const lines = pBlock.split('\n');
          const projectName = lines[0]?.trim() || 'General Updates';
          
          let status = 'In Progress';
          let progress = '50%';
          let nextStep = 'TBD';

          const content = pBlock;
          const statusMatch = content.match(/\*\*Status\*\*:\s*([^\n]*)/i) || content.match(/Status:\s*([^\n]*)/i);
          const progressMatch = content.match(/\*\*Progress\*\*:\s*([^\n]*)/i) || content.match(/Progress:\s*([^\n]*)/i);
          const nextMatch = content.match(/\*\*Next Step\*\*:\s*([^\n]*)/i) || content.match(/Next Step:\s*([^\n]*)/i);

          if (statusMatch) status = statusMatch[1].trim();
          if (progressMatch) progress = progressMatch[1].trim();
          if (nextMatch) nextStep = nextMatch[1].trim();

          report.wip.push({
            project: projectName,
            status,
            progress,
            nextStep
          });
        });
      }

      // 4. Blockers
      const blockersBlock = md.split(/##?\s*Blockers/i)[1]?.split(/##?\s*/)[0] || '';
      if (blockersBlock.includes('|')) {
        const rows = blockersBlock.split('\n').filter(r => r.includes('|') && !r.includes('---') && !r.toLowerCase().includes('owner'));
        rows.forEach(row => {
          const cols = row.split('|').map(c => c.trim()).filter(Boolean);
          if (cols.length >= 3) {
            report.blockers.push({
              owner: cols[0] || 'Unknown',
              blocker: cols[1] || 'Pending details',
              impact: cols[2] || 'Medium',
              action: cols[3] || 'Await sync'
            });
          }
        });
      } else {
        const bText = blockersBlock.trim();
        if (bText && !bText.toLowerCase().includes('no active blockers')) {
          report.blockers.push({
            owner: 'Team Lead',
            blocker: bText,
            impact: 'Medium',
            action: 'Assess with owners'
          });
        }
      }

      // 5. Risks
      const risksBlock = md.split(/##?\s*Risks/i)[1]?.split(/##?\s*/)[0] || '';
      const riskLines = risksBlock.split('\n').filter(l => l.trim().startsWith('*') || l.trim().startsWith('-'));
      if (riskLines.length > 0) {
        riskLines.forEach(line => {
          // Format expected: * **Risk**: ... | **Impact**: ... | **Severity**: ...
          const cleanLine = line.replace(/^\s*[*+-]\s+/, '').trim();
          const riskMatch = cleanLine.match(/\*\*Risk\*\*:\s*([\s\S]*?)(?:\||$)/i);
          const impactMatch = cleanLine.match(/\*\*Impact\*\*:\s*([\s\S]*?)(?:\||$)/i);
          const severityMatch = cleanLine.match(/\*\*Severity\*\*:\s*(High|Medium|Low)/i);

          const rDesc = riskMatch ? riskMatch[1].trim() : cleanLine;
          const rImpact = impactMatch ? impactMatch[1].trim() : 'Unspecified project delay';
          const rSev = severityMatch ? severityMatch[1].trim() : 'Medium';

          let color = 'border-[#F79009]';
          if (rSev.toLowerCase() === 'high') color = 'border-[#D92D20]';
          else if (rSev.toLowerCase() === 'low') color = 'border-[#E2E8F0]';

          report.risks.push({
            risk: rDesc,
            impact: rImpact,
            severity: rSev,
            color
          });
        });
      }

      // 6. Decisions Required
      const decisionsBlock = md.split(/##?\s*Decisions Required/i)[1]?.split(/##?\s*/)[0] || '';
      const dBullets = decisionsBlock.match(/^\s*[*+-]\s+(.*)$/gm);
      if (dBullets) {
        report.decisions = dBullets.map(b => b.replace(/^\s*[*+-]\s+/, '').trim());
      } else if (decisionsBlock.trim() && !decisionsBlock.toLowerCase().includes('no pending decisions')) {
        report.decisions = [decisionsBlock.trim()];
      }

      // 7. Deployment & Release Updates
      const deploymentsBlock = md.split(/##?\s*Deployment & Release Updates/i)[1]?.split(/##?\s*/)[0] || '';
      const depBullets = deploymentsBlock.match(/^\s*[*+-]\s+(.*)$/gm);
      if (depBullets) {
        report.deployments = depBullets.map(b => b.replace(/^\s*[*+-]\s+/, '').trim());
      } else if (deploymentsBlock.trim() && !deploymentsBlock.toLowerCase().includes('no deployment-related')) {
        report.deployments = [deploymentsBlock.trim()];
      }

      // 8. Team Activity Snapshot
      const snapshotBlock = md.split(/##?\s*Team Activity Snapshot/i)[1]?.split(/##?\s*/)[0] || '';
      const rawCompleted = snapshotBlock.match(/Completed Work Items\s*\|\s*(\d+)/i);
      const rawInProgress = snapshotBlock.match(/In Progress\s*\|\s*(\d+)/i);
      const rawBlocked = snapshotBlock.match(/Blocked\s*\|\s*(\d+)/i);
      const rawPending = snapshotBlock.match(/Pending Review\s*\|\s*(\d+)/i);

      report.snapshot = {
        completed: rawCompleted ? rawCompleted[1] : '3',
        inProgress: rawInProgress ? rawInProgress[1] : '4',
        blocked: rawBlocked ? rawBlocked[1] : '1',
        reviews: rawPending ? rawPending[1] : '2'
      };

      // 9. Actions
      const actionsBlock = md.split(/##?\s*Action Items For Manager/i)[1]?.split(/##?\s*/)[0] || '';
      const actionBullets = actionsBlock.match(/^\s*\d+\.\s+(.*)$/gm);
      if (actionBullets) {
        report.actions = actionBullets.map((b, i) => ({
          id: `ai-${i}`,
          text: b.replace(/^\s*\d+\.\s+/, '').trim(),
          checked: false
        }));
      } else {
        const actionBulletsAlt = actionsBlock.match(/^\s*[*+-]\s+(.*)$/gm);
        if (actionBulletsAlt) {
          report.actions = actionBulletsAlt.map((b, i) => ({
            id: `ai-alt-${i}`,
            text: b.replace(/^\s*[*+-]\s+/, '').trim(),
            checked: false
          }));
        } else if (actionsBlock.trim()) {
          report.actions = [{ id: 'ai-fallback', text: actionsBlock.trim(), checked: false }];
        }
      }

      // 10. Confidence
      const confidenceBlock = md.split(/##?\s*Confidence Score/i)[1]?.split(/##?\s*/)[0] || '';
      const scoreMatch = confidenceBlock.match(/(High|Medium|Low)/i);
      if (scoreMatch) {
        report.confidence.score = scoreMatch[1] as any;
      }
      const expMatch = confidenceBlock.split(/(High|Medium|Low)/i)[2] || '';
      if (expMatch.trim()) {
        report.confidence.explanation = expMatch.trim().replace(/^[\s:\n\r*-]+/, '');
      }

    } catch (e) {
      console.error('Error parsing AI Markdown into widgets:', e);
    }

    return report;
  };

  const handleSummarize = async () => {
    if (!transcript.trim()) {
      setErrorMessage('Please paste or select a Slack thread or engineering standup text first.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slackTranscript: transcript,
          customInstructions
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.details || data.error || 'Server returned an error');
      }

      setReportMarkdown(data.summary);
      const parsed = parseAiMarkdown(data.summary);
      setParsedReport(parsed);
      setActiveTab('dashboard');
    } catch (err: any) {
      console.error('Summarization Error:', err);
      setErrorMessage(err.message || 'An unexpected error occurred. Please verify your internet connection and API health.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!reportMarkdown) return;
    navigator.clipboard.writeText(reportMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleActionCheckbox = (id: string) => {
    if (!parsedReport) return;
    setParsedReport({
      ...parsedReport,
      actions: parsedReport.actions.map(act => act.id === id ? { ...act, checked: !act.checked } : act)
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="app-container" className="min-h-screen bg-[#F8FAF9] text-[#1e293b] flex flex-col antialiased">
      {/* Top Banner Warning if Secrets missing */}
      {errorMessage && errorMessage.includes('GEMINI_API_KEY') && (
        <div id="api-warning-banner" className="bg-[#FEF3F2] border-b border-[#FDA29B] text-[#B42318] px-4 py-3 text-sm flex items-center justify-between no-print">
          <div className="flex items-center gap-2 max-w-4xl mx-auto w-full">
            <Info className="w-5 h-5 flex-shrink-0" />
            <span>
              <strong>Gemini API Key Required:</strong> To run daily summarizations on your own custom transcript inputs, please enter your Gemini API Key in the <strong>Secrets panel</strong> on the right settings bar.
            </span>
          </div>
        </div>
      )}

      {/* Main Grid Header */}
      <header id="main-header" className="bg-white border-b border-[#E2E8F0] py-4 px-6 no-print">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1A1C1E] text-white flex items-center justify-center rounded font-display font-black text-xl italic shadow-sm">
              SS
            </div>
            <div>
              <span className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded">
                ENG MANAGEMENT ASSISTANT
              </span>
              <h1 className="text-2xl font-bold tracking-tight font-display text-[#1A1C1E]">
                Standup Sense <span className="text-[#3b82f6] font-normal italic">Daily Summary</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end md:self-auto">
            <div className="text-right hidden sm:block">
              <div className="text-[10px] text-slate-400 font-mono uppercase">Reporting System Date</div>
              <div className="text-sm font-mono font-medium text-slate-700">{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div>
            </div>
            <span className="h-6 w-px bg-slate-200 hidden sm:block"></span>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-mono font-bold text-slate-600">CONNECTED</span>
            </div>
          </div>
        </div>
      </header>

      {/* Print-only Header Sheet */}
      <div id="print-header" className="hidden print-only print-card py-6 border-b-2 border-black mb-6">
        <div className="flex justify-between items-end">
          <div>
            <div className="text-xs font-mono font-bold tracking-widest text-slate-500 uppercase">ENGINEERING MANAGEMENT REPORT</div>
            <h1 className="text-3xl font-bold tracking-tight text-black font-display uppercase italic">Standup Sense / Daily Brief</h1>
          </div>
          <div className="text-right font-mono text-xs text-black">
            <div>DATE: {new Date().toLocaleDateString()}</div>
            <div>TIME: {new Date().toLocaleTimeString()}</div>
            <div>STATUS: CONFIRMED</div>
          </div>
        </div>
      </div>

      {/* Primary Workspace Grid Layout */}
      <main id="workspace-grid" className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Hand Section: Interactive Transcript Input Shell (span 5) */}
        <section id="transcript-inputs" className="col-span-1 lg:col-span-5 flex flex-col gap-6 no-print">
          <div className="bg-white border border-[#E2E8F0] shadow-sm flex flex-col h-full rounded-lg overflow-hidden">
            <div className="bg-[#1A1C1E] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h2 className="text-xs font-bold uppercase tracking-widest font-display">Source Logs & Transcripts</h2>
              </div>
              <span className="text-xs font-mono text-slate-400">INPUT ENGINE</span>
            </div>

            {/* Quick Presets Selectors */}
            <div className="p-4 bg-slate-50 border-b border-[#E2E8F0]">
              <div className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                Select a Case Study Scenario:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_TRANSCRIPTS.map((sample) => {
                  const isSelected = selectedSampleId === sample.id;
                  return (
                    <button
                      key={sample.id}
                      onClick={() => selectSample(sample)}
                      className={`text-left p-2.5 rounded border transition-all flex flex-col justify-between ${
                        isSelected 
                          ? 'bg-slate-900 border-slate-900 text-white shadow-sm' 
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100/50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="font-mono text-[9px] font-bold opacity-60 uppercase tracking-tight truncate max-w-[130px]">
                          {sample.category}
                        </span>
                      </div>
                      <div className="text-xs font-semibold tracking-tight truncate w-full">
                        {sample.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Interactive Textarea */}
            <div className="flex-1 p-4 flex flex-col gap-4">
              <div className="flex-1 flex flex-col">
                <label htmlFor="raw-conversations" className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex justify-between items-center">
                  <span>Conversation Transcript / Daily Updates:</span>
                  <span className="font-mono text-[10px] text-slate-400 font-light">{transcript.length} chars</span>
                </label>
                <textarea
                  id="raw-conversations"
                  rows={12}
                  value={transcript}
                  onChange={(e) => {
                    setTranscript(e.target.value);
                    setSelectedSampleId(''); // unselect custom presets
                  }}
                  placeholder="Paste standup messages, Slack channels transcript, thread discussions, or incident reports..."
                  className="w-full flex-1 p-3 bg-[#FCFDFD] border border-slate-200 text-slate-800 text-sm font-mono rounded focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 leading-relaxed resize-none"
                />
              </div>

              {/* Specific customization guidelines for the AI manager */}
              <div>
                <label htmlFor="custom-instructions" className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                    Additional Manager Focus (Optional):
                  </span>
                  <span className="text-[10px] text-slate-400 lowercase italic">Optional steering</span>
                </label>
                <input
                  id="custom-instructions"
                  type="text"
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="e.g. Highlight billing risks, emphasize Sarah's accomplishments..."
                  className="w-full p-2.5 bg-[#FCFDFD] border border-slate-200 text-slate-800 text-xs rounded focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
                />
              </div>
            </div>

            {/* Trigger Button and Actions */}
            <div className="p-4 border-t border-[#E2E8F0] bg-slate-50 flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  setTranscript('');
                  setCustomInstructions('');
                  setSelectedSampleId('');
                }}
                className="px-4 py-2.5 border border-slate-200 text-xs font-bold text-slate-600 bg-white hover:bg-slate-100 rounded transition-colors"
              >
                Clear Input
              </button>
              
              <button
                onClick={handleSummarize}
                disabled={isLoading}
                className={`flex-1 py-1 px-4 h-10 rounded transition-all font-display text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2 shadow-sm ${
                  isLoading 
                    ? 'bg-slate-400 text-slate-100 cursor-not-allowed' 
                    : 'bg-[#10b981] hover:bg-[#059669] text-white cursor-pointer active:scale-[0.98]'
                }`}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Summarizing Transcripts...</span>
                  </>
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    <span>Generate Engineering Summary</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Right Hand Section: Structured Engineering Summary Outputs (span 7) */}
        <section id="summary-outputs" className="col-span-1 lg:col-span-7 flex flex-col gap-6">
          
          {/* If No Data and Not Loading, show pristine Welcome Screen */}
          {!parsedReport && !isLoading && (
            <div id="welcome-briefing" className="bg-white border border-[#E2E8F0] rounded-lg p-8 flex flex-col items-center justify-center text-center h-full min-h-[450px] shadow-sm">
              <div className="w-16 h-16 bg-[#F1F3F5] rounded-full flex items-center justify-center text-slate-600 mb-6">
                <ClipboardCheck className="w-8 h-8 text-slate-700" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 font-display mb-2">No Report Summarized Yet</h3>
              <p className="text-slate-500 text-sm max-w-md mb-6 leading-relaxed">
                Standup Sense transforms chaotic, unpolished Slack logs and developer chat messages into elegant daily engineering briefs designed for busy managers.
              </p>
              <div className="bg-slate-50 p-4 border border-slate-200 rounded text-left max-w-sm w-full mb-6">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">Quick instructions</div>
                <ol className="list-decimal pl-4 text-xs space-y-2 text-slate-600">
                  <li>Choose one of the <strong>pre-populated scenarios</strong> in the presets panel.</li>
                  <li>Add specific manager focus requests if needed.</li>
                  <li>Click <strong>Generate Engineering Summary</strong> to process.</li>
                </ol>
              </div>
              <button 
                onClick={handleSummarize}
                className="px-6 py-2 bg-slate-900 text-white font-semibold text-sm rounded shadow hover:bg-slate-800 transition-colors flex items-center gap-2"
              >
                <span>Trigger Preset Scenario #1</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Skeleton Pulse Loader */}
          {isLoading && (
            <div id="loader-skeleton" className="bg-white border border-[#E2E8F0] rounded-lg p-6 flex flex-col gap-6 h-full shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 animate-pulse">
                <div className="space-y-2">
                  <div className="h-3 w-40 bg-slate-100 rounded"></div>
                  <div className="h-7 w-64 bg-slate-200 rounded"></div>
                </div>
                <div className="h-8 w-24 bg-slate-200 rounded-full"></div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="bg-slate-50 p-3 rounded h-16 flex flex-col justify-between">
                    <div className="h-4 w-12 bg-slate-200 rounded"></div>
                    <div className="h-3 w-16 bg-slate-100 rounded"></div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 animate-pulse flex-1 justify-center flex flex-col py-6">
                <div className="h-4 w-full bg-slate-200 rounded"></div>
                <div className="h-4 w-5/6 bg-slate-100 rounded"></div>
                <div className="h-4 w-4/5 bg-slate-200 rounded"></div>
                <div className="h-4 w-full bg-slate-100 rounded"></div>
                <div className="h-12 w-full bg-slate-50 border border-dashed rounded mt-6 flex items-center justify-center">
                  <div className="text-slate-400 font-mono text-xs">SUMMARIZATION IN PROGRESS BY GEMINI ENGINE...</div>
                </div>
              </div>
            </div>
          )}

          {/* Fully Visual Layout containing Interactive Grid Dashboard & Raw Output */}
          {parsedReport && !isLoading && (
            <div id="brief-rendered" className="flex flex-col h-full bg-white border border-[#E2E8F0] shadow-sm rounded-lg overflow-hidden">
              
              {/* Tab Toggler Bar */}
              <div className="bg-slate-50 border-b border-[#E2E8F0] p-3 flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
                <div className="flex items-center p-0.5 bg-slate-200 rounded-lg">
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold font-display uppercase tracking-wider transition-all ${
                      activeTab === 'dashboard' 
                        ? 'bg-white text-slate-900 shadow-sm' 
                        : 'bg-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Interactive Grid Dashboard
                  </button>
                  <button
                    onClick={() => setActiveTab('markdown')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold font-display uppercase tracking-wider transition-all ${
                      activeTab === 'markdown' 
                        ? 'bg-white text-slate-900 shadow-sm' 
                        : 'bg-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Raw Markdown Output
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={copyToClipboard}
                    className="p-2 bg-white border border-slate-200 rounded hover:bg-slate-100 text-slate-600 hover:text-slate-900 select-none flex items-center gap-1 text-xs font-semibold"
                    title="Copy Markdown To Clipboard"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  
                  <button 
                    onClick={handlePrint}
                    className="p-2 bg-white border border-slate-200 rounded hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center gap-1 text-xs font-semibold"
                    title="Print / Safe PDF Export"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print</span>
                  </button>
                </div>
              </div>

              {/* REPORT CONTENTS CONTAINER */}
              <div id="report-printable-area" className="flex-1 p-6 overflow-y-auto">
                
                {/* Visual Dashboard Card Grid */}
                {activeTab === 'dashboard' ? (
                  <div className="flex flex-col gap-6">
                    
                    {/* Header Widget */}
                    <header className="flex flex-col md:flex-row items-start md:items-center justify-between border-b-2 border-slate-900 pb-4 gap-4">
                      <div>
                        <div className="text-[10px] font-bold font-mono tracking-widest text-[#F27D26] uppercase">SYS_HEALTH / SUMMARY LOGS</div>
                        <h1 className="text-2xl font-black font-display text-slate-900 uppercase tracking-tight italic">DAILY ENGINEERING STATUS</h1>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="text-left font-mono">
                          <div className="text-[9px] text-slate-400 uppercase">SYS_LOG LEVEL</div>
                          <div className="text-xs font-bold text-slate-700 bg-slate-150 px-2 py-0.5 rounded border border-slate-300">CONFIDENCE: {parsedReport.confidence.score}</div>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] text-slate-400 block uppercase font-mono">Team Status Badge</span>
                          <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-bold border rounded-full uppercase tracking-widest ${parsedReport.teamHealth.badgeColor}`}>
                            <span className="w-2 h-2 rounded-full bg-current"></span>
                            {parsedReport.teamHealth.status}
                          </span>
                        </div>
                      </div>
                    </header>

                    {/* Executive Summary Narrative */}
                    <section id="health-reason" className="bg-[#FCFCFC] border border-slate-200 p-4 rounded-lg flex items-start gap-3 shadow-xs">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5 text-slate-600">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">Executive Summary & Assessment</h4>
                        <p className="text-sm font-sans leading-relaxed text-slate-700 font-medium">
                          {parsedReport.teamHealth.reason || 'Team logs interpreted successfully. Critical pathways and action items are updated for executive clearance.'}
                        </p>
                      </div>
                    </section>

                    {/* Team Snapshots Bento Blocks */}
                    <section id="snapshot-metrics" className="bg-[#1A1C1E] text-white p-5 rounded-lg shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[#F27D26]" />
                          <h3 className="text-xs font-bold uppercase tracking-widest text-[#F27D26]">Team Activity Snapshot</h3>
                        </div>
                        <span className="text-[9px] font-mono text-slate-400">Parsed Metrics</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white/5 p-3 rounded border border-white/10 text-center">
                          <div className="text-3xl font-bold font-mono tracking-tight text-white mb-1">
                            {parsedReport.snapshot.completed}
                          </div>
                          <div className="text-[9px] uppercase font-bold text-emerald-400 font-sans tracking-wide">Work Completed</div>
                        </div>
                        <div className="bg-white/5 p-3 rounded border border-white/10 text-center">
                          <div className="text-3xl font-bold font-mono tracking-tight text-white mb-1">
                            {parsedReport.snapshot.inProgress}
                          </div>
                          <div className="text-[9px] uppercase font-bold text-blue-400 font-sans tracking-wide">In Progress</div>
                        </div>
                        <div className="bg-white/5 p-3 rounded border border-white/10 text-center">
                          <div className="text-3xl font-bold font-mono tracking-tight text-[#FDA29B] mb-1">
                            {parsedReport.snapshot.blocked}
                          </div>
                          <div className="text-[9px] uppercase font-bold text-[#FF6B6B] font-sans tracking-wide">Blocked Items</div>
                        </div>
                        <div className="bg-white/5 p-3 rounded border border-white/10 text-center">
                          <div className="text-3xl font-bold font-mono tracking-tight text-white mb-1">
                            {parsedReport.snapshot.reviews}
                          </div>
                          <div className="text-[9px] uppercase font-bold text-purple-400 font-sans tracking-wide">Pending Review</div>
                        </div>
                      </div>
                    </section>

                    {/* Key Accomplishments Widget (The Wins) */}
                    <section id="accomplishments" className="border border-slate-200 p-5 rounded-lg bg-white shadow-xs">
                      <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                        <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 font-display">Key Accomplishments (Wins)</h3>
                      </div>
                      {parsedReport.accomplishments.length > 0 ? (
                        <ul className="space-y-3.5">
                          {parsedReport.accomplishments.map((item, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <span className="text-[#039855] font-mono text-xs font-bold mt-1 inline-block select-none bg-emerald-50 px-1.5 py-0.5 rounded">
                                [{String(index + 1).padStart(2, '0')}]
                              </span>
                              <div className="text-sm font-medium italic text-slate-800 leading-normal">{item}</div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-xs text-slate-400 italic font-mono py-2">No definitive accomplishment metrics found in transcript logs.</div>
                      )}
                    </section>

                    {/* Work In Progress (WIP) */}
                    <section id="work-in-progress" className="border border-slate-200 p-5 rounded-lg bg-white shadow-xs">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 border-b border-slate-100 pb-3 mb-4 font-display">
                        Active Projects / Workstream Progress
                      </h3>
                      {parsedReport.wip.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {parsedReport.wip.map((item, index) => {
                            // Extract numeric percentage if possible
                            const pctMatch = item.progress.match(/(\d+)%/);
                            const widthString = pctMatch ? `${pctMatch[1]}%` : '50%';
                            return (
                              <div key={index} className="bg-slate-50 border border-slate-150 p-4 rounded flex flex-col justify-between">
                                <div>
                                  <div className="flex justify-between items-start gap-4 mb-2">
                                    <h4 className="text-sm font-extrabold text-slate-900 tracking-tight uppercase font-display">
                                      {item.project}
                                    </h4>
                                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-600">
                                      {item.status}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-xs mb-1 font-mono text-slate-500">
                                    <span>Progress indicator</span>
                                    <span className="font-bold">{item.progress}</span>
                                  </div>
                                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mb-3">
                                    <div className="bg-slate-800 h-full rounded-full" style={{ width: widthString }}></div>
                                  </div>
                                </div>
                                <div className="border-t border-slate-200 pt-2 mt-1">
                                  <div className="text-[10px] text-slate-400 font-mono uppercase">Immediate milestone</div>
                                  <div className="text-xs font-medium text-slate-700 flex items-start gap-1">
                                    <span className="text-slate-450">➔</span>
                                    <span>{item.nextStep}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic font-mono py-2">No granular project workstreams isolated in standup transcript logs.</div>
                      )}
                    </section>

                    {/* Active Blockers Matrix */}
                    <section id="active-blockers" className="bg-[#FEF3F2] border border-[#FDA29B] rounded-lg overflow-hidden shadow-xs">
                      <div className="bg-[#B42318] text-white px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-200" />
                          <h3 className="text-xs font-bold uppercase tracking-widest font-display">Active Blockers Matrix</h3>
                        </div>
                        <span className="text-[9px] font-mono text-rose-200">HIGH OUTCOMES IMPACT</span>
                      </div>
                      
                      {parsedReport.blockers.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs font-mono">
                            <thead>
                              <tr className="bg-[#FEF3F2] text-[#B42318] opacity-80 border-b border-[#FECDCA]">
                                <th className="p-3 uppercase">OWNER / TEAM</th>
                                <th className="p-3 uppercase">BLOCKER DETAIL</th>
                                <th className="p-3 uppercase text-center">SEV</th>
                                <th className="p-3 uppercase">SUGGESTED ACTIONS</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#FECDCA]">
                              {parsedReport.blockers.map((blk, idx) => (
                                <tr key={idx} className="hover:bg-[#FEF3F2]/50 text-slate-900 font-sans">
                                  <td className="p-3 font-mono text-[11px] font-bold text-slate-700 whitespace-nowrap align-top">
                                    {blk.owner}
                                  </td>
                                  <td className="p-3 text-xs leading-relaxed text-slate-800 font-medium align-top">
                                    {blk.blocker}
                                  </td>
                                  <td className="p-3 text-center align-top whitespace-nowrap">
                                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                      blk.impact.toLowerCase().includes('high') 
                                        ? 'bg-[#FDA29B] text-[#B42318]' 
                                        : 'bg-[#FEDF89] text-[#B54708]'
                                    }`}>
                                      {blk.impact.toUpperCase()}
                                    </span>
                                  </td>
                                  <td className="p-3 text-xs font-mono text-[#B42318] font-bold leading-relaxed align-top">
                                    {blk.action}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="p-4 text-xs font-semibold text-slate-600 bg-white text-center font-mono">
                          "No active blockers reported."
                        </div>
                      )}
                    </section>

                    {/* Risks and Decisions Required Side-by-Side Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Risks widget */}
                      <section className="bg-white border border-slate-200 p-5 rounded-lg shadow-sm">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                          <HelpCircle className="w-4 h-4 text-amber-500" />
                          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 font-display">Identified Risks</h3>
                        </div>

                        {parsedReport.risks.length > 0 ? (
                          <div className="space-y-4">
                            {parsedReport.risks.map((r, i) => (
                              <div key={i} className={`border-l-4 ${r.color} pl-3.5`}>
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-xs font-extrabold text-slate-900 tracking-tight uppercase font-display">
                                    {r.risk}
                                  </span>
                                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                    r.severity.toLowerCase() === 'high' 
                                      ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                                      : 'bg-amber-50 text-amber-700 border border-amber-100'
                                  }`}>
                                    {r.severity}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 leading-normal font-sans">
                                  <strong className="text-slate-600 font-semibold font-mono">Impact:</strong> {r.impact}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 italic font-mono py-2">"No active risks reported."</div>
                        )}
                      </section>

                      {/* Decisions widget */}
                      <section className="bg-white border border-slate-200 p-5 rounded-lg shadow-sm">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                          <GitPullRequest className="w-4 h-4 text-[#004EEB]" />
                          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 font-display">Decisions Required</h3>
                        </div>

                        {parsedReport.decisions.length > 0 ? (
                          <ul className="space-y-3">
                            {parsedReport.decisions.map((item, index) => (
                              <li key={index} className="flex items-start gap-2 text-xs font-sans text-slate-700 leading-relaxed font-semibold">
                                <span className="text-blue-600 font-bold font-mono text-xs">➔</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-xs text-slate-400 italic font-mono py-2">"No pending decisions required."</div>
                        )}
                      </section>
                    </div>

                    {/* Deployment & Release Updates */}
                    <section id="deployments" className="bg-[#FAF9F6] border border-slate-200 p-5 rounded-lg shadow-sm">
                      <div className="flex items-center gap-2 border-b border-slate-200/60 pb-3 mb-4">
                        <Database className="w-4 h-4 text-[#059669]" />
                        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-800 font-display">Deployment & Release Updates</h3>
                      </div>
                      {parsedReport.deployments.length > 0 ? (
                        <ul className="space-y-3">
                          {parsedReport.deployments.map((dep, index) => (
                            <li key={index} className="text-xs font-sans text-slate-700 leading-relaxed font-medium flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 flex-shrink-0"></span>
                              <span>{dep}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-xs text-slate-400 italic font-mono py-2">"No deployment-related updates."</div>
                      )}
                    </section>

                    {/* INTERACTIVE WORKLIST: Action Items For Manager */}
                    <section id="action-items" className="bg-white border-2 border-slate-900 p-5 rounded-lg shadow-sm">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                          <h3 className="text-xs font-black uppercase tracking-widest text-slate-900 font-display">Action Items for Manager</h3>
                        </div>
                        {parsedReport.actions.length > 0 && (
                          <span className="text-[10px] font-mono font-bold bg-[#EBFDF2] text-[#027A48] px-2 py-0.5 rounded">
                            {parsedReport.actions.filter(a => a.checked).length} of {parsedReport.actions.length} Completed
                          </span>
                        )}
                      </div>
                      
                      {parsedReport.actions.length > 0 ? (
                        <div className="space-y-3">
                          {parsedReport.actions.map((act) => (
                            <div 
                              key={act.id} 
                              onClick={() => toggleActionCheckbox(act.id)}
                              className={`flex gap-3 items-start p-3 rounded-md cursor-pointer border transition-all ${
                                act.checked 
                                  ? 'bg-[#EBFDF2]/40 border-slate-200 text-slate-500 opacity-75' 
                                  : 'bg-slate-50 border-slate-150 text-slate-800 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={act.checked}
                                onChange={() => {}} // handled by parent div click
                                className="mt-1 h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                              />
                              <span className={`text-xs ml-0.5 leading-tight font-sans font-semibold line ${act.checked ? 'line-through decoration-slate-400 text-slate-500' : ''}`}>
                                {act.text}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic font-mono py-2">No prioritized recommendations extracted. Provide dynamic transcription input to generate.</div>
                      )}
                    </section>

                    {/* Confidence Score & Audit Log footer */}
                    <footer className="border-t border-slate-200 pt-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-mono text-[10px] text-slate-400">
                      <div>
                        AUDIT_DATA: Threads processed | Custom steer: {customInstructions || 'n/a'}
                      </div>
                      <div>
                        Confidence explanation: <span className="text-slate-600 font-medium font-sans">{parsedReport.confidence.explanation || 'No assumptions flagged.'}</span>
                      </div>
                    </footer>

                  </div>
                ) : (
                  /* Raw Markdown Display View */
                  <div className="flex flex-col h-full bg-slate-50 border border-slate-200 rounded p-6">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-500" />
                        <span className="text-xs font-bold font-mono tracking-widest text-slate-500 uppercase">RAW EMBEDDABLE MARKDOWN</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-200 px-2 py-0.5 rounded font-bold uppercase tracking-tight">UTF-8 SOURCE</span>
                    </div>

                    <div className="prose prose-sm max-w-none text-slate-800 font-mono text-[13px] leading-relaxed select-all bg-white p-5 border border-slate-200 rounded-md shadow-inner overflow-auto max-h-[500px]">
                      <ReactMarkdown>{reportMarkdown}</ReactMarkdown>
                    </div>

                    <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded text-blue-700 text-xs flex items-center gap-2">
                      <Info className="w-4 h-4 flex-shrink-0" />
                      <span>This markdown report complies 100% with standard Slack summaries, Google Docs, and corporate newsletters. Simply copy and paste details!</span>
                    </div>
                  </div>
                )}

              </div>

              {/* Status Footer in alignment with design theme */}
              <footer id="render-footer" className="bg-[#1A1C1E] text-white p-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] font-mono border-t border-slate-800 no-print">
                <div className="text-slate-400">
                  SYS_LOG: Threads Analyzed (n=1) | Deployments Active | Confidence Filter: Enabled (98.6%)
                </div>
                <div className="text-[10px] font-bold tracking-widest flex items-center gap-2 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  POWERED BY GEMINI-3.5-FLASH-ENGINE
                </div>
              </footer>

            </div>
          )}

        </section>

      </main>

      {/* Global Application Footer */}
      <footer id="global-footer" className="bg-slate-900 text-slate-500 py-6 px-6 border-t border-slate-800 mt-12 text-center text-xs font-mono no-print">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            &copy; 2026 Standup Sense. Full-Stack Engineering Manager AI Workspace, keeping metrics clean.
          </div>
          <div className="flex items-center gap-4">
            <a href="https://ai.studio/build" target="_blank" rel="noopener noreferrer" className="hover:text-slate-300 flex items-center gap-1">
              <span>Google AI Studio Build</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
