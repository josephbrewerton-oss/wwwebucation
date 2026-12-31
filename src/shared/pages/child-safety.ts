import { getBaseUrl } from '../../utils/url';
import { getSiteConfig } from '../../services/siteConfigStore';

function escapeHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export function renderChildSafetyPage(): HTMLElement {
  const base = getBaseUrl();
  const brand = getSiteConfig().brand;
  const portalFullName = escapeHtml(brand.fullName || 'Open Cartridge Portal');
  const portalShortName = escapeHtml(brand.shortName || 'Portal');
  const container = document.createElement('div');
  container.className = 'child-safety-page-stage';
  container.style.cssText = 'max-width: 960px; margin: 0 auto; padding: 2.5rem 1.5rem 4rem; color: #1e293b;';

  container.innerHTML = `
    <!-- Header Banner -->
    <div style="background: linear-gradient(135deg, #065f46 0%, #047857 100%); border-radius: 18px; padding: 2.5rem 2rem; color: #ffffff; margin-bottom: 2.5rem; box-shadow: 0 10px 25px -5px rgba(4, 120, 87, 0.25);">
      <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(255, 255, 255, 0.15); padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; margin-bottom: 1rem;">
        <span>🛡️ Verified Child-Safe Environment</span>
      </div>
      <h1 style="font-size: 2.2rem; font-weight: 800; margin: 0 0 1rem; letter-spacing: -0.02em; line-height: 1.2;">
        Our Child Safety &amp; Safeguarding Guarantee
      </h1>
      <p style="font-size: 1.1rem; color: #a7f3d0; margin: 0; line-height: 1.6; max-width: 780px;">
        ${portalFullName} is engineered as a safe, private sanctuary for young learners (ages 5–16). 
        Every AI interaction, curriculum challenge, and diagnostic operates under zero-tolerance child safeguarding controls in accordance with KCSIE.
      </p>
    </div>

    <!-- Core KCSIE Standards -->
    <div style="display: flex; flex-direction: column; gap: 1.25rem; margin-bottom: 2.5rem;">
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.5rem; box-shadow: 0 2px 4px rgba(0,0,0,0.03);">
        <strong style="color: #047857; font-size: 1.05rem; display: block; margin-bottom: 6px;">1. Zero External Chat &amp; Zero Inappropriate Content</strong>
        <p style="font-size: 0.9rem; color: #475569; margin: 0; line-height: 1.6;">There are no unmoderated chat rooms, direct messaging, or public user forums. Children cannot be contacted by strangers or other users.</p>
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.5rem; box-shadow: 0 2px 4px rgba(0,0,0,0.03);">
        <strong style="color: #047857; font-size: 1.05rem; display: block; margin-bottom: 6px;">2. Keeping Children Safe in Education (KCSIE) Alignment</strong>
        <p style="font-size: 0.9rem; color: #475569; margin: 0; line-height: 1.6;">Engineered in compliance with the UK Department for Education's statutory guidance. Filtered, age-appropriate content across all subjects.</p>
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.5rem; box-shadow: 0 2px 4px rgba(0,0,0,0.03);">
        <strong style="color: #047857; font-size: 1.05rem; display: block; margin-bottom: 6px;">3. Zero Commercial Exploitation or Adverts</strong>
        <p style="font-size: 0.9rem; color: #475569; margin: 0; line-height: 1.6;">No advertisements, in-app purchases, loot boxes, or commercial sponsorship. Children learn without persuasive commercial design.</p>
      </div>
    </div>

    <!-- Back to Home -->
    <div style="text-align: center; padding-top: 1.5rem; border-top: 1px solid #e2e8f0;">
      <a href="${base}" style="color: #0284c7; font-weight: 700; text-decoration: none;">&larr; Back to ${portalShortName}</a>
    </div>
  `;

  return container;
}

export default renderChildSafetyPage;
