// tests/test-imscc-importer.ts
/**
 * Comprehensive Unit & Edge-Case Verification Suite for the Offline AGPLv3
 * IMS Common Cartridge (.imscc) Importer (`src/utils/imscc/` & `scripts/audit-imscc.ts`).
 *
 * Covers:
 *   1. Full course lift (HTML sections/tables/callouts, sanitized SVGs, packaged rasters,
 *      QTI 1.2 & 2.1 MCQ/TF/short-answer/needsReview, LTI & external-link stubs, BSL hooks)
 *   2. Nested manifests (inline `<manifest>` & referenced subdirectory `imsmanifest.xml`)
 *   3. Duplicate identifiers (organization, item, resource) with deterministic disambiguation
 *   4. Relative `../` paths, Windows `\` backslashes, URL-encoded spaces & zip-slip blocking
 *   5. XXE declarations, SVG `<script>`/`<foreignObject>`/`onload`/`javascript:` sanitization
 *      & single-pass entity decoding (zero double-unescaping)
 *   6. Broken resource refs vs orphan resources (respecting transitive `<dependency>`)
 *   7. Empty, corrupt, non-ZIP, and missing-manifest cartridges
 *   8. Byte-for-byte determinism, CLI audit formatter, and unified `cartridgeImporter` wiring
 */

import assert from 'node:assert/strict';
import {
  buildImsccCartridgeFromArchive,
  liftImsccArchive,
} from '../src/utils/imscc/imsccAstBuilder';
import {
  decodeEntitiesSinglePass,
  encodeImsccZipArchive,
  normalizeArchivePath,
  resolveArchiveRelativePath,
  sanitizeSvgMarkup,
} from '../src/utils/imscc/imsccXmlZip';
import { formatImsccAuditMarkdown } from '../scripts/audit-imscc';
import { importCartridgeFilesWithSaver } from '../src/surfaces/player/services/cartridgeImporter';
import { parseSExpr } from '../src/utils/sexprParser';

let passed = 0;

async function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  await fn();
  passed += 1;
  console.log(`  ✅ PASS: ${name}`);
}

const TINY_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

function buildComprehensiveSampleArchive(): Uint8Array {
  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="cc-course-solar-101" xmlns="http://www.imsglobal.org/xsd/imsccv1p3/imscp_v1p1">
  <metadata>
    <schema>IMS Common Cartridge</schema>
    <schemaversion>1.3.0</schemaversion>
    <lomimscc:lom xmlns:lomimscc="http://ltsc.ieee.org/xsd/imsccv1p3/LOM/manifest">
      <lomimscc:general>
        <lomimscc:title><lomimscc:string language="en-GB">Solar Energy &amp; Circuits 101</lomimscc:string></lomimscc:title>
        <lomimscc:language>en-GB</lomimscc:language>
        <lomimscc:keyword><lomimscc:string>photovoltaics</lomimscc:string></lomimscc:keyword>
      </lomimscc:general>
      <lomimscc:lifeCycle>
        <lomimscc:contribute>
          <lomimscc:entity>BEGIN:VCARD\nFN:Open STEM OER Collective\nEND:VCARD</lomimscc:entity>
        </lomimscc:contribute>
      </lomimscc:lifeCycle>
      <lomimscc:rights>
        <lomimscc:description><lomimscc:string>CC BY-SA 4.0 International — Open STEM OER Collective</lomimscc:string></lomimscc:description>
      </lomimscc:rights>
    </lomimscc:lom>
  </metadata>
  <organizations default="org-main">
    <organization identifier="org-main" structure="rooted-hierarchy">
      <title>Solar Energy Course</title>
      <item identifier="mod-1">
        <title>Module 1: Photovoltaics</title>
        <item identifier="item-lesson-1" identifierref="res-lesson-1">
          <title>How Solar Cells Work</title>
        </item>
        <item identifier="item-qti-12" identifierref="res-qti-12">
          <title>Module 1 Quiz (QTI 1.2)</title>
        </item>
        <item identifier="item-qti-21" identifierref="res-qti-21">
          <title>Short Answer &amp; Hotspot (QTI 2.1)</title>
        </item>
        <item identifier="item-lti-1" identifierref="res-lti-1">
          <title>Cloud Virtual Lab (LTI)</title>
        </item>
        <item identifier="item-weblink-1" identifierref="res-weblink-1">
          <title>External NASA Solar Portal</title>
        </item>
        <item identifier="item-broken" identifierref="res-does-not-exist">
          <title>Broken Link Lesson</title>
        </item>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res-lesson-1" type="webcontent" href="content\\unit1\\lesson%201.html">
      <file href="content\\unit1\\lesson%201.html"/>
      <dependency identifierref="res-dep-img"/>
    </resource>
    <resource identifier="res-dep-img" type="associatedcontent/imscc_xmlv1p1/learning-application-resource" href="assets/panel.png">
      <file href="assets/panel.png"/>
    </resource>
    <resource identifier="res-qti-12" type="imsqti_xmlv1p2/imscc_xmlv1p1/assessment" href="assessments/qti12.xml">
      <file href="assessments/qti12.xml"/>
    </resource>
    <resource identifier="res-qti-21" type="imsqti_item_xmlv2p1" href="assessments/qti21.xml">
      <file href="assessments/qti21.xml"/>
    </resource>
    <resource identifier="res-lti-1" type="imsbasiclti_xmlv1p0" href="lti/cloud-lab.xml">
      <file href="lti/cloud-lab.xml"/>
    </resource>
    <resource identifier="res-weblink-1" type="imswl_xmlv1p1" href="links/nasa.xml">
      <file href="links/nasa.xml"/>
    </resource>
    <resource identifier="res-orphan-1" type="webcontent" href="unused/orphan.html">
      <file href="unused/orphan.html"/>
    </resource>
  </resources>
</manifest>`;

  const lessonHtml = `<!DOCTYPE html>
<html>
<head><title>Solar Cells</title><script>alert("xss")</script></head>
<body>
  <h1>Photovoltaic Principle</h1>
  <p>Sunlight excites electrons across a silicon p-n junction. Escaped literal: &amp;lt;script&amp;gt;.</p>
  <ul>
    <li>Photons strike silicon atoms</li>
    <li>Electrons flow through the external circuit</li>
  </ul>
  <blockquote class="tip">Key takeaway: Solar panels generate DC electricity directly from light.</blockquote>
  <table>
    <caption>Typical Cell Efficiency</caption>
    <tr><th>Cell Type</th><th>Efficiency</th></tr>
    <tr><td>Monocrystalline</td><td>22%</td></tr>
    <tr><td>Polycrystalline</td><td>17%</td></tr>
  </table>
  <img src="../../assets/panel.png" alt="Silicon solar panel"/>
  <img src="https://cdn.example.org/remote-diagram.jpg" alt="Remote cloud photo"/>
  <a href="https://example.org/solar-paper">Read External Paper</a>
  <svg viewBox="0 0 200 100" onload="evil()">
    <script>window.pwn = 1;</script>
    <foreignObject width="50" height="50"><body>bad</body></foreignObject>
    <rect x="10" y="10" width="180" height="80" fill="#fde047" onclick="evil()"/>
    <text x="20" y="55">Solar Cell</text>
  </svg>
  <canvas width="100" height="50">Interactive fallback canvas</canvas>
</body>
</html>`;

  const qti12Xml = `<?xml version="1.0" encoding="UTF-8"?>
<questestinterop>
  <assessment ident="a1" title="Solar Quiz">
    <section ident="s1">
      <item ident="q-mcq-1" title="Carrier Question">
        <presentation>
          <material><mattext>What particles move to create electric current in a solar cell?</mattext></material>
          <response_lid ident="resp1" rcardinality="Single">
            <render_choice>
              <response_label ident="A"><material><mattext>Electrons</mattext></material></response_label>
              <response_label ident="B"><material><mattext>Neutrons</mattext></material></response_label>
              <response_label ident="C"><material><mattext>Protons</mattext></material></response_label>
            </render_choice>
          </response_lid>
        </presentation>
        <resprocessing>
          <respcondition><conditionvar><varequal respident="resp1">A</varequal></conditionvar><setvar action="Set">100</setvar></respcondition>
        </resprocessing>
        <itemfeedback ident="fb1"><material><mattext>Photons liberate electrons across the p-n junction.</mattext></material></itemfeedback>
      </item>
      <item ident="q-tf-1" title="DC Output">
        <presentation>
          <material><mattext>Solar panels produce direct current (DC).</mattext></material>
          <response_lid ident="resp2" rcardinality="Single">
            <render_choice>
              <response_label ident="T"><material><mattext>True</mattext></material></response_label>
              <response_label ident="F"><material><mattext>False</mattext></material></response_label>
            </render_choice>
          </response_lid>
        </presentation>
        <resprocessing>
          <respcondition><conditionvar><varequal respident="resp2">T</varequal></conditionvar><setvar action="Set">100</setvar></respcondition>
        </resprocessing>
      </item>
      <item ident="q-essay-1" title="Vendor Essay">
        <itemmetadata><qtimetadata><qtimetadatafield><fieldlabel>question_type</fieldlabel><fieldentry>essay_question</fieldentry></qtimetadatafield></qtimetadata></itemmetadata>
        <presentation><material><mattext>Discuss grid storage trade-offs.</mattext></material><response_str ident="r3"><render_fib/></response_str></presentation>
      </item>
    </section>
  </assessment>
</questestinterop>`;

  const qti21Xml = `<?xml version="1.0" encoding="UTF-8"?>
<assessmentPackage>
  <assessmentItem identifier="q21-short" title="Unit of Power">
    <responseDeclaration identifier="RESPONSE" cardinality="single" baseType="string">
      <correctResponse><value>Watt</value></correctResponse>
    </responseDeclaration>
    <itemBody>
      <p>The SI unit of electrical power is the <textEntryInteraction responseIdentifier="RESPONSE"/>.</p>
    </itemBody>
  </assessmentItem>
  <assessmentItem identifier="q21-hotspot" title="Click Panel">
    <itemBody>
      <prompt>Select the anode on the diagram.</prompt>
      <hotspotInteraction responseIdentifier="R2" maxChoices="1"/>
    </itemBody>
  </assessmentItem>
</assessmentPackage>`;

  const ltiXml = `<?xml version="1.0" encoding="UTF-8"?>
<cartridge_basiclti_link xmlns="http://www.imsglobal.org/xsd/imslticc_v1p0">
  <blti:title>Cloud Circuit Sandbox</blti:title>
  <blti:secure_launch_url>https://lti.example.edu/launch/circuit</blti:secure_launch_url>
  <blti:vendor><lticp:code>acme-labs</lticp:code></blti:vendor>
  <blti:custom><lticm:property name="lab_id">solar_01</lticm:property></blti:custom>
</cartridge_basiclti_link>`;

  const webLinkXml = `<?xml version="1.0" encoding="UTF-8"?>
<webLink xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imswl_v1p1">
  <title>NASA Solar Radiation Reference</title>
  <url href="https://science.nasa.gov/sun/" target="_blank"/>
</webLink>`;

  return encodeImsccZipArchive([
    { name: 'imsmanifest.xml', content: manifestXml },
    { name: 'content\\unit1\\lesson 1.html', content: lessonHtml },
    { name: 'assets/panel.png', content: TINY_PNG },
    { name: 'assessments/qti12.xml', content: qti12Xml },
    { name: 'assessments/qti21.xml', content: qti21Xml },
    { name: 'lti/cloud-lab.xml', content: ltiXml },
    { name: 'links/nasa.xml', content: webLinkXml },
    { name: 'unused/orphan.html', content: '<p>Orphan page</p>' },
  ]);
}

async function main() {
  console.log('\n🎓 Running Offline AGPLv3 IMS Common Cartridge (.imscc) Importer Test Suite...\n');

  // 1. Comprehensive course lift + SVG/AST compilation + BSL hooks + licence provenance
  await test('Lifts full IMSCC course with HTML, tables, sanitized SVG, rasters, QTI 1.2/2.1, stubs & BSL hooks', async () => {
    const zip = buildComprehensiveSampleArchive();
    const built = await buildImsccCartridgeFromArchive(zip, { fileName: 'solar-101.imscc' });
    const s = built.report.stats;

    assert.equal(built.title, 'Solar Energy & Circuits 101');
    assert.equal(built.language, 'en-GB');
    assert.equal(built.report.license.detectedLicense, 'CC-BY-SA-4.0');
    assert.equal(built.report.license.licenseMissing, false);
    assert.match(built.report.license.caveat, /AGPL-3\.0-or-later/i);

    assert.equal(s.modulesLifted, 1);
    assert.equal(s.lessonsLifted, 5); // lesson1 + qti12 + qti21 + lti + weblink (broken ref counted separately)
    assert.equal(s.brokenResourceRefs, 1);
    assert.equal(s.orphanResources, 1); // res-orphan-1 only; res-dep-img is referenced via <dependency>
    assert.deepEqual(built.report.orphanResourceIds, ['res-orphan-1']);
    assert.equal(s.tablesLifted, 1);
    assert.equal(s.calloutsLifted, 1);
    assert.equal(s.svgDiagramsInlined, 1);
    assert.equal(s.rasterAssetsPackaged, 1);
    assert.equal(s.rawHtmlFallbacks, 1); // <canvas>
    assert.equal(s.ltiLaunchesStubbed, 1);
    assert.equal(s.externalLinksStubbed, 2); // inline <a> + weblink resource
    assert.equal(s.missingRemoteAssets, 1); // remote <img>

    // QTI lifting accuracy (MCQ + TF + Essay needsReview + Short-Answer + Hotspot needsReview = 5)
    assert.equal(s.checkpointsLifted, 5);
    assert.equal(s.checkpointsNeedingReview, 2);
    assert.equal(built.report.qtiReviewQueue.length, 2);

    // Non-mutating BSL gloss hooks populated on lifted nodes
    const firstLesson = built.course.modules[0].lessons[0];
    assert.ok(firstLesson.bsl && firstLesson.bsl.glossTokens.length > 0, 'Lesson should carry BSL gloss hook');
    // Verify single-pass entity decoding preserved literal &lt;script&gt;
    const para = firstLesson.children.find((n) => n.kind === 'paragraph');
    assert.ok(para && para.kind === 'paragraph' && para.text.includes('&lt;script&gt;'));
    assert.ok(!para.text.includes('<script>'));

    // SVG & AST output sanity + valid S-Expression parse
    assert.ok(!built.svgMarkup.includes('<script'), 'Compiled SVG stage must contain zero <script> tags');
    assert.ok(!built.svgMarkup.includes('onload='), 'Compiled SVG stage must contain zero onload handlers');
    assert.ok(!built.svgMarkup.includes('<foreignObject'), 'Compiled SVG stage must contain zero foreignObject tags');
    assert.ok(built.astSource.includes('(:use-skill "storybook-reader"'));
    assert.ok(built.astSource.includes('(:checkpoint '));
    const parsedAst = parseSExpr(built.astSource);
    assert.ok(Array.isArray(parsedAst) && parsedAst.length > 0, 'Compiled Lumina AST must parse cleanly');
  });

  // 2. Nested manifests (both inline <manifest> and subdirectory imsmanifest.xml)
  await test('Merges inline nested <manifest> and subdirectory sub-manifest XML cleanly', async () => {
    const rootManifest = `<?xml version="1.0"?>
<manifest identifier="root-m">
  <organizations default="org1">
    <organization identifier="org1">
      <title>Root Course</title>
      <item identifier="i-root" identifierref="r-root"><title>Intro</title></item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="r-root" type="webcontent" href="intro.html"/>
    <resource identifier="r-subref" type="imscp_xmlv1p1" href="submod/imsmanifest.xml"/>
  </resources>
  <manifest identifier="inline-sub-m">
    <organizations>
      <organization identifier="org-inline">
        <title>Inline Sub</title>
        <item identifier="i-inline" identifierref="r-inline"><title>Inline Lesson</title></item>
      </organization>
    </organizations>
    <resources>
      <resource identifier="r-inline" type="webcontent" href="inline.html"/>
    </resources>
  </manifest>
</manifest>`;

    const subManifest = `<?xml version="1.0"?>
<manifest identifier="ext-sub-m">
  <organizations>
    <organization identifier="org-sub">
      <title>Sub Module</title>
      <item identifier="i-sub" identifierref="r-sub-lesson"><title>Sub Lesson</title></item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="r-sub-lesson" type="webcontent" href="page.html"/>
  </resources>
</manifest>`;

    const zip = encodeImsccZipArchive([
      { name: 'imsmanifest.xml', content: rootManifest },
      { name: 'intro.html', content: '<p>Root intro</p>' },
      { name: 'inline.html', content: '<p>Inline sub lesson</p>' },
      { name: 'submod/imsmanifest.xml', content: subManifest },
      { name: 'submod/page.html', content: '<p>External sub-manifest lesson</p>' },
    ]);

    const course = await liftImsccArchive(zip, { fileName: 'nested.imscc' });
    assert.equal(course.report.stats.manifestsParsed, 3);
    assert.equal(course.report.stats.nestedManifestsMerged, 2);
    assert.equal(course.report.stats.lessonsLifted, 3);
  });

  // 3. Duplicate identifiers disambiguated deterministically with warnings
  await test('Detects and disambiguates duplicate organization, item, and resource identifiers', async () => {
    const manifest = `<?xml version="1.0"?>
<manifest identifier="dup-m">
  <organizations>
    <organization identifier="org-dup">
      <title>Org A</title>
      <item identifier="item-dup" identifierref="res-dup"><title>First Item</title></item>
      <item identifier="item-dup" identifierref="res-dup"><title>Second Item</title></item>
    </organization>
    <organization identifier="org-dup">
      <title>Org B</title>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res-dup" type="webcontent" href="first.html"/>
    <resource identifier="res-dup" type="webcontent" href="second.html"/>
  </resources>
</manifest>`;

    const zip = encodeImsccZipArchive([
      { name: 'imsmanifest.xml', content: manifest },
      { name: 'first.html', content: '<p>First wins</p>' },
      { name: 'second.html', content: '<p>Second duplicate</p>' },
    ]);

    const course = await liftImsccArchive(zip, { fileName: 'dups.imscc' });
    assert.equal(course.report.stats.duplicateIdentifiers, 3);
    const dupWarnings = course.report.warnings.filter((w) => w.code === 'DUPLICATE_IDENTIFIER');
    assert.equal(dupWarnings.length, 3);
    // First resource declaration won lookup
    assert.equal(course.modules[0].lessons[0].provenance.sourcePath, 'first.html');
  });

  // 4. Relative ../ paths, Windows backslashes, and zip-slip root-escape blocking
  await test('Handles relative ../ paths, Windows backslashes, and blocks zip-slip root traversal', async () => {
    assert.deepEqual(normalizeArchivePath('content\\unit1\\..\\unit2\\page.html'), {
      path: 'content/unit2/page.html',
      escapedRoot: false,
    });
    assert.equal(normalizeArchivePath('../../etc/passwd').escapedRoot, true);
    assert.equal(resolveArchiveRelativePath('unit1/page.html', '../../../secret.txt').escapedRoot, true);

    const manifest = `<?xml version="1.0"?>
<manifest identifier="path-m">
  <organizations>
    <organization identifier="o1">
      <item identifier="i1" identifierref="r1"><title>Safe Relative</title></item>
      <item identifier="i2" identifierref="r-evil"><title>Traversal Attempt</title></item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="r1" type="webcontent" href="dir\\sub\\..\\lesson.html"/>
    <resource identifier="r-evil" type="webcontent" href="../../outside.html"/>
  </resources>
</manifest>`;

    const zip = encodeImsccZipArchive([
      { name: 'imsmanifest.xml', content: manifest },
      { name: 'dir/lesson.html', content: '<p>Resolved safely via Windows backslash + parent segment.</p>' },
      { name: '../../zipslip.txt', content: 'evil payload' },
    ]);

    const course = await liftImsccArchive(zip, { fileName: 'paths.imscc' });
    const travWarnings = course.report.warnings.filter((w) => w.code === 'PATH_TRAVERSAL_BLOCKED');
    assert.ok(travWarnings.length >= 2, 'Must block both zip-slip ZIP entry and manifest ../ escape');
    assert.equal(course.modules[0].lessons[0].provenance.sourcePath, 'dir/lesson.html');
  });

  // 5. XXE declaration stripping, SVG script/event/remote sanitization, single-pass entity decode
  await test('Neutralizes XXE DTD declarations, sanitizes malicious SVG, and avoids double-unescaping', async () => {
    assert.equal(decodeEntitiesSinglePass('&amp;lt;img onerror=alert(1)&amp;gt;'), '&lt;img onerror=alert(1)&gt;');

    const san = sanitizeSvgMarkup(
      `<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>
      <svg viewBox="0 0 100 100" onload="alert(1)">
        <script>alert(2)</script>
        <foreignObject><iframe src="https://evil.test"></iframe></foreignObject>
        <a href="javascript:alert(3)"><rect width="50" height="50"/></a>
        <use href="https://tracker.evil.test/beacon.svg#x"/>
        <circle cx="50" cy="50" r="20" fill="#0ea5e9" onclick="alert(4)"/>
      </svg>`
    );
    assert.equal(san.modified, true);
    assert.ok(!san.sanitizedSvg.includes('<script'));
    assert.ok(!san.sanitizedSvg.includes('onload'));
    assert.ok(!san.sanitizedSvg.includes('onclick'));
    assert.ok(!san.sanitizedSvg.includes('javascript:'));
    assert.ok(!san.sanitizedSvg.includes('foreignObject'));
    assert.equal(san.remoteHrefsBlocked.length, 1);
    assert.ok(san.sanitizedSvg.includes('<circle cx="50" cy="50" r="20" fill="#0ea5e9"/>'));

    const xxeManifest = `<?xml version="1.0"?>
<!DOCTYPE manifest [<!ENTITY secret SYSTEM "file:///etc/passwd">]>
<manifest identifier="xxe-m">
  <organizations><organization identifier="o1"><item identifier="i1" identifierref="r1"><title>XXE &secret;</title></item></organization></organizations>
  <resources><resource identifier="r1" type="webcontent" href="p.html"/></resources>
</manifest>`;
    const zip = encodeImsccZipArchive([
      { name: 'imsmanifest.xml', content: xxeManifest },
      { name: 'p.html', content: '<p>Safe content</p>' },
    ]);
    const course = await liftImsccArchive(zip, { fileName: 'xxe.imscc' });
    assert.ok(
      course.report.warnings.some((w) => w.code === 'XXE_DECLARATION_STRIPPED'),
      'Must warn on stripped XXE DOCTYPE/ENTITY declarations'
    );
    assert.ok(!course.modules[0].title.includes('root:x:0'), 'XXE entity must never be expanded');
  });

  // 6. Empty, corrupt, non-ZIP, and missing-manifest cartridges fail cleanly
  await test('Rejects empty, corrupt, non-ZIP, and manifest-less archives cleanly', async () => {
    await assert.rejects(() => liftImsccArchive(new Uint8Array(0)), /Invalid IMSCC archive/);
    await assert.rejects(() => liftImsccArchive(new TextEncoder().encode('not a zip')), /Invalid IMSCC archive/);
    // Truncated PK header with no EOCD
    await assert.rejects(
      () => liftImsccArchive(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])),
      /End of Central Directory/
    );
    // Valid ZIP missing imsmanifest.xml
    const noManifestZip = encodeImsccZipArchive([{ name: 'readme.txt', content: 'hello' }]);
    await assert.rejects(() => liftImsccArchive(noManifestZip), /missing imsmanifest\.xml/);

    // Valid ZIP with empty organization produces graceful fallback frame
    const emptyOrgZip = encodeImsccZipArchive([
      {
        name: 'imsmanifest.xml',
        content: '<manifest identifier="empty-m"><organizations/><resources/></manifest>',
      },
    ]);
    const emptyBuilt = await buildImsccCartridgeFromArchive(emptyOrgZip, { fileName: 'empty.imscc' });
    assert.equal(emptyBuilt.frameCount, 1);
    assert.equal(emptyBuilt.report.stats.lessonsLifted, 0);
  });

  // 7. Determinism, CLI Markdown formatter & Unified Cartridge Importer integration
  await test('Produces byte-identical output across repeated runs, formats CLI Markdown, and plugs into cartridgeImporter', async () => {
    const zip = buildComprehensiveSampleArchive();
    const run1 = await buildImsccCartridgeFromArchive(zip, { fileName: 'solar-101.imscc' }, 'solar-101');
    const run2 = await buildImsccCartridgeFromArchive(zip, { fileName: 'solar-101.imscc' }, 'solar-101');

    assert.equal(run1.astSource, run2.astSource, 'AST output must be byte-identical across runs');
    assert.equal(run1.svgMarkup, run2.svgMarkup, 'SVG output must be byte-identical across runs');
    assert.deepEqual(run1.report, run2.report, 'Lift report must be deeply identical across runs');

    const md = formatImsccAuditMarkdown(run1.report, run1.astSource.length, run1.svgMarkup.length);
    assert.ok(md.includes('Solar Energy & Circuits 101'));
    assert.ok(md.includes('QTI Review Queue'));
    assert.ok(md.includes('AGPL-3.0-or-later'));

    // Test unified cartridgeImporter lazy .imscc branch
    const fakeFile = {
      name: 'solar-101.imscc',
      size: zip.byteLength,
      type: 'application/zip',
      slice: (start = 0, end = zip.byteLength) => ({
        arrayBuffer: async () => zip.slice(start, end).buffer,
      }),
      arrayBuffer: async () => zip.slice().buffer,
      text: async () => new TextDecoder().decode(zip),
    } as unknown as File;

    let savedId = '';
    const imported = await importCartridgeFilesWithSaver([fakeFile], (c) => {
      savedId = c.id;
    });
    assert.ok(imported && imported.detectedFormat === 'imscc');
    assert.equal(savedId, 'solar-101');
  });

  // 8. Canvas LMS real-world export quirks (Folder#1, !@#$%^&*().txt, binary webcontent, $IMS-CC-FILEBASE$,
  //    equation_image, HTML-in-QTI, empty quiz + assessment_meta.xml, module_meta ContextExternalTool,
  //    LearningModules root wrapper, LOM rights deduplication, and .zip IMSCC detection)
  await test('Handles Canvas IMSCC special-char paths, binary resources, tokens, QTI shells, module_meta & .zip import', async () => {
    const TINY_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff, 0xd9]);
    const TINY_PDF = new TextEncoder().encode('%PDF-1.4\n%binary\n%%EOF\n');

    const canvasManifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="canvas-test-1" xmlns="http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1" xmlns:lomimscc="http://ltsc.ieee.org/xsd/imsccv1p1/LOM/manifest">
  <metadata>
    <schema>IMS Common Cartridge</schema>
    <schemaversion>1.1.0</schemaversion>
    <lomimscc:lom>
      <lomimscc:general><lomimscc:title><lomimscc:string>Canvas Template Course</lomimscc:string></lomimscc:title></lomimscc:general>
      <lomimscc:rights>
        <lomimscc:copyrightAndOtherRestrictions><lomimscc:value>yes</lomimscc:value></lomimscc:copyrightAndOtherRestrictions>
        <lomimscc:description><lomimscc:string>Private (Copyrighted) - http://en.wikipedia.org/wiki/Copyright</lomimscc:string></lomimscc:description>
      </lomimscc:rights>
    </lomimscc:lom>
  </metadata>
  <organizations>
    <organization identifier="org_1" structure="rooted-hierarchy">
      <item identifier="LearningModules">
        <item identifier="mod_1">
          <title>Module 1</title>
          <item identifier="it_assign" identifierref="res_assign"><title>Assignment 1</title></item>
          <item identifier="it_txt" identifierref="res_txt"><title>!@#$%^&amp;*().txt</title></item>
          <item identifier="it_pdf" identifierref="res_pdf"><title>test.pdf</title></item>
          <item identifier="it_jpg" identifierref="res_jpg"><title>2-7671.jpg</title></item>
          <item identifier="it_lti_mm" identifierref="res_lti_from_meta"><title>User Validation</title></item>
          <item identifier="it_quiz_html" identifierref="res_quiz_html"><title>Graded Survey</title></item>
          <item identifier="it_quiz_empty" identifierref="res_quiz_empty"><title>Quiz 1</title></item>
          <item identifier="it_quiz_sup" identifierref="res_quiz_sup"><title>Supplemental Quiz</title></item>
          <item identifier="it_empty_pg" identifierref="res_empty_pg"><title>Empty Page</title></item>
        </item>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res_canvas_meta" type="associatedcontent/imscc_xmlv1p1/learning-application-resource" href="course_settings/canvas_export.txt">
      <file href="course_settings/canvas_export.txt"/>
      <file href="course_settings/module_meta.xml"/>
    </resource>
    <resource identifier="res_assign" type="associatedcontent/imscc_xmlv1p1/learning-application-resource" href="assign1/assignment-1.html">
      <file href="assign1/assignment-1.html"/>
    </resource>
    <resource identifier="res_txt" type="webcontent" href="web_resources/Folder#1/!@#$%^&amp;*().txt">
      <file href="web_resources/Folder#1/!@#$%^&amp;*().txt"/>
    </resource>
    <resource identifier="res_pdf" type="webcontent" href="web_resources/Folder#1/Folder 2/test.pdf">
      <file href="web_resources/Folder#1/Folder 2/test.pdf"/>
    </resource>
    <resource identifier="res_jpg" type="webcontent" href="web_resources/[special characters]/2-7671.jpg">
      <file href="web_resources/[special characters]/2-7671.jpg"/>
    </resource>
    <resource identifier="res_linked_img" type="webcontent" href="web_resources/Folder#1/folder 1/images.jpg">
      <file href="web_resources/Folder#1/folder 1/images.jpg"/>
    </resource>
    <resource identifier="res_bank" type="associatedcontent/imscc_xmlv1p1/learning-application-resource" href="non_cc_assessments/bank1.xml.qti">
      <file href="non_cc_assessments/bank1.xml.qti"/>
    </resource>
    <resource identifier="res_quiz_html" type="imsqti_xmlv1p2/imscc_xmlv1p1/assessment">
      <file href="q_html/assessment_qti.xml"/>
    </resource>
    <resource identifier="res_quiz_empty" type="imsqti_xmlv1p2/imscc_xmlv1p1/assessment">
      <file href="q_empty/assessment_qti.xml"/>
      <dependency identifierref="res_quiz_empty_meta"/>
    </resource>
    <resource identifier="res_quiz_empty_meta" type="associatedcontent/imscc_xmlv1p1/learning-application-resource" href="q_empty/assessment_meta.xml">
      <file href="q_empty/assessment_meta.xml"/>
    </resource>
    <resource identifier="res_quiz_sup" type="imsqti_xmlv1p2/imscc_xmlv1p1/assessment">
      <file href="q_sup/assessment_qti.xml"/>
      <dependency identifierref="res_quiz_sup_meta"/>
    </resource>
    <resource identifier="res_quiz_sup_meta" type="associatedcontent/imscc_xmlv1p1/learning-application-resource" href="q_sup/assessment_meta.xml">
      <file href="q_sup/assessment_meta.xml"/>
      <file href="non_cc_assessments/q_sup.xml.qti"/>
    </resource>
    <resource identifier="res_empty_pg" type="webcontent" href="wiki_content/empty-page.html">
      <file href="wiki_content/empty-page.html"/>
    </resource>
  </resources>
</manifest>`;

    const assignHtml = `<html><body>
      <p><a class="instructure_image_thumbnail" href="%24IMS-CC-FILEBASE%24/Folder%231/folder%201/images.jpg?canvas_download=1">images.jpg</a></p>
      <p><a href="%24WIKI_REFERENCE%24/pages/empty-page">Empty Page</a></p>
      <p><a href="%24CANVAS_OBJECT_REFERENCE%24/assignments/res_assign">Self Ref</a></p>
      <p><img class="equation_image" src="http://localhost:3000/equation_images/x" alt="\\int_1^\\infty x^2 dx" data-mathml="&lt;math/&gt;"></p>
    </body></html>`;

    const moduleMetaXml = `<?xml version="1.0" encoding="UTF-8"?>
<modules><module identifier="mod_1"><items>
  <item identifier="res_lti_from_meta">
    <content_type>ContextExternalTool</content_type>
    <title>User Validation</title>
    <identifierref>res_lti_from_meta</identifierref>
    <url>http://0.0.0.0:3001/validate</url>
  </item>
</items></module></modules>`;

    const quizHtmlXml = `<?xml version="1.0"?>
<questestinterop><assessment ident="q_html" title="Graded Survey"><section ident="root">
  <item ident="q_item_1" title="Question">
    <itemmetadata><qtimetadata><qtimetadatafield><fieldlabel>assessment_question_identifierref</fieldlabel><fieldentry>bank_q1</fieldentry></qtimetadatafield></qtimetadata></itemmetadata>
    <presentation>
      <material><mattext texttype="text/html">&lt;div&gt;Yo?&lt;/div&gt;</mattext></material>
      <response_lid ident="r1" rcardinality="Single"><render_choice>
        <response_label ident="1"><material><mattext texttype="text/plain">Si</mattext></material></response_label>
        <response_label ident="2"><material><mattext texttype="text/plain">No</mattext></material></response_label>
      </render_choice></response_lid>
    </presentation>
    <resprocessing><respcondition><conditionvar><varequal respident="r1">1</varequal></conditionvar><setvar action="Set">100</setvar></respcondition></resprocessing>
  </item>
</section></assessment></questestinterop>`;

    const emptyQtiXml = `<?xml version="1.0"?><questestinterop><assessment ident="q_empty" title="Quiz 1"><section ident="root"></section></assessment></questestinterop>`;
    const emptyMetaXml = `<?xml version="1.0"?><quiz identifier="q_empty"><title>Quiz 1</title><description>&lt;p&gt;Description stuff&lt;/p&gt;</description><quiz_type>assignment</quiz_type><points_possible>0.0</points_possible></quiz>`;
    const bankQtiXml = `<?xml version="1.0"?><questestinterop><objectbank ident="bank1"><item ident="bank_q1"><presentation><material><mattext>Bank Q</mattext></material></presentation></item></objectbank></questestinterop>`;
    const supQtiXml = `<?xml version="1.0"?><questestinterop><assessment ident="q_sup" title="Supplemental Quiz"><section ident="root">
      <item ident="sup_1" title="Sup Q"><presentation>
        <material><mattext texttype="text/html">&lt;p&gt;2 + 2 = ?&lt;/p&gt;</mattext></material>
        <response_lid ident="r1" rcardinality="Single"><render_choice>
          <response_label ident="a"><material><mattext>4</mattext></material></response_label>
          <response_label ident="b"><material><mattext>5</mattext></material></response_label>
        </render_choice></response_lid>
      </presentation><resprocessing><respcondition><conditionvar><varequal respident="r1">a</varequal></conditionvar><setvar action="Set">100</setvar></respcondition></resprocessing></item>
    </section></assessment></questestinterop>`;

    const canvasZip = encodeImsccZipArchive([
      { name: 'imsmanifest.xml', content: canvasManifest },
      { name: 'course_settings/canvas_export.txt', content: 'Q: canvas export' },
      { name: 'course_settings/module_meta.xml', content: moduleMetaXml },
      { name: 'assign1/assignment-1.html', content: assignHtml },
      { name: 'web_resources/Folder#1/!@#$%^&*().txt', content: 'crazy symbols filename' },
      { name: 'web_resources/Folder#1/Folder 2/test.pdf', content: TINY_PDF },
      { name: 'web_resources/[special characters]/2-7671.jpg', content: TINY_JPEG },
      { name: 'web_resources/Folder#1/folder 1/images.jpg', content: TINY_JPEG },
      { name: 'non_cc_assessments/bank1.xml.qti', content: bankQtiXml },
      { name: 'q_html/assessment_qti.xml', content: quizHtmlXml },
      { name: 'q_empty/assessment_qti.xml', content: emptyQtiXml },
      { name: 'q_empty/assessment_meta.xml', content: emptyMetaXml },
      { name: 'q_sup/assessment_qti.xml', content: emptyQtiXml },
      { name: 'q_sup/assessment_meta.xml', content: emptyMetaXml },
      { name: 'non_cc_assessments/q_sup.xml.qti', content: supQtiXml },
      { name: 'wiki_content/empty-page.html', content: '<html><head><title>Empty</title></head><body></body></html>' },
    ]);

    const built = await buildImsccCartridgeFromArchive(canvasZip, { fileName: 'canvas-template.imscc' });
    const s = built.report.stats;

    // 1. Clean LOM rights extraction (no duplicate "yes")
    assert.equal(built.report.license.detectedLicense, 'Private (Copyrighted) - http://en.wikipedia.org/wiki/Copyright');
    assert.ok(!built.report.license.detectedLicense.startsWith('yes '));
    assert.ok(!built.report.license.detectedLicense.endsWith('yes'));

    // 2. LearningModules untitled wrapper unwrapped -> Module 1 at top level
    assert.equal(built.course.modules.length, 1);
    assert.equal(built.course.modules[0].title, 'Module 1');

    // 3. Special-char paths + binary/raster/text resources lifted cleanly (zero raw HTML fallbacks, 2 rasters packaged, 0 broken refs)
    assert.equal(s.rawHtmlFallbacks, 0);
    assert.equal(s.brokenResourceRefs, 0);
    assert.equal(s.ltiLaunchesStubbed, 1); // ContextExternalTool from module_meta.xml
    assert.equal(s.rasterAssetsPackaged, 2); // 2-7671.jpg + images.jpg via %24IMS-CC-FILEBASE%24
    assert.equal(s.missingRemoteAssets, 0); // equation_image lifted as Equation callout, not missing remote image
    assert.equal(s.orphanResources, 0); // canvas_export.txt, images.jpg, and bank1.xml.qti all recognized as used/metadata

    // 4. QTI HTML-in-mattext stripped cleanly + supplemental QTI lifted + empty quiz lifted from assessment_meta.xml
    assert.equal(s.checkpointsLifted, 2);
    assert.equal(s.checkpointsNeedingReview, 0);
    assert.ok(built.astSource.includes(':prompt "Yo?"'), 'HTML wrapper <div> must be stripped from QTI mattext prompt');
    assert.ok(built.astSource.includes(':prompt "2 + 2 = ?"'), 'Supplemental non_cc_assessments/*.xml.qti items must lift cleanly');
    assert.ok(built.svgMarkup.includes('href="data:image/jpeg;base64,'), 'Packaged rasters must render inline in SVG frames');
    assert.ok(built.svgMarkup.includes('crazy symbols filename'), 'Special-char .txt file must be read cleanly');

    // 5. .zip archive containing imsmanifest.xml imports via cartridgeImporter, while non-IMSCC .zip fails cleanly
    const zipFile = {
      name: 'canvas-template.zip',
      size: canvasZip.byteLength,
      type: 'application/zip',
      slice: (start = 0, end = canvasZip.byteLength) => ({
        arrayBuffer: async () => canvasZip.slice(start, end).buffer,
      }),
      arrayBuffer: async () => canvasZip.slice().buffer,
      text: async () => new TextDecoder().decode(canvasZip),
    } as unknown as File;
    const importedZip = await importCartridgeFilesWithSaver([zipFile], () => {});
    assert.ok(importedZip && importedZip.detectedFormat === 'imscc');

    const nonImsccZipBytes = encodeImsccZipArchive([{ name: 'notes.txt', content: 'not a course' }]);
    const badZipFile = {
      name: 'random.zip',
      size: nonImsccZipBytes.byteLength,
      type: 'application/zip',
      slice: (start = 0, end = nonImsccZipBytes.byteLength) => ({
        arrayBuffer: async () => nonImsccZipBytes.slice(start, end).buffer,
      }),
      arrayBuffer: async () => nonImsccZipBytes.slice().buffer,
      text: async () => new TextDecoder().decode(nonImsccZipBytes),
    } as unknown as File;
    await assert.rejects(() => importCartridgeFilesWithSaver([badZipFile], () => {}), /does not contain an IMS Common Cartridge imsmanifest\.xml/);
  });

  console.log(`\n🎉 All ${passed} IMS Common Cartridge (.imscc) Importer tests passed!\n`);
}

main().catch((err) => {
  console.error('❌ IMSCC importer test failed:', err);
  process.exit(1);
});
