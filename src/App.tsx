import React, { useState, useEffect, useRef } from 'react';
import {
  Briefcase,
  Search,
  Plus,
  Table as TableIcon,
  LayoutGrid,
  Download,
  Upload,
  Settings,
  ExternalLink,
  Globe,
  Mail,
  Linkedin,
  Calendar,
  DollarSign,
  FileText,
  Edit2,
  Trash2,
  HelpCircle,
  Play,
  RotateCcw,
  CheckCircle,
  X,
  Bell,
  CheckCircle2,
  Cpu,
  Info,
  Layers,
  Sparkles,
  RefreshCw,
  Building2,
  MapPin
} from 'lucide-react';
import { ApplicationStatus, JobApplication, WorkModel, WebhookConfig, ApplicationSource } from './types';
import {
  INITIAL_MOCK_APPLICATIONS,
  STATUS_LOOKUP,
  formatFriendlyDate,
  sanitizeUrl,
  exportToJSONFile,
  StatusConfig
} from './utils';
import {
  getStoredWebhookConfig,
  saveWebhookConfig,
  getAutomationLogs,
  addAutomationLog,
  triggerN8nWebhook,
  triggerClayEnrichment,
  triggerInstantlySequence,
  AutomationLog
} from './automation';

// Status list for rendering
const ALL_STATUSES: ApplicationStatus[] = [
  'Drafting',
  'Applied',
  'Phone Screen',
  'Technical Interview',
  'Client Interview',
  'Offer',
  'Rejected'
];

export default function App() {
  // --- Persistent Workspace State ---
  const [applications, setApplications] = useState<JobApplication[]>(() => {
    if (typeof window === 'undefined') return INITIAL_MOCK_APPLICATIONS;
    try {
      const stored = localStorage.getItem('job_tracker_applications');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Error loading jobs from localStorage:', e);
    }
    return INITIAL_MOCK_APPLICATIONS;
  });

  // --- Automation Settings State ---
  const [webhookConfig, setWebhookConfig] = useState<WebhookConfig>(getStoredWebhookConfig);
  const [logs, setLogs] = useState<AutomationLog[]>([]);

  // Update localStorage when applications modify
  useEffect(() => {
    localStorage.setItem('job_tracker_applications', JSON.stringify(applications));
  }, [applications]);

  // Load automation logs on mount and when changed
  const refreshLogs = () => {
    setLogs(getAutomationLogs());
  };

  useEffect(() => {
    refreshLogs();
  }, []);

  // --- App Shell Layout & View Filters State ---
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [workModelFilter, setWorkModelFilter] = useState<'all' | WorkModel>('all');
  
  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  useEffect(() => {
    const catchPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };
    window.addEventListener('beforeinstallprompt', catchPrompt);
    return () => window.removeEventListener('beforeinstallprompt', catchPrompt);
  }, []);

  const handleInstallAppClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installment result: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallBtn(false);
  };

  // --- UI feedback (Toast / Notifications) ---
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const triggerToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // --- Modal Managers ---
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<JobApplication | null>(null); // Null means "Adding new"
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isViewDetailsModalOpen, setIsViewDetailsModalOpen] = useState(false);
  const [detailedApp, setDetailedApp] = useState<JobApplication | null>(null);

  // --- Form Wizard State ---
  const [formTab, setFormTab] = useState<'info' | 'recruiting' | 'dates' | 'notes'>('info');

  // --- Core Inputs (Controlled values for Add/Edit Modal) ---
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [workModel, setWorkModel] = useState<WorkModel>('Remote');
  const [salaryRange, setSalaryRange] = useState('');
  const [appliedVia, setAppliedVia] = useState<ApplicationSource>('LinkedIn');
  const [hiringManagerName, setHiringManagerName] = useState('');
  const [managerLinkedIn, setManagerLinkedIn] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [dateApplied, setDateApplied] = useState('');
  const [lastContactDate, setLastContactDate] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Drafting');
  const [resumeLink, setResumeLink] = useState('');
  const [coverLetterLink, setCoverLetterLink] = useState('');
  const [jobPostUrl, setJobPostUrl] = useState('');
  const [notes, setNotes] = useState('');

  // Open modal for a brand-new application
  const handleOpenAddModal = () => {
    setEditingApp(null);
    // Reset all states
    setCompanyName('');
    setWebsite('');
    setIndustry('');
    setJobTitle('');
    setWorkModel('Remote');
    setSalaryRange('');
    setAppliedVia('LinkedIn');
    setHiringManagerName('');
    setManagerLinkedIn('');
    setManagerEmail('');
    setDateApplied(new Date().toISOString().split('T')[0]); // Default to today
    setLastContactDate('');
    setNextFollowUpDate('');
    setStatus('Drafting');
    setResumeLink('');
    setCoverLetterLink('');
    setJobPostUrl('');
    setNotes('');
    setFormTab('info');
    setIsAddEditModalOpen(true);
  };

  // Open modal for editing an existing applications
  const handleOpenEditModal = (app: JobApplication, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingApp(app);
    setCompanyName(app.companyName);
    setWebsite(app.website);
    setIndustry(app.industry);
    setJobTitle(app.jobTitle);
    setWorkModel(app.workModel);
    setSalaryRange(app.salaryRange);
    setAppliedVia(app.appliedVia || 'LinkedIn');
    setHiringManagerName(app.hiringManagerName);
    setManagerLinkedIn(app.managerLinkedIn);
    setManagerEmail(app.managerEmail);
    setDateApplied(app.dateApplied);
    setLastContactDate(app.lastContactDate);
    setNextFollowUpDate(app.nextFollowUpDate);
    setStatus(app.status);
    setResumeLink(app.resumeLink);
    setCoverLetterLink(app.coverLetterLink);
    setJobPostUrl(app.jobPostUrl);
    setNotes(app.notes);
    setFormTab('info');
    setIsAddEditModalOpen(true);
  };

  // View details modal
  const handleOpenDetailsModal = (app: JobApplication) => {
    setDetailedApp(app);
    setIsViewDetailsModalOpen(true);
  };

  // Form submit (Write / Update)
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      triggerToast('Company name is required', 'error');
      return;
    }
    if (!jobTitle.trim()) {
      triggerToast('Job title is required', 'error');
      return;
    }

    const nowIso = new Date().toISOString();

    if (editingApp) {
      // Edit mode
      const isStatusChanged = editingApp.status !== status;
      const updatedApp: JobApplication = {
        ...editingApp,
        companyName: companyName.trim(),
        website: website.trim(),
        industry: industry.trim(),
        jobTitle: jobTitle.trim(),
        workModel,
        salaryRange: salaryRange.trim(),
        appliedVia,
        hiringManagerName: hiringManagerName.trim(),
        managerLinkedIn: managerLinkedIn.trim(),
        managerEmail: managerEmail.trim(),
        dateApplied,
        lastContactDate,
        nextFollowUpDate,
        status,
        resumeLink: resumeLink.trim(),
        coverLetterLink: coverLetterLink.trim(),
        jobPostUrl: jobPostUrl.trim(),
        notes: notes.trim(),
        updatedAt: nowIso
      };

      setApplications(prev => prev.map(a => a.id === editingApp.id ? updatedApp : a));
      triggerToast(`Successfully updated application for ${companyName}!`);
      
      // Also update detailed view state if it is currently open
      if (detailedApp && detailedApp.id === editingApp.id) {
        setDetailedApp(updatedApp);
      }

      // Trigger Webhooks
      if (isStatusChanged) {
        await runAutomations(updatedApp, 'status_changed');
      } else {
        await runAutomations(updatedApp, 'updated');
      }

    } else {
      // Add mode
      const newApp: JobApplication = {
        id: 'app-' + Math.random().toString(36).substring(2, 9),
        companyName: companyName.trim(),
        website: website.trim(),
        industry: industry.trim(),
        jobTitle: jobTitle.trim(),
        workModel,
        salaryRange: salaryRange.trim(),
        appliedVia,
        hiringManagerName: hiringManagerName.trim(),
        managerLinkedIn: managerLinkedIn.trim(),
        managerEmail: managerEmail.trim(),
        dateApplied,
        lastContactDate,
        nextFollowUpDate,
        status,
        resumeLink: resumeLink.trim(),
        coverLetterLink: coverLetterLink.trim(),
        jobPostUrl: jobPostUrl.trim(),
        notes: notes.trim(),
        createdAt: nowIso,
        updatedAt: nowIso
      };

      setApplications(prev => [newApp, ...prev]);
      triggerToast(`Added ${jobTitle} at ${companyName}!`);
      
      // Trigger Webhooks
      await runAutomations(newApp, 'created');
    }

    setIsAddEditModalOpen(false);
  };

  // Run downstream n8n, Clay, Instantly.ai triggers
  const runAutomations = async (app: JobApplication, eventType: 'created' | 'updated' | 'status_changed') => {
    if (!webhookConfig.enabled) return;

    // Trigger n8n webhook asynchronously
    triggerN8nWebhook(app, eventType).then(success => {
      if (success) triggerToast(`n8n webhook triggered successfully for ${app.companyName}!`, 'info');
    });

    // Trigger Clay enrichment immediately upon creation
    if (eventType === 'created') {
      triggerClayEnrichment(app).then(success => {
        if (success) triggerToast(`Clay research automation queued!`, 'info');
      });
    }

    // Trigger Instantly cold campaign outbound sequences upon status Offer, Phone Screen, or Interview stages
    if (eventType === 'status_changed' && (app.status === 'Phone Screen' || app.status === 'Offer')) {
      triggerInstantlySequence(app).then(success => {
        if (success) triggerToast(`Instantly outbound sequence updated!`, 'info');
      });
    }

    // Small timeout to allow background operations to write log and update local feed list
    setTimeout(() => refreshLogs(), 800);
  };

  // Directly adjust application status (e.g. inside table dropdown or kanban action menu)
  const handleQuickStatusChange = async (app: JobApplication, newStatus: ApplicationStatus) => {
    if (app.status === newStatus) return;

    const updatedApp: JobApplication = {
      ...app,
      status: newStatus,
      updatedAt: new Date().toISOString()
    };

    setApplications(prev => prev.map(a => a.id === app.id ? updatedApp : a));
    triggerToast(`Status changed to ${newStatus} for ${app.companyName}`);
    
    if (detailedApp && detailedApp.id === app.id) {
      setDetailedApp(updatedApp);
    }

    // Execute triggers
    await runAutomations(updatedApp, 'status_changed');
  };

  // Delete option
  const handleDeleteApplication = (id: string, name: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete the job application for ${name}?`)) {
      setApplications(prev => prev.filter(a => a.id !== id));
      triggerToast(`Deleted application for ${name}.`, 'error');
      if (isViewDetailsModalOpen && detailedApp?.id === id) {
        setIsViewDetailsModalOpen(false);
      }
    }
  };

  // --- Automation Settings form operations ---
  const [n8nUrlForm, setN8nUrlForm] = useState(webhookConfig.n8nUrl);
  const [clayUrlForm, setClayUrlForm] = useState(webhookConfig.clayUrl);
  const [instantlyUrlForm, setInstantlyUrlForm] = useState(webhookConfig.instantlyUrl);
  const [authEnabledForm, setAuthEnabledForm] = useState(webhookConfig.enabled);

  // Sync state when config modal opens
  const handleOpenSettingsModal = () => {
    const config = getStoredWebhookConfig();
    setWebhookConfig(config);
    setN8nUrlForm(config.n8nUrl);
    setClayUrlForm(config.clayUrl);
    setInstantlyUrlForm(config.instantlyUrl);
    setAuthEnabledForm(config.enabled);
    setIsSettingsModalOpen(true);
    refreshLogs();
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: WebhookConfig = {
      n8nUrl: n8nUrlForm.trim(),
      clayUrl: clayUrlForm.trim(),
      instantlyUrl: instantlyUrlForm.trim(),
      enabled: authEnabledForm,
    };
    saveWebhookConfig(updated);
    setWebhookConfig(updated);
    triggerToast('Automation URLs saved successfully!');
    setIsSettingsModalOpen(false);
  };

  // Manual test trigger to mock webhook response safely for user setup debugging
  const handleTestTrigger = async (system: 'n8n' | 'Clay' | 'Instantly.ai') => {
    if (applications.length === 0) {
      triggerToast('Please create at least one application to trigger a test webhook', 'error');
      return;
    }
    const target = applications[0];
    triggerToast(`Sending custom test webhook to ${system}...`, 'info');
    
    if (system === 'n8n') {
      const ok = await triggerN8nWebhook(target, 'status_changed');
      triggerToast(ok ? 'n8n test successful!' : 'n8n payload routed! Fill input url to connect real channels.', ok ? 'success' : 'info');
    } else if (system === 'Clay') {
      const ok = await triggerClayEnrichment(target);
      triggerToast(ok ? 'Clay enrichment dispatched!' : 'Payload prepared. Enter endpoints in settings to enable.', ok ? 'success' : 'info');
    } else {
      const ok = await triggerInstantlySequence(target);
      triggerToast(ok ? 'Outbound campaign updated!' : 'Instantly payload prepared. Check configuration.', ok ? 'success' : 'info');
    }
    refreshLogs();
  };

  // Clear system simulator log
  const handleClearSandboxLogs = () => {
    localStorage.removeItem('job_tracker_webhook_logs');
    setLogs([]);
    triggerToast('Cleared sandbox log feed.');
  };

  // Restore seed dataset
  const handleResetToSeeds = () => {
    if (window.confirm('This will append mock applications to your workspace. Continue?')) {
      setApplications(prev => {
        // filter existing duplicate ids
        const existingIds = new Set(prev.map(p => p.id));
        const filteredSeeds = INITIAL_MOCK_APPLICATIONS.filter(s => !existingIds.has(s.id));
        return [...prev, ...filteredSeeds];
      });
      triggerToast('Mock data seeds loaded successfully');
    }
  };

  // Clear all workspace data
  const handlePurgeAllData = () => {
    if (window.confirm('DANGER: This will permanently wipe all your job applications from localStorage. Are you absolutely sure?')) {
      setApplications([]);
      localStorage.setItem('job_tracker_applications', '[]');
      triggerToast('All local applications deleted.', 'error');
    }
  };

  // --- Export / Import operations ---
  const handleExportData = () => {
    exportToJSONFile(applications, `Job_Applications_Export_${new Date().toISOString().split('T')[0]}.json`);
    triggerToast('JSON Backup exported successfully!');
  };

  // Reference for file input picker
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const raw = event.target?.result as string;
        const parsed = JSON.parse(raw);
        
        if (Array.isArray(parsed)) {
          // Rudimentary check for schema
          const valid = parsed.every(item => item && typeof item === 'object' && 'companyName' in item && 'jobTitle' in item);
          if (valid) {
            setApplications(prev => {
              // Merge or replace
              const merged = [...parsed];
              // Give them unique IDs if they don't have them
              const cleaned = merged.map(item => ({
                ...item,
                id: item.id || 'app-imported-' + Math.random().toString(36).substring(2, 9),
                createdAt: item.createdAt || new Date().toISOString(),
                updatedAt: item.updatedAt || new Date().toISOString()
              }));
              
              // We'll filter duplicate IDs preferring imported ones
              const uniqueMap = new Map<string, JobApplication>();
              prev.forEach(item => uniqueMap.set(item.id, item));
              cleaned.forEach(item => uniqueMap.set(item.id, item));
              return Array.from(uniqueMap.values());
            });
            triggerToast(`Successfully imported ${parsed.length} applications from backup!`);
          } else {
            triggerToast('Invalid JSON schema structure. Make sure import contains a valid Job Application array.', 'error');
          }
        } else {
          triggerToast('Import failed: JSON root should be an Array.', 'error');
        }
      } catch (err) {
        console.error(err);
        triggerToast('Failed to parse uploaded file. Check JSON validity.', 'error');
      }
    };
    reader.readAsText(file);
    
    // Clear input so it triggers again on same file select
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // --- Filter Logic ---
  const filteredApplications = applications.filter(app => {
    const matchesSearch = 
      app.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.industry.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.appliedVia && app.appliedVia.toLowerCase().includes(searchQuery.toLowerCase())) ||
      app.hiringManagerName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    const matchesWorkModel = workModelFilter === 'all' || app.workModel === workModelFilter;
    
    return matchesSearch && matchesStatus && matchesWorkModel;
  });

  // --- Metric Calculations ---
  const totalCount = applications.length;
  // Active is anything that is NOT Offer or Rejected
  const activeCount = applications.filter(a => a.status !== 'Offer' && a.status !== 'Rejected').length;
  const offerCount = applications.filter(a => a.status === 'Offer').length;
  const rejectedCount = applications.filter(a => a.status === 'Rejected').length;
  // Calculate success conversion rate
  const closedCount = offerCount + rejectedCount;
  const successRate = closedCount > 0 ? Math.round((offerCount / closedCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* Toast alert display */}
      {toastMessage && (
        <div 
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border backdrop-blur-md animate-fade-in transition-all duration-300 max-w-md ${
            toastMessage.type === 'success' ? 'bg-[#0f1f1a]/90 text-emerald-300 border-emerald-800/80' :
            toastMessage.type === 'error' ? 'bg-[#291316]/90 text-rose-300 border-rose-800/80' :
            'bg-[#0f172a]/95 text-slate-300 border-slate-700/80'
          }`}
          id="toast-messenger"
        >
          <div className="flex-1 text-sm font-medium">{toastMessage.text}</div>
          <button 
            onClick={() => setToastMessage(null)}
            className="p-1 hover:bg-white/5 rounded-md text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary Header Rail */}
      <header className="sticky top-0 z-40 bg-[#090d16]/80 backdrop-blur-md border-b border-slate-800/60 px-4 py-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          
          {/* Logo Brand Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-indigo-500/5 group-hover:scale-125 transition-transform duration-300"></div>
              <Briefcase className="w-6 h-6 text-indigo-400 relative z-10" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight text-white flex items-center">
                  CareerTrack Live
                </h1>
                <span className="text-[10px] uppercase tracking-widest bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 px-1.5 py-0.5 rounded">
                  PWA
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">Job Application Analytics & Automation CRM</p>
            </div>
          </div>

          {/* Quick Global Admin Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:self-center">
            
            {showInstallBtn && (
              <button
                onClick={handleInstallAppClick}
                className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg text-xs font-semibold shadow-lg shadow-indigo-950/40 border border-indigo-400/20 active:scale-[0.98] transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-yellow-350 animate-pulse" />
                <span>Install on Phone</span>
              </button>
            )}

            {/* Automation Setup Trigger */}
            <button
              onClick={handleOpenSettingsModal}
              className={`flex items-center gap-2 px-3  py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                webhookConfig.enabled 
                  ? 'bg-indigo-950/30 border-indigo-700 hover:bg-indigo-950/50 text-indigo-300' 
                  : 'bg-slate-900 border-slate-850 hover:bg-slate-800 text-slate-300'
              }`}
              title="Webhook automation & data pipelines configuration"
            >
              <Cpu className={`w-3.5 h-3.5 ${webhookConfig.enabled ? 'animate-spin-slow text-indigo-400' : 'text-slate-400'}`} />
              <span className="hidden md:inline">Automation Channels</span>
              {webhookConfig.enabled && <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping"></span>}
            </button>

            {/* Backups trigger */}
            <div className="flex items-center border border-slate-800/80 rounded-lg overflow-hidden bg-slate-900 text-slate-300">
              <button
                onClick={handleExportData}
                type="button"
                className="flex items-center justify-center p-2 hover:bg-slate-800 transition-colors border-r border-slate-800/80 text-slate-400 hover:text-slate-200"
                title="Backup workspace data to JSON"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                type="button"
                className="flex items-center justify-center p-2 hover:bg-slate-800 transition-colors text-slate-400 hover:text-slate-200"
                title="Import JSON workspace template"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportJSON}
                accept=".json"
                className="hidden"
              />
            </div>

            {/* Workspace action menu button */}
            <div className="relative group/actions">
              <button 
                className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-850 rounded-lg text-slate-400 hover:text-slate-200"
                title="More Workspace Tools"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <div className="absolute right-0 mt-2 w-48 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-1.5 hidden group-focus-within/actions:block group-hover/actions:block z-50">
                <button
                  type="button"
                  onClick={handleResetToSeeds}
                  className="w-full text-left font-medium px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-900 hover:text-indigo-400 rounded-lg flex items-center gap-2"
                >
                  <RefreshCw className="w-3 h-3 text-slate-400" />
                  Load Mock Seeds
                </button>
                <hr className="my-1 border-slate-800" />
                <button
                  type="button"
                  onClick={handlePurgeAllData}
                  className="w-full text-left font-medium px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-950/20 active:bg-rose-950/45 rounded-lg flex items-center gap-2"
                >
                  <Trash2 className="w-3 h-3 text-rose-400" />
                  Wipe All Data
                </button>
              </div>
            </div>

            {/* Quick add application */}
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 font-semibold text-white rounded-lg text-xs shadow-md shadow-indigo-950/40 active:scale-[0.98] transition-all flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Job</span>
            </button>
            
          </div>
        </div>
      </header>

      {/* Main Core Container */}
      <main className="flex-grow p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
        
        {/* Analytics stats board */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Tile 1: Total outstanding */}
          <div className="bg-[#0b121f] border border-slate-850 p-4 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition-all">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Total Handled
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold tracking-tight text-white">{totalCount}</span>
              <span className="text-xs text-slate-500 font-medium font-mono">Applications</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-medium">All active and historical records</p>
          </div>

          {/* Tile 2: Active Pipeline outstanding */}
          <div className="bg-[#0b121f] border border-slate-850 p-4 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition-all">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-blue-400" /> Active Pipeline
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold tracking-tight text-white">{activeCount}</span>
              <span className="text-xs text-blue-400 font-semibold font-mono">
                {totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0}%
              </span>
            </div>
            <p className="text-[10px] text-emerald-400 font-medium mt-1">Outstanding active loops</p>
          </div>

          {/* Tile 3: Offers Secured count */}
          <div className="bg-[#0b121f] border border-emerald-950 p-4 rounded-2xl flex flex-col justify-between hover:border-emerald-900 transition-all bg-gradient-to-br from-[#0c191a]/30 to-transparent">
            <span className="text-emerald-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Offers Secured
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold tracking-tight text-emerald-300">{offerCount}</span>
              <span className="text-xs text-slate-500 font-medium font-mono">Contracts</span>
            </div>
            <p className="text-[10px] text-emerald-400 font-medium mt-1 flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" /> Direct Conversion
            </p>
          </div>

          {/* Tile 4: Conversion speed index */}
          <div className="bg-[#0b121f] border border-slate-850 p-4 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition-all">
            <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-pink-400" /> Win Rate
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold tracking-tight text-white">{successRate}%</span>
              <span className="text-xs text-slate-500 font-medium font-mono">Rate</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 font-medium">Offers divided by final responses</p>
          </div>

        </section>

        {/* Filters control deck */}
        <section className="bg-[#0b101b] border border-slate-850 p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Left panel: Search filter */}
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4.5 h-4.5" />
            <input
              type="text"
              placeholder="Search target company, role, recruiter, industry..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#05070d] border border-slate-800 text-slate-200 pl-10 pr-4 py-2 rounded-xl text-sm placeholder-slate-500 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-all font-medium"
            />
          </div>

          {/* Center selectors */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            
            {/* Work Model Selector */}
            <div className="flex items-center gap-1.5 shrink-0 bg-[#05070d] border border-slate-800 px-2.5 py-1 rounded-xl text-xs text-slate-400">
              <span>Model:</span>
              <select
                value={workModelFilter}
                onChange={(e) => setWorkModelFilter(e.target.value as any)}
                className="bg-transparent text-slate-200 focus:outline-none font-semibold cursor-pointer py-1"
              >
                <option className="bg-slate-900" value="all">All</option>
                <option className="bg-slate-900" value="Remote">Remote</option>
                <option className="bg-slate-900" value="Hybrid">Hybrid</option>
                <option className="bg-slate-900" value="On-site">On-site</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5 shrink-0 bg-[#05070d] border border-slate-800 px-2.5 py-1 rounded-xl text-xs text-slate-400">
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-transparent text-slate-200 focus:outline-none font-semibold cursor-pointer py-1"
              >
                <option className="bg-slate-900" value="all">All Phases</option>
                {ALL_STATUSES.map(stat => (
                  <option className="bg-slate-900" key={stat} value={stat}>{stat}</option>
                ))}
              </select>
            </div>

            {/* Clear Filters flag if applied */}
            {(searchQuery || statusFilter !== 'all' || workModelFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setWorkModelFilter('all');
                }}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 underline underline-offset-4 cursor-pointer"
              >
                Clear Filtes
              </button>
            )}

          </div>

          {/* Right layout toggler */}
          <div className="flex items-center gap-1 bg-[#05070d] border border-slate-800 p-1.5 rounded-xl self-stretch md:self-auto justify-center">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'kanban' 
                  ? 'bg-slate-800 text-indigo-300 shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'table' 
                  ? 'bg-slate-800 text-indigo-300 shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

        </section>

        {/* Search status summary */}
        {filteredApplications.length !== applications.length && (
          <p className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-indigo-400">{filteredApplications.length}</strong> of {applications.length} applications matching filters
          </p>
        )}

        {/* Master View Engine Render */}
        {applications.length === 0 ? (
          <div className="bg-[#090d16] border border-dashed border-slate-800 p-12 text-center rounded-2xl max-w-xl mx-auto w-full mt-8">
            <div className="p-3 bg-slate-900 border border-slate-800 w-fit mx-auto rounded-xl text-slate-400 mb-4 animate-bounce">
              <Briefcase className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-white">No job application records found</h3>
            <p className="text-xs text-slate-400 mt-2">
              Start structuring your recruitment pipeline! You can add entries manually or load the pre-configured mock templates dynamically.
            </p>
            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                onClick={handleOpenAddModal}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg text-xs transition-transform hover:scale-[1.02]"
              >
                Create Custom Tracker Record
              </button>
              <button
                onClick={handleResetToSeeds}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-semibold rounded-lg text-xs"
              >
                Load Mock Seeds
              </button>
            </div>
          </div>
        ) : viewMode === 'kanban' ? (
          // --- KANBAN VIEW MODE ---
          <div className="flex-1 overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex gap-4 min-w-[1280px]">
              {ALL_STATUSES.map(stat => {
                const columnApps = filteredApplications.filter(a => a.status === stat);
                const config = STATUS_LOOKUP[stat];
                
                return (
                  <div 
                    key={stat}
                    className="flex-1 min-w-[280px] bg-[#090d15]/50 border border-slate-850/60 p-3 rounded-2xl flex flex-col max-h-[70vh]"
                  >
                    
                    {/* Column Heading */}
                    <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-slate-850">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: config.bgHex }}></span>
                        <h2 className="text-xs font-bold text-white tracking-tight uppercase">{stat}</h2>
                      </div>
                      <span className="bg-slate-900 border border-slate-850 text-slate-400 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono">
                        {columnApps.length}
                      </span>
                    </div>

                    {/* Column Cards list */}
                    <div className="flex-grow overflow-y-auto space-y-3 pr-1 text-left">
                      {columnApps.length === 0 ? (
                        <div className="text-center py-8 text-slate-600 text-[11px] font-medium border border-dashed border-slate-850/40 rounded-xl bg-slate-950/20">
                          Empty stage
                        </div>
                      ) : (
                        columnApps.map(app => (
                          <div
                            key={app.id}
                            onClick={() => handleOpenDetailsModal(app)}
                            className="group p-3.5 bg-[#0a0f1d] border border-slate-850 hover:border-slate-700/80 rounded-xl transition-all shadow-md hover:shadow-xl active:scale-[0.99] cursor-pointer relative overflow-hidden"
                          >
                            {/* Accent indicator */}
                            <div className="absolute top-0 left-0 w-1.5 h-full" style={{ backgroundColor: config.bgHex }}></div>
                            
                            <div className="flex items-start justify-between gap-2 pl-1.5">
                              <div>
                                <h3 className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors capitalize">
                                  {app.companyName}
                                </h3>
                                <h4 className="text-[13px] font-bold text-white tracking-tight mt-0.5 group-hover:text-indigo-300 transition-colors">
                                  {app.jobTitle}
                                </h4>
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded shrink-0">
                                {app.workModel}
                              </span>
                            </div>

                            {/* Company Website / industry */}
                            {app.industry && (
                              <p className="text-[10px] text-slate-500 truncate mt-1.5 pl-1.5">
                                {app.industry}
                              </p>
                            )}

                            {/* Metadata list */}
                            <div className="mt-3 pl-1.5 space-y-1">
                              
                              {app.appliedVia && (
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                  <Globe className="w-3 h-3 text-indigo-400/80" />
                                  <span>Source: <strong className="text-indigo-350">{app.appliedVia}</strong></span>
                                </div>
                              )}

                              {app.salaryRange && (
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                  <DollarSign className="w-3 h-3 text-slate-500" />
                                  <span className="font-medium font-mono">{app.salaryRange}</span>
                                </div>
                              )}

                              {app.dateApplied && (
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                  <Calendar className="w-3 h-3 text-slate-500" />
                                  <span>Applied: {formatFriendlyDate(app.dateApplied)}</span>
                                </div>
                              )}

                              {app.nextFollowUpDate && (
                                <div className="flex items-center gap-1.5 text-[10px] text-amber-400">
                                  <Calendar className="w-3 h-3 text-amber-500/80 animate-pulse" />
                                  <span className="font-medium">Follow Up: {formatFriendlyDate(app.nextFollowUpDate)}</span>
                                </div>
                              )}
                              
                            </div>

                            {/* Bottom row quick selectors & edit triggers */}
                            <div className="mt-4 pt-2.5 border-t border-slate-850/60 flex items-center justify-between text-[11px] text-slate-500 pl-1.5">
                              
                              {app.hiringManagerName ? (
                                <div className="flex items-center gap-1 truncate text-slate-400 max-w-[140px]" title={`Hiring Manager: ${app.hiringManagerName}`}>
                                  <div className="w-4 h-4 rounded-full bg-slate-800 text-[10px] font-bold flex items-center justify-center uppercase shrink-0 text-slate-300">
                                    {app.hiringManagerName.charAt(0)}
                                  </div>
                                  <span className="truncate">{app.hiringManagerName}</span>
                                </div>
                              ) : (
                                <span className="text-slate-600">No contact logged</span>
                              )}

                              <div className="flex items-center gap-1 text-slate-400 opacity-80 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => handleOpenEditModal(app, e)}
                                  className="p-1.5 hover:bg-slate-800 hover:text-indigo-400 rounded-md transition-colors"
                                  title="Edit entry details"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteApplication(app.id, app.companyName, e)}
                                  className="p-1.5 hover:bg-rose-950/40 hover:text-rose-400 rounded-md transition-colors"
                                  title="Delete application"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Drag phase quick triggers */}
                            <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-950/80 p-1 border border-slate-850 rounded-lg">
                              <select
                                value={app.status}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => handleQuickStatusChange(app, e.target.value as ApplicationStatus)}
                                className="bg-transparent border-none text-[10px] text-indigo-400 font-bold focus:outline-none cursor-pointer"
                              >
                                {ALL_STATUSES.map(ot => (
                                  <option className="bg-slate-950 text-slate-200 text-xs" key={ot} value={ot}>{ot}</option>
                                ))}
                              </select>
                            </div>

                          </div>
                        ))
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          // --- TABLE VIEW MODE ---
          <div className="bg-[#0b101b] border border-slate-850 rounded-2xl overflow-hidden shadow-xl">
            
            {/* Desktop Table: Hidden on smaller screens */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#070b13] border-b border-slate-850 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <th className="py-4 px-5">Target Company / Industry</th>
                    <th className="py-4 px-5">Job Title & Model</th>
                    <th className="py-4 px-5">Salary Range</th>
                    <th className="py-4 px-5">Recruiting Contact</th>
                    <th className="py-4 px-5">Timeline</th>
                    <th className="py-4 px-5 text-center">Status Tracking</th>
                    <th className="py-4 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/65 text-slate-300 text-[13px] font-medium">
                  {filteredApplications.map(app => {
                    const config = STATUS_LOOKUP[app.status];
                    return (
                      <tr 
                        key={app.id}
                        className="hover:bg-[#0c1322] cursor-pointer transition-colors"
                        onClick={() => handleOpenDetailsModal(app)}
                      >
                        {/* Company Details */}
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-100 text-sm hover:text-indigo-400 transition-colors">
                            {app.companyName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[180px]">
                            {app.industry || 'No industry specified'}
                          </div>
                          {app.website && (
                            <a
                              href={sanitizeUrl(app.website)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-[11px] text-indigo-400/80 hover:text-indigo-400 mt-1 font-mono hover:underline"
                            >
                              <Globe className="w-3 h-3" />
                              <span>{app.website}</span>
                            </a>
                          )}
                        </td>

                        {/* Title details */}
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-white">{app.jobTitle}</div>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            <span className="inline-block px-1.5 py-0.5 bg-slate-900 border border-slate-800 text-slate-400 text-[10px] uppercase tracking-widest font-bold rounded">
                              {app.workModel}
                            </span>
                            {app.appliedVia && (
                              <span className="inline-block px-1.5 py-0.5 bg-indigo-950/40 border border-indigo-900/60 text-indigo-300 text-[10px] tracking-wide font-medium rounded">
                                {app.appliedVia}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Salary range */}
                        <td className="py-3.5 px-5 font-mono text-slate-400">
                          {app.salaryRange || '—'}
                        </td>

                        {/* Contacts */}
                        <td className="py-3.5 px-5">
                          {app.hiringManagerName ? (
                            <div>
                              <div className="text-slate-200 font-semibold">{app.hiringManagerName}</div>
                              <div className="flex items-center gap-2 mt-1 text-slate-500 text-xs">
                                {app.managerEmail && (
                                  <a 
                                    href={`mailto:${app.managerEmail}`} 
                                    onClick={(e) => e.stopPropagation()}
                                    className="hover:text-indigo-400 hover:underline"
                                    title={app.managerEmail}
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                {app.managerLinkedIn && (
                                  <a 
                                    href={sanitizeUrl(app.managerLinkedIn)} 
                                    onClick={(e) => e.stopPropagation()}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="hover:text-indigo-400"
                                    title="LinkedIn Profile"
                                  >
                                    <Linkedin className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-600 italic">None logged</span>
                          )}
                        </td>

                        {/* Dates */}
                        <td className="py-3.5 px-5 space-y-1">
                          <div className="text-xs text-slate-400">
                            <span className="text-slate-500">Applied:</span> {formatFriendlyDate(app.dateApplied)}
                          </div>
                          {app.nextFollowUpDate && (
                            <div className="text-xs text-amber-400/95 font-semibold flex items-center gap-1">
                              <span className="text-amber-500 bg-amber-500/10 px-1 rounded text-[10px]">Follow up:</span>
                              {formatFriendlyDate(app.nextFollowUpDate)}
                            </div>
                          )}
                        </td>

                        {/* Custom Color-Coded Dropper */}
                        <td className="py-3.5 px-5 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="relative inline-block w-full max-w-[160px]">
                            <select
                              value={app.status}
                              onChange={(e) => handleQuickStatusChange(app, e.target.value as ApplicationStatus)}
                              className={`w-full text-center py-1 px-2.5 rounded-lg text-xs font-bold border cursor-pointer focus:outline-none appearance-none ${config.badgeBg}`}
                            >
                              {ALL_STATUSES.map(stat => (
                                <option className="bg-slate-950 text-slate-200 text-xs font-medium" key={stat} value={stat}>
                                  {stat}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>

                        {/* Actions buttons */}
                        <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditModal(app)}
                              className="p-1.5 bg-slate-900 border border-slate-850 hover:bg-slate-800 hover:text-indigo-400 text-slate-400 rounded-lg transition-colors"
                              title="Edit application details"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteApplication(app.id, app.companyName)}
                              className="p-1.5 bg-slate-900 border border-slate-850 hover:bg-rose-950/30 hover:text-rose-400 text-slate-400 rounded-lg transition-colors"
                              title="Delete application"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards: fallback when table is on mobile layout view */}
            <div className="block md:hidden divide-y divide-slate-850/65">
              {filteredApplications.map(app => {
                const config = STATUS_LOOKUP[app.status];
                return (
                  <div
                    key={app.id}
                    onClick={() => handleOpenDetailsModal(app)}
                    className="p-4 bg-[#0a0f1d] hover:bg-[#0c1322] cursor-pointer transition-colors space-y-3"
                  >
                    
                    {/* Header: Company, Role, Status badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-200">{app.companyName}</h3>
                        <p className="text-xs text-slate-400 font-medium">{app.jobTitle}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-tight uppercase ${config.badgeBg}`}>
                        {app.status}
                      </span>
                    </div>

                    {/* Metadata attributes */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 font-medium">
                      <div>
                        <span className="text-slate-500">Work Model:</span> {app.workModel}
                      </div>
                      <div>
                        <span className="text-slate-500">Salary:</span> {app.salaryRange || '—'}
                      </div>
                      <div>
                        <span className="text-slate-500">Source:</span> {app.appliedVia || '—'}
                      </div>
                      <div>
                        <span className="text-slate-500">Recruiter:</span> {app.hiringManagerName || '—'}
                      </div>
                      <div className="col-span-2 mt-0.5">
                        <span className="text-slate-500">Applied:</span> {formatFriendlyDate(app.dateApplied)}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-850/35" onClick={(e) => e.stopPropagation()}>
                      {app.website ? (
                        <a 
                          href={sanitizeUrl(app.website)} 
                          target="_blank" 
                          rel="noreferrer noopener"
                          className="text-[11px] text-indigo-400/80 hover:text-indigo-400 flex items-center gap-1"
                        >
                          <Globe className="w-3 h-3" />
                          <span>Visit site</span>
                        </a>
                      ) : (
                        <span className="text-slate-650 text-[11px]">No link loaded</span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenEditModal(app)}
                          className="px-2.5 py-1 text-[11px] bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-300 rounded font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteApplication(app.id, app.companyName)}
                          className="px-2.5 py-1 text-[11px] bg-rose-950/20 border border-rose-900/40 text-rose-300 hover:bg-rose-950/40 rounded font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>

          </div>
        )}

      </main>

      {/* --- ADD / EDIT APPLICATION MODAL DIALOG --- */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b101b] border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-850 bg-[#090d15] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  {editingApp ? `Edit Application for ${editingApp.companyName}` : 'Add New Job Application'}
                </h3>
                <p className="text-xs text-slate-400 mt-1">Fill detail parameters. Active automation webhooks trigger upon creation.</p>
              </div>
              <button 
                onClick={() => setIsAddEditModalOpen(false)}
                className="p-2 border border-slate-800 rounded-xl hover:bg-slate-800 hover:text-slate-100 text-slate-400 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Navigation Step tabs for Mobile friendly Wizard */}
            <div className="flex border-b border-slate-850 bg-[#090d15]/50 overflow-x-auto select-none sm:px-4">
              <button
                type="button"
                onClick={() => setFormTab('info')}
                className={`py-2 px-4 text-xs font-bold transition-all focus:outline-none whitespace-nowrap border-b-2 shrink-0 ${
                  formTab === 'info' 
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                1. Job & Company
              </button>
              <button
                type="button"
                onClick={() => setFormTab('recruiting')}
                className={`py-2 px-4 text-xs font-bold transition-all focus:outline-none whitespace-nowrap border-b-2 shrink-0 ${
                  formTab === 'recruiting' 
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                2. Recruiting
              </button>
              <button
                type="button"
                onClick={() => setFormTab('dates')}
                className={`py-2 px-4 text-xs font-bold transition-all focus:outline-none whitespace-nowrap border-b-2 shrink-0 ${
                  formTab === 'dates' 
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                3. Tracking & Assets
              </button>
              <button
                type="button"
                onClick={() => setFormTab('notes')}
                className={`py-2 px-4 text-xs font-bold transition-all focus:outline-none whitespace-nowrap border-b-2 shrink-0 ${
                  formTab === 'notes' 
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                4. Interaction Log
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveForm} className="flex-grow flex flex-col overflow-y-auto">
              
              <div className="p-6 space-y-4">
                
                {/* TAB 1: JOB & COMPANY INFO */}
                {formTab === 'info' && (
                  <div className="space-y-4 animate-fade-in text-left">
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Company Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="e.g. Stripe"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Job Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={jobTitle}
                          onChange={(e) => setJobTitle(e.target.value)}
                          placeholder="e.g. Senior Frontend Engineer"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Company Website (Domain)
                        </label>
                        <input
                          type="text"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                          placeholder="stripe.com"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Industry Classification
                        </label>
                        <input
                          type="text"
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          placeholder="Financial Technology / Fintech"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Work Model
                        </label>
                        <select
                          value={workModel}
                          onChange={(e) => setWorkModel(e.target.value as WorkModel)}
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-indigo-600 transition-all font-semibold"
                        >
                          <option value="Remote">Remote</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="On-site">On-site</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Salary Target / Range
                        </label>
                        <input
                          type="text"
                          value={salaryRange}
                          onChange={(e) => setSalaryRange(e.target.value)}
                          placeholder="e.g. $180k - $220k"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Applied Via (Application Source)
                      </label>
                      <select
                        value={appliedVia}
                        onChange={(e) => setAppliedVia(e.target.value as ApplicationSource)}
                        className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-indigo-600 transition-all font-semibold"
                      >
                        <option value="LinkedIn">LinkedIn</option>
                        <option value="Company Website">Company Website</option>
                        <option value="Indeed">Indeed</option>
                        <option value="Upwork">Upwork</option>
                        <option value="Recruiter">Recruiter</option>
                        <option value="Referral">Warm Referral / Connection</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                  </div>
                )}

                {/* TAB 2: RECRUITING RECRUITER INFO */}
                {formTab === 'recruiting' && (
                  <div className="space-y-4 animate-fade-in text-left">
                    <div>
                      <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">
                        Key Contact Person
                      </h4>
                      <p className="text-[11px] text-slate-500 mb-4">
                        Add details about the hiring manager, talent partner, or internal promoter.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Contact's Full Name
                      </label>
                      <input
                        type="text"
                        value={hiringManagerName}
                        onChange={(e) => setHiringManagerName(e.target.value)}
                        placeholder="Sarah Jenkins"
                        className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          LinkedIn Professional URL
                        </label>
                        <input
                          type="text"
                          value={managerLinkedIn}
                          onChange={(e) => setManagerLinkedIn(e.target.value)}
                          placeholder="https://linkedin.com/in/username"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={managerEmail}
                          onChange={(e) => setManagerEmail(e.target.value)}
                          placeholder="contacts@company.com"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                    </div>

                  </div>
                )}

                {/* TAB 3: DATES & TRACKING */}
                {formTab === 'dates' && (
                  <div className="space-y-4 text-left animate-fade-in">
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Application Tracking Status
                        </label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-indigo-600 transition-all font-bold"
                        >
                          {ALL_STATUSES.map(stat => (
                            <option className="bg-slate-900" key={stat} value={stat}>{stat}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Date Applied
                        </label>
                        <input
                          type="date"
                          value={dateApplied}
                          onChange={(e) => setDateApplied(e.target.value)}
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Last Contact Date
                        </label>
                        <input
                          type="date"
                          value={lastContactDate}
                          onChange={(e) => setLastContactDate(e.target.value)}
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Next Follow-up Date (Reminders)
                        </label>
                        <input
                          type="date"
                          value={nextFollowUpDate}
                          onChange={(e) => setNextFollowUpDate(e.target.value)}
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                    </div>

                    <hr className="border-slate-850 my-2" />

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-slate-350 uppercase tracking-wider">Assets & document versions</h4>
                      
                      <div>
                        <label className="block text-[11px] font-bold text-slate-505 mb-1">Uploaded Resume Link (GDoc, Notion, PDF)</label>
                        <input
                          type="text"
                          value={resumeLink}
                          onChange={(e) => setResumeLink(e.target.value)}
                          placeholder="e.g. https://notion.so/resume-version-v2"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-505 mb-1">Cover Letter Document Link</label>
                        <input
                          type="text"
                          value={coverLetterLink}
                          onChange={(e) => setCoverLetterLink(e.target.value)}
                          placeholder="e.g. https://docs.google.com/document/d/cl-stripe"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-505 mb-1">Original Job Advertisement URL</label>
                        <input
                          type="text"
                          value={jobPostUrl}
                          onChange={(e) => setJobPostUrl(e.target.value)}
                          placeholder="e.g. https://stripe.com/jobs/spec-18"
                          className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                        />
                      </div>
                    </div>

                  </div>
                )}

                {/* TAB 4: INTERACTION NOTES LOG */}
                {formTab === 'notes' && (
                  <div className="space-y-3 animate-fade-in text-left">
                    <label className="block text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">
                      Specific logs & Interaction diary
                    </label>
                    <p className="text-[11px] text-slate-500 mb-3">
                      Capture questions asked, details about benefits packages, technical round evaluations, or presentation insights.
                    </p>
                    <textarea
                      rows={8}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Notes: Phone screen went incredibly well. Highlighted Stripe Elements customized extensions and deep React experience..."
                      className="w-full bg-[#05070d] border border-slate-800 text-slate-200 p-4 rounded-xl text-xs placeholder-slate-600 focus:outline-none focus:border-indigo-600 transition-all resize-none font-medium leading-relaxed"
                    ></textarea>
                  </div>
                )}

              </div>

              {/* Modal Footer Controls */}
              <div className="p-5 border-t border-slate-850 bg-[#090d15] flex items-center justify-between mt-auto">
                <div>
                  {formTab !== 'info' ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (formTab === 'notes') setFormTab('dates');
                        else if (formTab === 'dates') setFormTab('recruiting');
                        else setFormTab('info');
                      }}
                      className="px-4 py-2 border border-slate-800 text-slate-350 bg-slate-900/60 hover:bg-slate-800 rounded-xl text-xs font-bold hover:text-slate-200 transition-all"
                    >
                      Previous Section
                    </button>
                  ) : <div />}
                </div>

                <div className="flex items-center gap-2">
                  {formTab !== 'notes' ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (formTab === 'info') setFormTab('recruiting');
                        else if (formTab === 'recruiting') setFormTab('dates');
                        else if (formTab === 'dates') setFormTab('notes');
                      }}
                      className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-indigo-300 border border-slate-750 font-bold rounded-xl text-xs transition-all"
                    >
                      Next Section
                    </button>
                  ) : null}

                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-950/40 hover:scale-[1.01] active:scale-95 transition-all"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* --- AUTOMATION SETTINGS & PAYLOAD FEED MODAL --- */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b101b] border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-850 bg-[#090d15] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Cpu className="w-4.5 h-4.5 text-indigo-400" />
                  CRM Automation Setup (Webhooks)
                </h3>
                <p className="text-xs text-slate-400 mt-1">Configure your personal Clay, n8n, or Instantly workflows.</p>
              </div>
              <button 
                onClick={() => setIsSettingsModalOpen(false)}
                className="p-2 border border-slate-800 rounded-xl hover:bg-slate-800 hover:text-slate-100 text-slate-400 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body with form and log list */}
            <div className="flex-grow p-6 overflow-y-auto space-y-6 text-left">
              
              <form onSubmit={handleSaveSettings} className="space-y-4">
                
                {/* Global Toggle */}
                <div className="flex items-center justify-between p-4 bg-[#05070d] border border-slate-800 rounded-2xl">
                  <div>
                    <h4 className="text-xs font-bold text-white">Enable Webhook Dispatches</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">When checked, real POST payloads will route to your URLs below on saving/scheduling entries.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={authEnabledForm}
                      onChange={(e) => setAuthEnabledForm(e.target.checked)}
                      className="sr-only peer" 
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>

                {/* n8n Url */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
                      n8n Webhook URL (Pipeline sync)
                    </label>
                    <button
                      type="button"
                      disabled={!authEnabledForm}
                      onClick={() => handleTestTrigger('n8n')}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold bg-indigo-950/20 px-2 py-0.5 border border-indigo-900/60 rounded disabled:opacity-50"
                    >
                      Trigger Test Ping
                    </button>
                  </div>
                  <input
                    type="url"
                    value={n8nUrlForm}
                    onChange={(e) => setN8nUrlForm(e.target.value)}
                    placeholder="e.g. https://n8n.yourdomain.com/webhook/..."
                    className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-650 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block leading-relaxed">
                    Used to synchronize pipelines with Slack, Discord, or Airtable. Payload includes key: <code>event</code> ('created' | 'status_changed') and <code>data</code> (JobApplication).
                  </span>
                </div>

                {/* Clay URL */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
                      Clay Webhook URL (Lead enrichment)
                    </label>
                    <button
                      type="button"
                      disabled={!authEnabledForm}
                      onClick={() => handleTestTrigger('Clay')}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold bg-indigo-950/20 px-2 py-0.5 border border-indigo-900/60 rounded disabled:opacity-50"
                    >
                      Trigger Test Enrichment
                    </button>
                  </div>
                  <input
                    type="url"
                    value={clayUrlForm}
                    onChange={(e) => setClayUrlForm(e.target.value)}
                    placeholder="e.g. https://api.clay.com/v1/webhooks/..."
                    className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-650 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block leading-relaxed">
                    Used to trigger automatic web scraping of the company or scraping LinkedIn profiles of recruiters logged in the timeline.
                  </span>
                </div>

                {/* Instantly.ai URL */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
                      Instantly.ai Webhook URL (Email Sequences)
                    </label>
                    <button
                      type="button"
                      disabled={!authEnabledForm}
                      onClick={() => handleTestTrigger('Instantly.ai')}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold bg-indigo-950/20 px-2 py-0.5 border border-indigo-900/60 rounded disabled:opacity-50"
                    >
                      Trigger Test Campaign
                    </button>
                  </div>
                  <input
                    type="url"
                    value={instantlyUrlForm}
                    onChange={(e) => setInstantlyUrlForm(e.target.value)}
                    placeholder="e.g. https://api.instantly.ai/webhooks/trigger/..."
                    className="w-full bg-[#05070d] border border-slate-800 text-slate-200 px-3.5 py-2.5 rounded-xl text-xs placeholder-slate-650 focus:outline-none focus:border-indigo-600 transition-all font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block leading-relaxed">
                    Triggered on interview scheduling status to automate warm outreach or check-ins to contacts.
                  </span>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs"
                  >
                    Save URL Configurations
                  </button>
                </div>

              </form>

              <hr className="border-slate-850" />

              {/* CRM Sandbox Log Terminal */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      Automation Sandbox Log Feed
                    </h4>
                    <p className="text-[10px] text-slate-500">Live feed monitoring JSON dispatches from your browser.</p>
                  </div>
                  {logs.length > 0 && (
                    <button
                      onClick={handleClearSandboxLogs}
                      className="text-[10px] text-rose-400 hover:text-rose-300 hover:underline font-semibold"
                    >
                      Clear Log Feed
                    </button>
                  )}
                </div>

                <div className="bg-[#05070c] border border-slate-850 rounded-2xl p-4 font-mono text-[11px] leading-relaxed max-h-[220px] overflow-y-auto space-y-2">
                  {logs.length === 0 ? (
                    <div className="text-slate-600 italic text-center py-6">
                      No webhook operations executed yet. Try changing a status to fire automations.
                    </div>
                  ) : (
                    logs.map(log => (
                      <div key={log.id} className="border-b border-slate-850/65 pb-2 last:border-0 last:pb-0 flex items-start gap-2.5">
                        <span className="text-slate-500 text-[10px] shrink-0">{log.timestamp}</span>
                        <div className="flex-grow">
                          <span className={`font-bold px-1 rounded uppercase text-[10px] mr-1.5 ${
                            log.system === 'n8n' ? 'bg-orange-950 text-orange-400 border border-orange-900/60' :
                            log.system === 'Clay' ? 'bg-indigo-950 text-indigo-400 border border-indigo-900/60' :
                            'bg-pink-950 text-pink-400 border border-pink-900/65'
                          }`}>
                            {log.system}
                          </span>
                          <span className={`font-semibold ${
                            log.status === 'success' ? 'text-emerald-400' :
                            log.status === 'error' ? 'text-rose-400' :
                            'text-indigo-300'
                          }`}>
                            [{log.status.toUpperCase()}]
                          </span>
                          <span className="text-slate-300 ml-1 font-bold truncate max-w-[170px] inline-block pt-[1px] transform translate-y-[1px]">
                            {log.applicationName}:
                          </span>
                          <span className="text-slate-400 ml-1">{log.message}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-850 bg-[#090d15] flex justify-end">
              <button
                onClick={() => setIsSettingsModalOpen(false)}
                className="px-4 py-2 border border-slate-800 text-slate-350 hover:bg-slate-800 hover:text-slate-100 rounded-xl text-xs font-bold transition-all"
              >
                Close Panels
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- DETAILS MODAL DIALOG --- */}
      {isViewDetailsModalOpen && detailedApp && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b101b] border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-855 bg-[#090d15] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center text-indigo-400 font-bold uppercase">
                  {detailedApp.companyName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white leading-tight capitalize">
                    {detailedApp.companyName}
                  </h3>
                  <p className="text-xs text-indigo-300 font-semibold">{detailedApp.jobTitle}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsViewDetailsModalOpen(false)}
                className="p-2 border border-slate-800 rounded-xl hover:bg-slate-800 hover:text-slate-100 text-slate-400 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body Info Columns */}
            <div className="flex-grow p-6 overflow-y-auto space-y-6 text-left text-xs text-slate-300">
              
              {/* Stats Block details */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 p-4 bg-[#05070d] border border-slate-850 rounded-2xl">
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500 mb-0.5">Application Status</span>
                  <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_LOOKUP[detailedApp.status].badgeBg}`}>
                    {detailedApp.status}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500 mb-0.5">Work Model</span>
                  <span className="font-semibold text-white">{detailedApp.workModel}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500 mb-0.5">Target Salary</span>
                  <span className="font-semibold text-white font-mono">{detailedApp.salaryRange || '—'}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500 mb-0.5">Applied Via</span>
                  <span className="font-semibold text-white font-mono">{detailedApp.appliedVia || '—'}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500 mb-0.5">Industry Segment</span>
                  <span className="font-semibold text-white truncate block max-w-full" title={detailedApp.industry}>{detailedApp.industry || '—'}</span>
                </div>
              </div>

              {/* Inner Details Layout: Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* LHS: Company Website, Contact Details */}
                <div className="space-y-4">
                  
                  {/* Website */}
                  <div>
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 border-b border-slate-855 pb-1">Website</h4>
                    {detailedApp.website ? (
                      <a 
                        href={sanitizeUrl(detailedApp.website)}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-slate-200 hover:text-indigo-400 hover:underline inline-flex items-center gap-1.5 font-medium font-mono"
                      >
                        <Globe className="w-4 h-4 text-slate-500" />
                        <span>{detailedApp.website}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : <span className="text-slate-550">No website logged</span>}
                  </div>

                  {/* Recruiter Details */}
                  <div>
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 border-b border-slate-855 pb-1">Recruiting Contact</h4>
                    {detailedApp.hiringManagerName ? (
                      <div className="space-y-2 p-3 bg-slate-900/40 rounded-xl border border-slate-850/50">
                        <div className="font-bold text-slate-100 text-[13px]">{detailedApp.hiringManagerName}</div>
                        <div className="space-y-1.5 text-slate-400 text-xs">
                          {detailedApp.managerEmail && (
                            <a 
                              href={`mailto:${detailedApp.managerEmail}`}
                              className="hover:text-indigo-400 flex items-center gap-1.5 font-mono"
                            >
                              <Mail className="w-3.5 h-3.5 text-slate-500" />
                              <span>{detailedApp.managerEmail}</span>
                            </a>
                          )}
                          {detailedApp.managerLinkedIn && (
                            <a 
                              href={sanitizeUrl(detailedApp.managerLinkedIn)}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="hover:text-indigo-400 flex items-center gap-1.5 font-mono truncate"
                            >
                              <Linkedin className="w-3.5 h-3.5 text-slate-500" />
                              <span className="truncate">Recruiter LinkedIn Profile</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ) : <span className="text-slate-550">No recruitment contact logged yet</span>}
                  </div>

                  {/* Document Assets Links */}
                  <div>
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 border-b border-slate-855 pb-1">Documents & Links</h4>
                    <div className="space-y-2 text-xs">
                      
                      {detailedApp.jobPostUrl ? (
                        <a 
                          href={sanitizeUrl(detailedApp.jobPostUrl)} 
                          target="_blank" 
                          rel="noreferrer noopener"
                          className="flex items-center justify-between p-2.5 bg-[#05070d] hover:bg-slate-900 border border-slate-850 rounded-xl hover:text-indigo-400 transition-colors font-medium"
                        >
                          <span className="flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-indigo-400" />
                            <span>Original Job Poster Ads</span>
                          </span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <div className="text-[11px] text-slate-600 italic">No job advertisement URL added</div>
                      )}

                      {detailedApp.resumeLink ? (
                        <a 
                          href={sanitizeUrl(detailedApp.resumeLink)} 
                          target="_blank" 
                          rel="noreferrer noopener"
                          className="flex items-center justify-between p-2.5 bg-[#05070d] hover:bg-slate-900 border border-slate-850 rounded-xl hover:text-indigo-400 transition-colors font-medium font-mono"
                        >
                          <span className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-amber-500" />
                            <span className="truncate max-w-[180px]">Resume Version link</span>
                          </span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <div className="text-[11px] text-slate-600 italic">No resume version linked</div>
                      )}

                      {detailedApp.coverLetterLink ? (
                        <a 
                          href={sanitizeUrl(detailedApp.coverLetterLink)} 
                          target="_blank" 
                          rel="noreferrer noopener"
                          className="flex items-center justify-between p-2.5 bg-[#05070d] hover:bg-slate-900 border border-slate-850 rounded-xl hover:text-indigo-400 transition-colors font-medium font-mono"
                        >
                          <span className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-purple-400" />
                            <span className="truncate max-w-[180px]">Cover Letter link</span>
                          </span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <div className="text-[11px] text-slate-600 italic">No cover letter document linked</div>
                      )}

                    </div>
                  </div>

                </div>

                {/* RHS: Dates & Interaction notes */}
                <div className="space-y-4">
                  
                  {/* Timeline section */}
                  <div>
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 border-b border-slate-855 pb-1">Timeline Dates</h4>
                    <div className="space-y-2 font-medium">
                      <div className="flex items-center justify-between py-1 border-b border-slate-850/40">
                        <span className="text-slate-500">Date Applied:</span>
                        <span className="text-slate-200 font-mono">{formatFriendlyDate(detailedApp.dateApplied)}</span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-850/40">
                        <span className="text-slate-500">Last Contact Date:</span>
                        <span className="text-slate-200 font-mono">{formatFriendlyDate(detailedApp.lastContactDate)}</span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-amber-550">Next Follow-up Date:</span>
                        <span className="text-amber-300 font-semibold font-mono">{formatFriendlyDate(detailedApp.nextFollowUpDate)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notes diary */}
                  <div>
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2 border-b border-slate-855 pb-1 font-sans">Interaction Diary Diary</h4>
                    {detailedApp.notes ? (
                      <div className="bg-[#05070c] border border-slate-850 p-4 rounded-2xl text-[11px] text-slate-400 leading-relaxed font-medium whitespace-pre-wrap max-h-[160px] overflow-y-auto">
                        {detailedApp.notes}
                      </div>
                    ) : (
                      <span className="text-slate-600 italic">No interaction logs logged. Open editor to log custom insights!</span>
                    )}
                  </div>

                </div>

              </div>
              
              <div className="pt-2 text-[10px] text-slate-500 font-medium font-mono flex items-center gap-4 justify-end border-t border-slate-850">
                <span>Created: {new Date(detailedApp.createdAt).toLocaleDateString()}</span>
                <span>Last Updated: {new Date(detailedApp.updatedAt).toLocaleString()}</span>
              </div>

            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 border-t border-slate-850 bg-[#090d15] flex justify-between items-center">
              
              <select
                value={detailedApp.status}
                onChange={(e) => handleQuickStatusChange(detailedApp, e.target.value as ApplicationStatus)}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold border cursor-pointer focus:outline-none ${STATUS_LOOKUP[detailedApp.status].badgeBg}`}
              >
                {ALL_STATUSES.map(ot => (
                  <option className="bg-[#0b101b] text-slate-100 font-medium text-xs text-left" key={ot} value={ot}>{ot}</option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    handleOpenEditModal(detailedApp);
                    setIsViewDetailsModalOpen(false);
                  }}
                  className="px-4 py-2 bg-indigo-650 hover:bg-indigo-650/80 border border-indigo-700/60 font-semibold text-white rounded-xl text-xs flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Record</span>
                </button>
                <button
                  onClick={() => handleDeleteApplication(detailedApp.id, detailedApp.companyName)}
                  className="px-4 py-2 bg-rose-950/20 border border-rose-900/40 text-rose-300 hover:bg-rose-950/40 font-semibold rounded-xl text-xs flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
                <button
                  onClick={() => setIsViewDetailsModalOpen(false)}
                  className="px-4 py-2 border border-slate-800 text-slate-350 hover:bg-slate-800 hover:text-slate-100 rounded-xl text-xs font-bold transition-all"
                >
                  Close
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
