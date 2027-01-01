import { getBaseUrl } from '../../utils/url';
import { getSiteConfig } from '../../services/siteConfigStore';

function escapeHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export function renderLicensingPage(): HTMLElement {
  const base = getBaseUrl();
  const brand = getSiteConfig().brand;
  const portalFullName = escapeHtml(brand.fullName || 'Open Cartridge Portal');
  const portalShortName = escapeHtml(brand.shortName || 'Portal');
  const container = document.createElement('div');
  container.className = 'licensing-page-stage';
  container.style.cssText = 'max-width: 960px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; color: #0f172a;';

  container.innerHTML = `
    <!-- Header -->
    <div style="margin-bottom: 2.5rem;">
      <div style="display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 4px 12px; border-radius: 9999px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.75rem;">
        <span>⚖️ Layered Dual-Licensing Charter</span>
        <span>&bull;</span>
        <span>AGPLv3 &bull; MIT Spec &bull; CC-BY-SA 4.0 &bull; OGL v3.0 &bull; Commercial</span>
      </div>
      <h1 style="font-size: 2.2rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem 0; letter-spacing: -0.02em;">
        Dual-Licensing Charter &amp; Open Standard Terms
      </h1>
      <p style="color: #64748b; font-size: 1rem; margin: 0; line-height: 1.6;">
        <strong>Lumina Player &amp; Lumina Sign &mdash; Bring your media to life, your way.</strong> Our runtime, sign-language interpreter, format specification, and 99-module educational sample library use a clean four-layer licensing model: an <strong>MIT-licensed open format</strong> with <strong>100% author ownership of user cartridges</strong>, a <strong>GNU AGPLv3 / Commercial</strong> engine and <strong>Lumina Sign</strong> SDK, and a <strong>CC-BY-SA 4.0 / Commercial</strong> reference curriculum library.
      </p>
    </div>

    <!-- Four-Bucket Licensing Matrix -->
    <div style="margin-bottom: 2.25rem;">
      <div style="font-size: 0.78rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #0f172a; margin-bottom: 0.75rem;">
        At a Glance &mdash; What Is Licensed Under What
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem;">
        <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 1.15rem;">
          <span style="font-size: 0.7rem; font-weight: 800; background: #f3e8ff; color: #6b21a8; padding: 2px 8px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">AGPLv3 OR COMMERCIAL</span>
          <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">Engine, Player, Sign &amp; SDKs</h2>
          <p style="font-size: 0.82rem; color: #475569; line-height: 1.5; margin: 0;">
            Lumina Player, <strong>Lumina Sign</strong> (BSL/Makaton/ASL), Gesture VM, <code>.astb</code> compiler, clean-room SWF/PICO-8/6502 runtimes, WASM BIOS &amp; Host SPA. Free under AGPLv3; Track B licence for closed commercial embedding.
          </p>
        </div>

        <div style="background: #ffffff; border: 1.5px solid #38bdf8; border-radius: 12px; padding: 1.15rem;">
          <span style="font-size: 0.7rem; font-weight: 800; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">MIT LICENSE</span>
          <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">.ast Spec &amp; Starters</h2>
          <p style="font-size: 0.82rem; color: #475569; line-height: 1.5; margin: 0;">
            The <code>.ast</code> / <code>.astb</code> format specification, JSON Schemas, and minimal starter templates are MIT-licensed so anyone or any AI tool can build for the format freely.
          </p>
        </div>

        <div style="background: #ffffff; border: 1.5px solid #16a34a; border-radius: 12px; padding: 1.15rem;">
          <span style="font-size: 0.7rem; font-weight: 800; background: #dcfce7; color: #15803d; padding: 2px 8px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">100% AUTHOR-OWNED</span>
          <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">Your Own Cartridges</h2>
          <p style="font-size: 0.82rem; color: #475569; line-height: 1.5; margin: 0;">
            Explicit <strong>Cartridge Content Exception</strong>: authoring, compiling, or running your own <code>.ast</code> / <code>.svg</code> / <code>.astb</code> media never brings your content under AGPLv3.
          </p>
        </div>

        <div style="background: #ffffff; border: 1.5px solid #f59e0b; border-radius: 12px; padding: 1.15rem;">
          <span style="font-size: 0.7rem; font-weight: 800; background: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; display: inline-block; margin-bottom: 8px;">CC-BY-SA 4.0 / COMMERCIAL</span>
          <h2 style="font-size: 1rem; font-weight: 800; color: #0f172a; margin: 0 0 6px 0;">99-Module Sample Pack</h2>
          <p style="font-size: 0.82rem; color: #475569; line-height: 1.5; margin: 0;">
            The bundled St Joseph's sample curriculum cartridges (maps, 150-in-1 lab, phonics, STEM &amp; humanities) are CC-BY-SA 4.0 (with OGL v3.0 where applicable), or Track B Commercial.
          </p>
        </div>
      </div>
    </div>

    <!-- Track A: Free Humanitarian Commons Grid -->
    <div style="margin-bottom: 1.5rem;">
      <div style="font-size: 0.78rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #15803d; margin-bottom: 0.75rem;">
        Track A &mdash; Free Educational &amp; Humanitarian Commons (GNU AGPLv3 + CC-BY-SA 4.0 + OGL v3.0)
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
          TRACK B &bull; COMMERCIAL &amp; WHITE-LABEL LICENCE
        </span>
        <span style="font-size: 0.8rem; color: #cbd5e1; font-weight: 600;">
          Reskinnable Platform &bull; Decoupled SDKs &bull; Vendor SLAs
        </span>
      </div>
      <h2 style="font-size: 1.3rem; font-weight: 800; color: #ffffff; margin: 0 0 0.6rem 0;">
        White-Label Learning Platform (Reskin to Teach Anything) &amp; Standalone SDKs
      </h2>
      <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 1.15rem 0;">
        ${portalFullName} is simply <strong style="color: #ffffff;">Live Educational Sample Set #1</strong> running on Lumina Player. Because branding, navigation, and lessons are driven entirely by declarative <code style="color: #fde68a;">.ast</code> manifests and self-mounting cartridges with zero cloud backend, organisations can reskin the entire platform to teach any domain—from offshore, maritime, rail, and industrial compliance to NHS clinical training, vocational courses, and defence or secure-estate education. Our three core subsystems are deliberately segregated over thin messaging boundaries so Track B customers can license the full white-label platform or embed individual runtimes standalone without GNU AGPLv3 source-disclosure obligations:
      </p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 0.9rem; margin-bottom: 1.25rem;">
        <div style="background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 10px; padding: 1rem;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Module 1 &bull; Full Platform</div>
          <div style="font-size: 0.95rem; font-weight: 800; color: #ffffff; margin-bottom: 6px;">White-Label Sovereign Portal</div>
          <p style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.5; margin: 0;">
            Reskin the sub-20 KB offline-first SPA, on-device AI tutor, and PDF workbook compiler for any brand, syllabus, or air-gapped workforce—with zero per-seat cloud compute bills and zero pupil/staff data egress.
          </p>
        </div>
        <div style="background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 10px; padding: 1rem;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #fbbf24; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Module 2 &bull; Standalone Engine</div>
          <div style="font-size: 0.95rem; font-weight: 800; color: #ffffff; margin-bottom: 6px;">Lumina Vector Player &amp; SWF Runtime</div>
          <p style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.5; margin: 0;">
            Embed the zero-dependency, sub-8 MB RAM interactive simulation, binary <code style="color: #fde68a;">.astb</code>, and pure-SVG Flash (<code style="color: #fde68a;">.swf</code>) engine inside commercial LMS products, publishers' catalogues, kiosks, or DOOH signage fleets.
          </p>
        </div>
        <div style="background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 10px; padding: 1rem;">
          <div style="font-size: 0.72rem; font-weight: 800; color: #4ade80; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Module 3 &bull; Standalone SDK</div>
          <div style="font-size: 0.95rem; font-weight: 800; color: #ffffff; margin-bottom: 6px;">Lumina Sign (BSL, Makaton &amp; ASL)</div>
          <p style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.5; margin: 0;">
            Drop the zero-video, 60 FPS procedural <strong>Lumina Sign</strong> interpreter into public-sector portals, healthcare sites, transit displays, or third-party web apps with instant offline execution and Document PiP.
          </p>
        </div>
      </div>
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding-top: 1rem; border-top: 1px solid rgba(148, 163, 184, 0.25);">
        <div style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.5; max-width: 560px;">
          <strong style="color: #ffffff;">Governance &amp; Commercial Enquiries:</strong> Track B licensing, custom reskinning, and vendor SLAs are contracted directly with copyright holder <strong>Joseph Brewerton</strong> (Bristol, England) on a commercial cost-recovery and mission-endowment basis, as detailed in <a href="https://github.com/josephbrewerton-oss/wwwebucation/blob/main/LICENSE.md" target="_blank" rel="noreferrer" style="color: #38bdf8; text-decoration: underline;">LICENSE.md</a>.
        </div>
        <a href="mailto:joseph.brewerton@gmail.com?subject=Commercial%20Licensing%20Enquiry%20-%20White-Label%20Platform%20%26%20SDK" style="display: inline-flex; align-items: center; gap: 8px; padding: 0.65rem 1.15rem; border-radius: 8px; background: #38bdf8; color: #0f172a; font-weight: 800; font-size: 0.85rem; text-decoration: none; white-space: nowrap;">
          Request Commercial Terms &rarr;
        </a>
      </div>
    </div>

    <!-- Dual License Section -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.75rem; margin-bottom: 2.5rem;">
      <h2 style="font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 0.75rem 0;">Dual-Licensing Framework &amp; Upstream Licences</h2>
      <p style="font-size: 0.92rem; color: #334155; line-height: 1.6; margin: 0 0 1rem 0;">
        The client-side Single Page Application, Lumina Player, <strong>Lumina Sign</strong>, and the binary bytecode compiler are dual-licensed (<code style="color: #0f172a;">AGPL-3.0-or-later OR Commercial-License</code>), while the <code style="color: #0f172a;">.ast</code> format specification &amp; starter templates are MIT-licensed and user-authored cartridges remain 100% owned by their authors:
      </p>
      <ul style="font-size: 0.88rem; color: #475569; line-height: 1.8; margin: 0; padding-left: 1.25rem;">
        <li>
          <strong>Track A &mdash; GNU Affero General Public License v3.0 (<a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">AGPLv3</a>):</strong>
          100% free for educational use, research, and open-source deployments. Under AGPLv3 Section 13, any party operating a modified version over a network (including hosted LMS, SaaS, or commercial signage networks) must release the complete corresponding source code under AGPLv3 unless licensed under Track B. Inspect the source code on
          <a href="https://github.com/josephbrewerton-oss/wwwebucation" target="_blank" rel="noreferrer" style="color: #0284c7; font-weight: 700; text-decoration: underline;">GitHub (josephbrewerton-oss/wwwebucation)</a>.
        </li>
        <li>
          <strong>Format Specification, JSON Schema &amp; Starter Templates (<a href="https://opensource.org/licenses/MIT" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">MIT License</a>):</strong>
          The declarative <code style="color: #0f172a;">.ast</code> / <code style="color: #0f172a;">.astb</code> language grammar, schemas, and minimal starter templates are permissively licensed under MIT so developers, educators, publishers, and on-device AI models can author and target the format with zero copyleft friction.
        </li>
        <li>
          <strong>Explicit Cartridge Content Exception (100% Author Ownership):</strong>
          Creating, compiling, hosting, or playing your own <code style="color: #0f172a;">.ast</code>, <code style="color: #0f172a;">.svg</code>, or <code style="color: #0f172a;">.astb</code> media with Lumina Player does <em>not</em> place your content under AGPLv3. Authors and publishers retain full copyright and licensing control over their own cartridges.
        </li>
        <li>
          <strong>Bundled 99-Module Sample Library (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">CC-BY-SA 4.0</a> OR Track B Commercial):</strong>
          Original interactive modules in the bundled St Joseph's educational sample set are shared under Creative Commons Attribution-ShareAlike 4.0 International for open educational use, or available under Track B commercial terms for proprietary courseware redistribution.
        </li>
        <li>
          <strong>Track B &mdash; Commercial &amp; Enterprise Licence:</strong>
          Grants proprietary, closed-source embedding, OEM fleet deployment, white-label distribution, sample-library relicensing, and vendor SLA rights without AGPLv3 or ShareAlike obligations. All external repository contributions are subject to contributor licensing terms to preserve clean dual-licensing provenance.
        </li>
        <li>
          <strong>Open Government Licence v3.0 (<a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noreferrer" style="color: #0284c7; text-decoration: underline;">OGL v3.0</a>):</strong>
          Contains public sector information licensed under the Open Government Licence v3.0, incorporating UK National Curriculum frameworks and Oak National Academy unit trajectories.
        </li>
        <li>
          <strong>Zero Third-Party Runtime Dependencies:</strong>
          The client SPA and Lumina Player run on 100% standard browser Web APIs with zero external runtime packages, zero CDN requests, and optional browser-native Chrome Built-in AI (Gemini Nano) paired with our 0-byte offline Socratic rule engine.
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
          <strong>100% Local On-Device Clean-Room Runtimes:</strong> The Flash (<code style="color: #0f172a;">.swf</code>), PICO-8 (<code style="color: #0f172a;">.p8</code>), BBC Micro / 6502 (<code style="color: #0f172a;">.ssd</code>/<code style="color: #0f172a;">.bas</code>), EPUB, and syllabus import tools run entirely inside your browser using clean-room code with zero bundled third-party ROMs or BIOS binaries. User-supplied files remain strictly local and are never uploaded to or redistributed by our servers.
        </li>
        <li>
          <strong>User Content Responsibility:</strong> Teachers, schools, and learners are responsible for ensuring they own, authored, or hold the appropriate licence or permission to convert, update, or reuse any third-party <code style="color: #0f172a;">.swf</code>, ROM, disc image, or curriculum file they load locally.
        </li>
        <li>
          <strong>Lumina Sign &mdash; Learning &amp; Training Aid:</strong> <strong>Lumina Sign</strong> (our procedural BSL, ASL, and Makaton-style signing interpreter) is an assistive educational and practice tool to help pupils and staff learn and reinforce signs. It is not an alternative to or replacement for a qualified human BSL/ASL interpreter, Deaf tutor, or accredited Makaton training.
        </li>
        <li>
          <strong>Independent Tooling &amp; Trademark Notice:</strong> References to third-party formats, hardware, curricula, and communication systems are descriptive only. Adobe and Flash are trademarks of Adobe Inc.; BBC and Acorn are trademarks of their respective owners; PICO-8 is a trademark of Lexaloffle Games; Makaton is a registered trademark of The Makaton Charity; AQA, Edexcel, and OCR are trademarks of their respective awarding bodies. ${portalFullName} (WWWebucation / Lumina Player / Lumina Sign) is an independent dual-licensed project and is not affiliated with or endorsed by any of those organisations.
        </li>
      </ul>
    </div>

    <!-- Back to Home -->
    <div style="text-align: center; padding-top: 1.5rem; border-top: 1px solid #e2e8f0;">
      <a href="${base}" style="color: #0284c7; font-weight: 700; text-decoration: none;">&larr; Back to ${portalShortName}</a>
    </div>
  `;

  return container;
}

export default renderLicensingPage;
