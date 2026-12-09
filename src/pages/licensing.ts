import { getBaseUrl } from '../utils/url';
export function renderLicensingPage(): HTMLElement {
  const base = getBaseUrl();
  const container = document.createElement('div');
  container.className = 'licensing-page-stage';
  container.style.cssText = 'max-width: 960px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; color: #0f172a;';

  container.innerHTML = `
    <!-- Header -->
    <div style="margin-bottom: 2.5rem;">
      <div style="display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 4px 12px; border-radius: 9999px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.75rem;">
        <span>⚖️ Dual-Licensing Charter</span>
        <span>&bull;</span>
        <span>AGPLv3 &bull; OGL v3.0 &bull; Commercial Licence</span>
      </div>
      <h1 style="font-size: 2.2rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem 0; letter-spacing: -0.02em;">
        Dual-Licensing Charter &amp; Commercial Licensing
      </h1>
      <p style="color: #64748b; font-size: 1rem; margin: 0; line-height: 1.6;">
        The AST Vector Engine, procedural BSL/Makaton/ASL signing runtime, and curriculum platform operate under an enforceable dual-licensing model: unconditionally 100% free under GNU AGPLv3 for schools, parishes, prisons, and families, alongside commercial B2B licences for proprietary, enterprise, and OEM deployments.
      </p>
    </div>

    <!-- Track A: Free Humanitarian Commons Grid -->
    <div style="margin-bottom: 1.5rem;">
      <div style="font-size: 0.78rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #15803d; margin-bottom: 0.75rem;">
        Track A &mdash; Free Educational &amp; Humanitarian Commons (GNU AGPLv3 + OGL v3.0)
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
        <div style="background: #ffffff; border: 1.5px solid #16a34a; border-radius: 12px; padding: 1.5rem; box-shadow: 0 2px 8px rgba(22, 163, 74, 0.08);">
          <span style="font-size: 0.75rem; font-weight: 800; background: #dcfce7; color: #15803d; padding: 2px 8px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">
            COVENANT GRANT
          </span>
          <h2 style="font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">Catholic Schools &amp; Parishes</h2>
          <strong style="color: #15803d; font-size: 0.88rem; display: block; margin-bottom: 8px;">100% Free in Perpetuity</strong>
          <p style="font-size: 0.84rem; color: #475569; line-height: 1.5; margin: 0;">
            All Catholic primary &amp; secondary schools, diocesan multi-academy trusts (MATs), mission schools, parishes, and religious orders worldwide are granted unconditional free access forever.
          </p>
        </div>

        <div style="background: #ffffff; border: 1.5px solid #0284c7; border-radius: 12px; padding: 1.5rem; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.08);">
          <span style="font-size: 0.75rem; font-weight: 800; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">
            GLOBAL EQUITY GRANT
          </span>
          <h2 style="font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">State Schools, Prisons &amp; Emerging Nations</h2>
          <strong style="color: #0284c7; font-size: 0.88rem; display: block; margin-bottom: 8px;">100% Free Open Education</strong>
          <p style="font-size: 0.84rem; color: #475569; line-height: 1.5; margin: 0;">
            Maintained schools, secure air-gapped prison education units, and developing-world community hubs receive unrestricted access with full offline deployment rights to bridge the digital divide.
          </p>
        </div>
      </div>
    </div>

    <!-- Track B: Enterprise & Commercial Licensing -->
    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #f8fafc; border: 1.5px solid #334155; border-radius: 14px; padding: 1.75rem; margin-bottom: 2.5rem; box-shadow: 0 6px 20px rgba(15, 23, 42, 0.14);">
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.75rem;">
        <span style="font-size: 0.75rem; font-weight: 800; background: #f59e0b; color: #0f172a; padding: 3px 10px; border-radius: 4px; letter-spacing: 0.04em;">
          TRACK B &bull; COMMERCIAL &amp; ENTERPRISE LICENCE
        </span>
        <span style="font-size: 0.8rem; color: #cbd5e1; font-weight: 600;">
          Proprietary Rights &bull; Closed-Source SDK &bull; Vendor SLAs
        </span>
      </div>
      <h2 style="font-size: 1.3rem; font-weight: 800; color: #ffffff; margin: 0 0 0.6rem 0;">
        Commercial EdTech, Accessibility SDK, LMS &amp; Industrial OEM Licensing
      </h2>
      <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 1rem 0;">
        A separate Track B Commercial Licence is required for commercial software vendors, publishers, SaaS platforms, digital signage / DOOH operators, and OEM hardware integrators wishing to embed or distribute the engine without GNU AGPLv3 source-disclosure obligations.
      </p>
      <ul style="font-size: 0.86rem; color: #e2e8f0; line-height: 1.7; margin: 0 0 1.25rem 0; padding-left: 1.25rem;">
        <li>
          <strong>Proprietary Embedding &amp; AGPLv3 Exemption:</strong> Embed the AST Vector Player, binary <code style="color: #fde68a;">.astb</code> toolchain, pure-SVG Flash (<code style="color: #fde68a;">.swf</code>) compatibility stack, or 3D procedural BSL/Makaton/ASL avatar SDK inside closed-source products and commercial SaaS platforms.
        </li>
        <li>
          <strong>Low-Spec Hardware, Kiosk &amp; DOOH Fleets:</strong> Deploy the sub-8 MB RAM, zero-CDN vector runtime on commercial digital signage, retail shelf-edge displays, transit screens, or air-gapped institutional networks.
        </li>
        <li>
          <strong>Commercial SLAs, White-Labelling &amp; Custom Engineering:</strong> Obtain guaranteed support SLAs, bespoke curriculum or cartridge pipelines, commercial indemnification, and institutional MAT or vendor deployment agreements.
        </li>
      </ul>
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding-top: 1rem; border-top: 1px solid rgba(148, 163, 184, 0.25);">
        <div style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.5; max-width: 560px;">
          <strong style="color: #ffffff;">Governance &amp; Commercial Enquiries:</strong> Track B licensing is contracted directly with copyright holder <strong>Joseph Brewerton</strong> (Bristol, England) on a commercial cost-recovery and mission-endowment basis, as detailed in <a href="https://github.com/josephbrewerton-oss/wwwebucation/blob/main/LICENSE.md" target="_blank" rel="noreferrer" style="color: #38bdf8; text-decoration: underline;">LICENSE.md</a>.
        </div>
        <a href="mailto:joseph.brewerton@gmail.com?subject=Commercial%20Licensing%20Enquiry%20-%20AST%20Vector%20Engine" style="display: inline-flex; align-items: center; gap: 8px; padding: 0.65rem 1.15rem; border-radius: 8px; background: #38bdf8; color: #0f172a; font-weight: 800; font-size: 0.85rem; text-decoration: none; white-space: nowrap;">
          Request Commercial Terms &rarr;
        </a>
      </div>
    </div>

    <!-- Dual License Section -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.75rem; margin-bottom: 2.5rem;">
      <h2 style="font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 0.75rem 0;">Dual-Licensing Framework &amp; Upstream Licences</h2>
      <p style="font-size: 0.92rem; color: #334155; line-height: 1.6; margin: 0 0 1rem 0;">
        The client-side Single Page Application, AST Vector Player, binary bytecode compiler, and procedural sign-language runtime are dual-licensed (<code style="color: #0f172a;">AGPL-3.0-or-later OR Commercial-License</code>):
      </p>
      <ul style="font-size: 0.88rem; color: #475569; line-height: 1.8; margin: 0; padding-left: 1.25rem;">
        <li>
          <strong>Track A &mdash; GNU Affero General Public License v3.0 (<a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">AGPLv3</a>):</strong>
          100% free for educational use, research, and open-source deployments. Under AGPLv3 Section 13, any party operating a modified version over a network (including hosted LMS, SaaS, or commercial signage networks) must release the complete corresponding source code under AGPLv3 unless licensed under Track B. Inspect the source code on
          <a href="https://github.com/josephbrewerton-oss/wwwebucation" target="_blank" rel="noreferrer" style="color: #0284c7; font-weight: 700; text-decoration: underline;">GitHub (josephbrewerton-oss/wwwebucation)</a>.
        </li>
        <li>
          <strong>Track B &mdash; Commercial &amp; Enterprise Licence:</strong>
          Grants proprietary, closed-source embedding, OEM fleet deployment, white-label distribution, and vendor SLA rights without AGPLv3 copyleft obligations. All external repository contributions are subject to contributor licensing terms to preserve clean dual-licensing provenance.
        </li>
        <li>
          <strong>Open Government Licence v3.0 (<a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">OGL v3.0</a>):</strong>
          Contains public sector information licensed under the Open Government Licence v3.0, incorporating UK National Curriculum frameworks and Oak National Academy unit trajectories.
        </li>
        <li>
          <strong>Third-Party Open-Source Runtime (<a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">Apache 2.0</a>):</strong>
          Optional on-device Tier-2 WebGPU inference uses <code style="color: #0f172a;">@mlc-ai/web-llm</code> (MLC AI) and optional SmolLM2 weights (Hugging Face), each licensed under the Apache License, Version 2.0.
        </li>
        <li>
          <strong>Public Domain Literary &amp; Liturgical Sources:</strong>
          Plays by William Shakespeare and traditional Latin liturgical and Scripture excerpts (Latin Vulgate and Douay-Rheims) are in the public domain.
        </li>
      </ul>
    </div>

    <!-- Legacy Format Conversion & Trademark Notice -->
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.75rem; margin-bottom: 2.5rem;">
      <h2 style="font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 0.75rem 0;">Legacy Format Conversion, User Rights &amp; Trademarks</h2>
      <ul style="font-size: 0.88rem; color: #475569; line-height: 1.75; margin: 0; padding-left: 1.25rem;">
        <li>
          <strong>100% Local On-Device Conversion:</strong> The Flash (<code style="color: #0f172a;">.swf</code>), standalone HTML5 simulation, and syllabus import tools run entirely inside your browser using clean-room code. User-supplied files are never uploaded to, stored on, or redistributed by our servers.
        </li>
        <li>
          <strong>User Content Responsibility:</strong> Teachers, schools, and learners are responsible for ensuring they own, authored, or hold the appropriate licence or permission to convert, update, or reuse any third-party <code style="color: #0f172a;">.swf</code>, HTML5 simulation, or curriculum file they load locally.
        </li>
        <li>
          <strong>Sign Language Learning &amp; Training Aid:</strong> The procedural BSL, ASL, and Makaton-style signing avatar is an assistive educational and practice tool to help pupils and staff learn and reinforce signs. It is not an alternative to or replacement for a qualified human BSL/ASL interpreter, Deaf tutor, or accredited Makaton training.
        </li>
        <li>
          <strong>Independent Tooling &amp; Trademark Notice:</strong> References to third-party formats, curricula, and communication systems are descriptive only. Adobe and Flash are trademarks of Adobe Inc.; Makaton is a registered trademark of The Makaton Charity; AQA, Edexcel, and OCR are trademarks of their respective awarding bodies. St Joseph's Curriculum Portal is an independent dual-licensed project and is not affiliated with or endorsed by any of those organisations.
        </li>
      </ul>
    </div>

    <!-- Back to Home -->
    <div style="text-align: center; padding-top: 1.5rem; border-top: 1px solid #e2e8f0;">
      <a href="${base}" style="color: #0284c7; font-weight: 700; text-decoration: none;">&larr; Back to St Joseph's Portal</a>
    </div>
  `;

  return container;
}

export default renderLicensingPage;
