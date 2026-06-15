// Job application status definitions
export type ApplicationStatus =
  | 'Drafting'
  | 'Applied'
  | 'Phone Screen'
  | 'Technical Interview'
  | 'Client Interview'
  | 'Offer'
  | 'Rejected';

// Work models
export type WorkModel = 'Remote' | 'Hybrid' | 'On-site';

// Application source choices
export type ApplicationSource =
  | 'LinkedIn'
  | 'Company Website'
  | 'Indeed'
  | 'Upwork'
  | 'Recruiter'
  | 'Referral'
  | 'Other';

// Individual application interface
export interface JobApplication {
  id: string;
  
  // Company details
  companyName: string;
  website: string;
  industry: string;
  
  // Role info
  jobTitle: string;
  workModel: WorkModel;
  salaryRange: string;
  appliedVia?: ApplicationSource; // Optional to support older saved items gracefully
  
  // Key contacts
  hiringManagerName: string;
  managerLinkedIn: string;
  managerEmail: string;
  
  // Timeline dates (stored as YYYY-MM-DD or empty string)
  dateApplied: string;
  lastContactDate: string;
  nextFollowUpDate: string;
  
  // Current phase
  status: ApplicationStatus;
  
  // Assets & Documents
  resumeLink: string;
  coverLetterLink: string;
  jobPostUrl: string;
  
  // Interaction logs / Notes
  notes: string;
  
  // Automatic timestamps
  createdAt: string;
  updatedAt: string;
}

// Configured webhooks interface
export interface WebhookConfig {
  n8nUrl: string;
  clayUrl: string;
  instantlyUrl: string;
  enabled: boolean;
}
