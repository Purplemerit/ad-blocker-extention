/**
 * License Verifier
 * Verifies JWT license tokens for Pro features
 * Also checks trial status
 */

import { Storage } from '../storage/storage.js';
import { TrialManager } from './trialManager.js';

const LICENSE_SERVER = 'https://api.aegisblock.example.com/verify'; // Replace with actual server
const GRACE_PERIOD_DAYS = 7;

export class LicenseVerifier {
  constructor() {
    this.storage = new Storage();
    this.trialManager = new TrialManager();
    this.cachedLicense = null;
    this.cacheExpiry = null;
  }

  async verify() {
    // Check cache first
    if (this.cachedLicense && this.cacheExpiry > Date.now()) {
      return this.cachedLicense;
    }

    const settings = await this.storage.getSettings();
    const licenseToken = settings.licenseToken;

    // If no license token, check trial status
    if (!licenseToken) {
      const inTrial = await this.trialManager.isInTrial();
      const trialExpired = await this.trialManager.isTrialExpired();
      
      return {
        valid: inTrial && !trialExpired,
        isPro: false,
        inTrial: inTrial && !trialExpired,
        trialExpired: trialExpired
      };
    }

    // Verify token
    try {
      const response = await fetch(LICENSE_SERVER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: licenseToken })
      });

      if (response.ok) {
        const data = await response.json();
        const license = {
          valid: data.valid,
          isPro: data.valid && data.tier === 'pro',
          expiresAt: data.expiresAt,
          inTrial: false,
          trialExpired: false
        };
        
        this.cachedLicense = license;
        this.cacheExpiry = Date.now() + (5 * 60 * 1000); // Cache for 5 minutes
        
        return license;
      }
    } catch (error) {
      console.error('[LicenseVerifier] Error verifying license:', error);
      
      // Grace period: if we've verified before, allow offline access
      const lastVerification = settings.lastLicenseVerification;
      if (lastVerification) {
        const daysSince = (Date.now() - lastVerification) / (1000 * 60 * 60 * 24);
        if (daysSince < GRACE_PERIOD_DAYS) {
          return { valid: true, isPro: true, offline: true, inTrial: false, trialExpired: false };
        }
      }
    }

    // If license verification fails, check trial
    const inTrial = await this.trialManager.isInTrial();
    const trialExpired = await this.trialManager.isTrialExpired();
    
    return {
      valid: inTrial && !trialExpired,
      isPro: false,
      inTrial: inTrial && !trialExpired,
      trialExpired: trialExpired
    };
  }

  async setLicenseToken(token) {
    const settings = await this.storage.getSettings();
    settings.licenseToken = token;
    settings.lastLicenseVerification = Date.now();
    // Clear trial data when license is set
    delete settings.trialStartDate;
    delete settings.trialEndDate;
    await this.storage.saveSettings(settings);
    this.cachedLicense = null; // Clear cache
  }

  async clearLicense() {
    const settings = await this.storage.getSettings();
    delete settings.licenseToken;
    delete settings.lastLicenseVerification;
    await this.storage.saveSettings(settings);
    this.cachedLicense = null;
  }
}

