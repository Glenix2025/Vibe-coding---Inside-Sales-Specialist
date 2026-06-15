import { JobApplication, WebhookConfig } from './types';

// Load initial webhook configuration or provide placeholders
export function getStoredWebhookConfig(): WebhookConfig {
  const defaults: WebhookConfig = {
    n8nUrl: '',
    clayUrl: '',
    instantlyUrl: '',
    enabled: false,
  };
  
  if (typeof window === 'undefined') return defaults;
  
  try {
    const data = localStorage.getItem('job_tracker_webhooks');
    return data ? JSON.parse(data) : defaults;
  } catch (error) {
    console.error('Error loading webhooks config:', error);
    return defaults;
  }
}

// Persist webhook configuration
export function saveWebhookConfig(config: WebhookConfig) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('job_tracker_webhooks', JSON.stringify(config));
}

// System logging for UI simulation feedback
export interface AutomationLog {
  id: string;
  timestamp: string;
  system: 'n8n' | 'Clay' | 'Instantly.ai';
  applicationName: string;
  company: string;
  status: 'info' | 'success' | 'error';
  message: string;
}

export function getAutomationLogs(): AutomationLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem('job_tracker_webhook_logs');
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addAutomationLog(system: 'n8n' | 'Clay' | 'Instantly.ai', app: JobApplication, status: 'info' | 'success' | 'error', message: string) {
  if (typeof window === 'undefined') return;
  const logs = getAutomationLogs();
  const newLog: AutomationLog = {
    id: Math.random().toString(36).substring(2, 9),
    timestamp: new Date().toLocaleTimeString(),
    system,
    applicationName: `${app.jobTitle} at ${app.companyName}`,
    company: app.companyName,
    status,
    message,
  };
  localStorage.setItem('job_tracker_webhook_logs', JSON.stringify([newLog, ...logs].slice(0, 100)));
}

/**
 * Trigger n8n webhook - Typically used to automate tracking channels or trigger Slack messages.
 * @param application The changed job application data
 * @param triggerType The event that triggered this hook ('created' | 'updated' | 'status_changed')
 */
export async function triggerN8nWebhook(application: JobApplication, triggerType: 'created' | 'updated' | 'status_changed'): Promise<boolean> {
  const config = getStoredWebhookConfig();
  if (!config.enabled || !config.n8nUrl) {
    addAutomationLog('n8n', application, 'info', `Webhook bypassed (disabled or URL empty) - Trigger: ${triggerType}`);
    return false;
  }

  addAutomationLog('n8n', application, 'info', `Initiating trigger request... Event: [${triggerType}]`);

  try {
    // Send actual POST request
    const response = await fetch(config.n8nUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event: triggerType,
        timestamp: new Date().toISOString(),
        source: 'JobApplicationTrackerPWA',
        data: application
      }),
    });

    if (response.ok) {
      addAutomationLog('n8n', application, 'success', `Successfully pinged n8n. Status: ${response.status}`);
      return true;
    } else {
      throw new Error(`Endpoint returned status ${response.status}`);
    }
  } catch (error: any) {
    console.error('n8n webhook warning/error:', error);
    addAutomationLog('n8n', application, 'error', `Failed to deliver payload: ${error.message || error}`);
    return false;
  }
}

/**
 * Trigger Clay webhook - Typically used for automated contact/company research, LinkedIn profile enrichment, and scraping.
 */
export async function triggerClayEnrichment(application: JobApplication): Promise<boolean> {
  const config = getStoredWebhookConfig();
  if (!config.enabled || !config.clayUrl) {
    addAutomationLog('Clay', application, 'info', 'Enrichment skipped (disabled or Clay URL empty)');
    return false;
  }

  addAutomationLog('Clay', application, 'info', `Requesting data enrichment for company: ${application.companyName}`);

  try {
    const response = await fetch(config.clayUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'enrich_company_job',
        targetCompany: application.companyName,
        domain: application.website,
        industry: application.industry,
        role: application.jobTitle,
        contactName: application.hiringManagerName,
        contactEmail: application.managerEmail,
        contactLinkedIn: application.managerLinkedIn,
        timestamp: new Date().toISOString()
      }),
    });

    if (response.ok) {
      addAutomationLog('Clay', application, 'success', `Clay enrichment triggered. Status: ${response.status}`);
      return true;
    } else {
      throw new Error(`Endpoint returned status ${response.status}`);
    }
  } catch (error: any) {
    console.error('Clay webhook warning/error:', error);
    addAutomationLog('Clay', application, 'error', `Enrichment API error: ${error.message || error}`);
    return false;
  }
}

/**
 * Trigger Instantly.ai webhook - Typically used to instantly sequence cold outbound follow-ups or relationship warmups.
 */
export async function triggerInstantlySequence(application: JobApplication): Promise<boolean> {
  const config = getStoredWebhookConfig();
  if (!config.enabled || !config.instantlyUrl) {
    addAutomationLog('Instantly.ai', application, 'info', 'Sequence trigger skipped (disabled or URL empty)');
    return false;
  }

  if (!application.managerEmail) {
    addAutomationLog('Instantly.ai', application, 'error', 'Failed: hiring manager email is blank');
    return false;
  }

  addAutomationLog('Instantly.ai', application, 'info', `Pushing manager to sequence: ${application.managerEmail}`);

  try {
    const response = await fetch(config.instantlyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: application.managerEmail,
        firstName: application.hiringManagerName ? application.hiringManagerName.split(' ')[0] : 'there',
        lastName: application.hiringManagerName && application.hiringManagerName.includes(' ') ? application.hiringManagerName.split(' ').slice(1).join(' ') : '',
        companyName: application.companyName,
        jobTitle: application.jobTitle,
        dateApplied: application.dateApplied,
        notes: application.notes,
        triggerSource: 'AppStatusUpdate'
      }),
    });

    if (response.ok) {
      addAutomationLog('Instantly.ai', application, 'success', `Instantly warmup sequenced. Status: ${response.status}`);
      return true;
    } else {
      throw new Error(`Endpoint returned status ${response.status}`);
    }
  } catch (error: any) {
    console.error('Instantly webhook warning/error:', error);
    addAutomationLog('Instantly.ai', application, 'error', `Sequence trigger failed: ${error.message || error}`);
    return false;
  }
}
