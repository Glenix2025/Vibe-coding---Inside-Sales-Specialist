import { JobApplication, ApplicationStatus } from './types';

// Static seed data for immediate demonstration
export const INITIAL_MOCK_APPLICATIONS: JobApplication[] = [
  {
    id: 'app-seed-stripe',
    companyName: 'Stripe',
    website: 'stripe.com',
    industry: 'Financial Technology / Developer Tools',
    jobTitle: 'Senior Frontend Engineer (Connect Team)',
    workModel: 'Remote',
    salaryRange: '$180,000 - $220,000',
    appliedVia: 'Company Website',
    hiringManagerName: 'Sarah Jenkins',
    managerLinkedIn: 'https://linkedin.com/in/sarahjenkins-example',
    managerEmail: 'sjenkins@stripe.com',
    dateApplied: '2026-06-01',
    lastContactDate: '2026-06-10',
    nextFollowUpDate: '2026-06-15',
    status: 'Technical Interview',
    resumeLink: 'https://docs.google.com/document/d/example-resume-v2',
    coverLetterLink: 'https://docs.google.com/document/d/example-stripe-cover-v2',
    jobPostUrl: 'https://stripe.com/jobs/example-frontend-engineer',
    notes: 'Phone screen went incredibly well. Highlighted Stripe Elements customized extensions and deep React experience. Technical interview scheduled for June 15th focusing on systems architecture and interactive canvas UI components.',
    createdAt: '2026-06-01T10:00:00Z',
    updatedAt: '2026-06-10T14:30:00Z',
  },
  {
    id: 'app-seed-vercel',
    companyName: 'Vercel',
    website: 'vercel.com',
    industry: 'Cloud Infrastructure / Developer Tooling',
    jobTitle: 'Product Engineer (Frameworks)',
    workModel: 'Hybrid',
    salaryRange: '$165,000 - $195,000',
    appliedVia: 'LinkedIn',
    hiringManagerName: 'Alex Rivers',
    managerLinkedIn: 'https://linkedin.com/in/alexrivers-example',
    managerEmail: 'alex.rivers@vercel.com',
    dateApplied: '2026-06-05',
    lastContactDate: '2026-06-05',
    nextFollowUpDate: '2026-06-12',
    status: 'Applied',
    resumeLink: 'https://docs.google.com/document/d/example-resume-v2',
    coverLetterLink: '',
    jobPostUrl: 'https://vercel.com/careers/product-engineer',
    notes: 'Applied directly with custom portfolio. Need to follow up through Alex on LinkedIn if no response by next week.',
    createdAt: '2026-06-05T09:12:00Z',
    updatedAt: '2026-06-05T09:12:00Z',
  },
  {
    id: 'app-seed-supabase',
    companyName: 'Supabase',
    website: 'supabase.com',
    industry: 'Database / Backend-as-a-Service',
    jobTitle: 'Developer Relations Engineer',
    workModel: 'Remote',
    salaryRange: '$140,000 - $170,000',
    appliedVia: 'Recruiter',
    hiringManagerName: 'Paul Copplestone',
    managerLinkedIn: 'https://linkedin.com/in/paulcopplestone',
    managerEmail: 'paul@supabase.io',
    dateApplied: '2026-05-15',
    lastContactDate: '2026-06-08',
    nextFollowUpDate: '2026-06-22',
    status: 'Offer',
    resumeLink: 'https://docs.google.com/document/d/example-resume-v2',
    coverLetterLink: 'https://docs.google.com/document/d/example-supabase-cover',
    jobPostUrl: 'https://supabase.com/careers/devrel',
    notes: 'Final conversation finished with flying colors. Offer received on June 8th! Base $162,000 + Equity. Reviewing benefits and work-life balance package before accepting.',
    createdAt: '2026-05-15T08:00:00Z',
    updatedAt: '2026-06-08T17:15:00Z',
  },
  {
    id: 'app-seed-linear',
    companyName: 'Linear',
    website: 'linear.app',
    industry: 'Productivity Software',
    jobTitle: 'Staff Product Designer',
    workModel: 'Remote',
    salaryRange: '$200,000 - $240,000',
    appliedVia: 'Other',
    hiringManagerName: 'Karri Saarinen',
    managerLinkedIn: 'https://linkedin.com/in/karrisaarinen',
    managerEmail: 'karri@linear.app',
    dateApplied: '2026-06-09',
    lastContactDate: '2026-06-09',
    nextFollowUpDate: '2026-06-16',
    status: 'Drafting',
    resumeLink: '',
    coverLetterLink: '',
    jobPostUrl: 'https://linear.app/careers/product-designer',
    notes: 'Currently drafting my portfolio presentation. Want to highlight keyboard shortcut designs and ultra-fast loading systems. Planning to submit early next week.',
    createdAt: '2026-06-09T15:00:00Z',
    updatedAt: '2026-06-11T02:00:00Z',
  }
];

// Color palette mapping based on status values
export interface StatusConfig {
  label: string;
  badgeBg: string;
  badgeText: string;
  borderClass: string;
  bgHex: string;
}

export const STATUS_LOOKUP: Record<ApplicationStatus, StatusConfig> = {
  'Drafting': {
    label: 'Drafting',
    badgeBg: 'bg-slate-850 text-slate-400 border border-slate-700',
    badgeText: 'text-slate-400',
    borderClass: 'border-slate-500',
    bgHex: '#64748b'
  },
  'Applied': {
    label: 'Applied',
    badgeBg: 'bg-indigo-950/40 text-indigo-300 border border-indigo-800/60',
    badgeText: 'text-indigo-300',
    borderClass: 'border-indigo-500',
    bgHex: '#6366f1'
  },
  'Phone Screen': {
    label: 'Phone Screen',
    badgeBg: 'bg-amber-950/40 text-amber-300 border border-amber-800/60',
    badgeText: 'text-amber-300',
    borderClass: 'border-amber-500',
    bgHex: '#f59e0b'
  },
  'Technical Interview': {
    label: 'Technical Interview',
    badgeBg: 'bg-purple-950/40 text-purple-300 border border-purple-800/60',
    badgeText: 'text-purple-300',
    borderClass: 'border-purple-500',
    bgHex: '#a855f7'
  },
  'Client Interview': {
    label: 'Client Interview',
    badgeBg: 'bg-cyan-950/40 text-cyan-300 border border-cyan-800/60',
    badgeText: 'text-cyan-300',
    borderClass: 'border-cyan-500',
    bgHex: '#06b6d4'
  },
  'Offer': {
    label: 'Offer',
    badgeBg: 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/60',
    badgeText: 'text-emerald-300',
    borderClass: 'border-emerald-500',
    bgHex: '#10b981'
  },
  'Rejected': {
    label: 'Rejected',
    badgeBg: 'bg-rose-950/40 text-rose-300 border border-rose-800/60',
    badgeText: 'text-rose-300',
    borderClass: 'border-rose-500',
    bgHex: '#f43f5e'
  }
};

// Formats string date YYYY-MM-DD into a localized friendly format, e.g. "Jun 11, 2026"
export function formatFriendlyDate(dateStr: string): string {
  if (!dateStr) return '—';
  try {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

// Clean and validate website urls to make them clickable anchors
export function sanitizeUrl(urlStr: string): string {
  if (!urlStr) return '';
  let clean = urlStr.trim();
  if (!/^https?:\/\//i.test(clean)) {
    clean = 'https://' + clean;
  }
  return clean;
}

// Export data block helper
export function exportToJSONFile(data: any, fileName: string = 'job_applications_backup.json') {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
