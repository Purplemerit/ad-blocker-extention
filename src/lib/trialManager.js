/**
 * Trial Manager
 * Handles free trial period (2-3 days) before requiring payment
 */

import { Storage } from '../storage/storage.js';

const TRIAL_DURATION_DAYS = 7; // 3-day free trial
const TRIAL_DURATION_MS = TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;

export class TrialManager {
  constructor() {
    this.storage = new Storage();
  }

  /**
   * Initialize trial for new users
   * Returns true if trial was started, false if already exists
   */
  async startTrial() {
    const settings = await this.storage.getSettings();
    
    // If user already has a license, don't start trial
    if (settings.licenseToken) {
      return false;
    }
    
    // If trial already started, don't restart it
    if (settings.trialStartDate) {
      return false;
    }
    
    // Start trial
    settings.trialStartDate = Date.now();
    settings.trialEndDate = Date.now() + TRIAL_DURATION_MS;
    await this.storage.saveSettings(settings);
    
    console.log('[TrialManager] Trial started. Ends at:', new Date(settings.trialEndDate));
    return true;
  }

  /**
   * Check if user is in trial period
   */
  async isInTrial() {
    const settings = await this.storage.getSettings();
    
    // If user has a valid license, they're not in trial
    if (settings.licenseToken) {
      return false;
    }
    
    // Check if trial exists and hasn't expired
    if (!settings.trialStartDate) {
      // No trial started yet - start it now
      await this.startTrial();
      return true;
    }
    
    const now = Date.now();
    const trialEndDate = settings.trialEndDate || (settings.trialStartDate + TRIAL_DURATION_MS);
    
    return now < trialEndDate;
  }

  /**
   * Check if trial has expired
   */
  async isTrialExpired() {
    const settings = await this.storage.getSettings();
    
    // If user has a valid license, trial is not expired
    if (settings.licenseToken) {
      return false;
    }
    
    if (!settings.trialStartDate) {
      // No trial started - not expired yet (will start on first use)
      return false;
    }
    
    const now = Date.now();
    const trialEndDate = settings.trialEndDate || (settings.trialStartDate + TRIAL_DURATION_MS);
    
    return now >= trialEndDate;
  }

  /**
   * Get trial status information
   */
  async getTrialStatus() {
    const settings = await this.storage.getSettings();
    const now = Date.now();
    
    // If user has license, return pro status
    if (settings.licenseToken) {
      return {
        inTrial: false,
        expired: false,
        hasLicense: true,
        daysRemaining: null,
        hoursRemaining: null,
        percentageRemaining: 100
      };
    }
    
    // Check trial status
    if (!settings.trialStartDate) {
      // Trial not started - will start on first use
      return {
        inTrial: false,
        expired: false,
        hasLicense: false,
        daysRemaining: TRIAL_DURATION_DAYS,
        hoursRemaining: TRIAL_DURATION_DAYS * 24,
        percentageRemaining: 100,
        notStarted: true
      };
    }
    
    const trialEndDate = settings.trialEndDate || (settings.trialStartDate + TRIAL_DURATION_MS);
    const remaining = trialEndDate - now;
    const expired = remaining <= 0;
    
    if (expired) {
      return {
        inTrial: false,
        expired: true,
        hasLicense: false,
        daysRemaining: 0,
        hoursRemaining: 0,
        percentageRemaining: 0
      };
    }
    
    const daysRemaining = Math.ceil(remaining / (24 * 60 * 60 * 1000));
    const hoursRemaining = Math.ceil(remaining / (60 * 60 * 1000));
    const percentageRemaining = Math.round((remaining / TRIAL_DURATION_MS) * 100);
    
    return {
      inTrial: true,
      expired: false,
      hasLicense: false,
      daysRemaining,
      hoursRemaining,
      percentageRemaining,
      trialEndDate
    };
  }

  /**
   * Get formatted trial message
   */
  async getTrialMessage() {
    const status = await this.getTrialStatus();
    
    if (status.hasLicense) {
      return 'Pro Version Active';
    }
    
    if (status.notStarted) {
      return `Free Trial: ${TRIAL_DURATION_DAYS} days`;
    }
    
    if (status.expired) {
      return 'Trial Expired - Upgrade Required';
    }
    
    if (status.daysRemaining > 1) {
      return `Free Trial: ${status.daysRemaining} days left`;
    } else if (status.hoursRemaining > 1) {
      return `Free Trial: ${status.hoursRemaining} hours left`;
    } else {
      return `Free Trial: ${Math.ceil(status.hoursRemaining)} hour left`;
    }
  }

  /**
   * Check if user should see payment prompt
   * Shows prompt when trial has less than 1 day remaining or has expired
   */
  async shouldShowPaymentPrompt() {
    const status = await this.getTrialStatus();
    
    // Don't show if they have a license
    if (status.hasLicense) {
      return false;
    }
    
    // Show if expired
    if (status.expired) {
      return true;
    }
    
    // Show if less than 1 day remaining
    if (status.daysRemaining <= 1) {
      return true;
    }
    
    // Check if user has dismissed the prompt recently (don't spam them)
    const settings = await this.storage.getSettings();
    const lastPromptDismissed = settings.lastPaymentPromptDismissed || 0;
    const hoursSinceDismiss = (Date.now() - lastPromptDismissed) / (60 * 60 * 1000);
    
    // Don't show again if dismissed within last 12 hours
    if (hoursSinceDismiss < 12) {
      return false;
    }
    
    return status.daysRemaining <= 1;
  }

  /**
   * Mark payment prompt as dismissed
   */
  async dismissPaymentPrompt() {
    const settings = await this.storage.getSettings();
    settings.lastPaymentPromptDismissed = Date.now();
    await this.storage.saveSettings(settings);
  }

  /**
   * Reset trial (for testing purposes)
   */
  async resetTrial() {
    const settings = await this.storage.getSettings();
    delete settings.trialStartDate;
    delete settings.trialEndDate;
    delete settings.lastPaymentPromptDismissed;
    await this.storage.saveSettings(settings);
  }
}

