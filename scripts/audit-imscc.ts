// scripts/audit-imscc.ts
/**
 * Offline IMS Common Cartridge (.imscc) Audit & Compliance CLI
 *
 * Usage:
 *   npx tsx scripts/audit-imscc.ts path/to/course.imscc [--format markdown|json] [--out report.md]
 *
 * Runs the deterministic AGPLv3 IMSCC lifter offline (zero network calls) and emits
 * a structured coverage, QTI review, airgap-stub, security-sanitization, and
 * licence/provenance compliance report.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildImsccCartridgeFromArchive } from '../src/utils/imscc/imsccAstBuilder';
import type { BuiltImsccCartridge, ImsccLiftReport } from '../src/utils/imscc/imsccTypes';

const MAX_CLI_FILE_BYTES = 50 * 1024 * 1024;

export function formatImsccAuditMarkdown(report: ImsccLiftReport, astBytes?: number, svgBytes?: number): string {
  const s = report.stats;
  const lines: string[] = [
    `# IMS Common Cartridge Audit Report — ${report.courseTitle}`,
    '',
    `- **Source Archive:** \`${report.sourceFileName}\``,
    `- **Schema / Language:** ${report.schemaVersion} · \`${report.language}\``,
    `- **Clean Lift Coverage:** **${report.cleanCoveragePct}%**`,
    `- **Detected Source Licence:** ${report.license.detectedLicense}${report.license.licenseMissing ? ' *(missing metadata — verify rights)*' : ''}`,
    `- **Provenance / Licence Caveat:** ${report.license.caveat}`,
  ];

  if (typeof astBytes === 'number' && typeof svgBytes === 'number') {
    lines.push(
      `- **Compiled Lumina Output:** \`${(astBytes / 1024).toFixed(1)} KiB\` AST + \`${(svgBytes / 1024).toFixed(1)} KiB\` Pure-SVG (${s.stageFramesEmitted} stage frames)`
    );
  }

  lines.push(
    '',
    '## Coverage & Lift Summary',
    '',
    '| Metric | Count |',
    '| --- | ---: |',
    `| Manifests Parsed (Nested Merged) | ${s.manifestsParsed} (${s.nestedManifestsMerged}) |`,
    `| Modules / Lessons / Sections | ${s.modulesLifted} / ${s.lessonsLifted} / ${s.sectionsLifted} |`,
    `| QTI Checkpoints Lifted (Needs Review) | ${s.checkpointsLifted} (${s.checkpointsNeedingReview}) |`,
    `| Sanitized SVGs / Packaged Rasters | ${s.svgDiagramsInlined} / ${s.rasterAssetsPackaged} |`,
    `| Tables / Callouts / HTML Fallbacks | ${s.tablesLifted} / ${s.calloutsLifted} / ${s.rawHtmlFallbacks} |`,
    `| Airgap Stubs (External Links / LTI / Missing Remote) | ${s.externalLinksStubbed} / ${s.ltiLaunchesStubbed} / ${s.missingRemoteAssets} |`,
    `| Integrity Issues (Broken Refs / Orphans / Duplicate IDs) | ${s.brokenResourceRefs} / ${s.orphanResources} / ${s.duplicateIdentifiers} |`,
    `| Security Sanitization Events (XXE / SVG / Zip-Slip) | ${s.sanitizationEvents} |`
  );

  if (report.qtiReviewQueue.length > 0) {
    lines.push('', '## QTI Review Queue', '');
    for (const q of report.qtiReviewQueue) {
      lines.push(
        `- **\`${q.checkpointId}\`** (${q.qtiDialect}, \`${q.questionKind}\`, \`${q.sourcePath}\`): "${q.promptExcerpt}" — ${q.reasons.join(' ')}`
      );
    }
  }

  if (report.brokenResourceRefs.length > 0) {
    lines.push('', '## Broken Resource References', '');
    for (const br of report.brokenResourceRefs) {
      lines.push(`- Item \`${br.itemId}\` (manifest \`${br.manifestId}\`) → missing resource \`${br.identifierRef}\``);
    }
  }

  if (report.orphanResourceIds.length > 0) {
    lines.push('', '## Orphan Manifest Resources', '');
    lines.push(`- ${report.orphanResourceIds.map((id) => `\`${id}\``).join(', ')}`);
  }

  if (report.warnings.length > 0) {
    lines.push('', `## Warnings & Provenance Log (${report.warnings.length})`, '');
    for (const w of report.warnings.slice(0, 40)) {
      lines.push(`- **[${w.severity.toUpperCase()} · ${w.code}]** ${w.message}`);
    }
    if (report.warnings.length > 40) {
      lines.push(`- *…and ${report.warnings.length - 40} additional warning(s) omitted (use \`--format json\` for full log).*`);
    }
  }

  return lines.join('\n') + '\n';
}

export async function runImsccAuditFile(filePath: string): Promise<BuiltImsccCartridge> {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`IMSCC file not found: ${resolved}`);
  }
  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    throw new Error(`Path is not a regular file: ${resolved}`);
  }
  if (stat.size === 0) {
    throw new Error(`IMSCC file is empty (0 bytes): ${resolved}`);
  }
  if (stat.size > MAX_CLI_FILE_BYTES) {
    throw new Error(`IMSCC file exceeds safe CLI limit (${stat.size} > ${MAX_CLI_FILE_BYTES} bytes).`);
  }
  const buf = fs.readFileSync(resolved);
  return buildImsccCartridgeFromArchive(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), {
    fileName: path.basename(resolved),
  });
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let targetFile = '';
  let format: 'markdown' | 'json' = 'markdown';
  let outFile = '';

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--format' && args[i + 1]) {
      const f = args[++i].toLowerCase();
      if (f === 'json' || f === 'markdown' || f === 'md') {
        format = f === 'json' ? 'json' : 'markdown';
      }
    } else if (arg === '--json') {
      format = 'json';
    } else if (arg === '--out' && args[i + 1]) {
      outFile = args[++i];
    } else if (!arg.startsWith('-') && !targetFile) {
      targetFile = arg;
    }
  }

  if (!targetFile) {
    console.error('Usage: npx tsx scripts/audit-imscc.ts <path/to/course.imscc> [--format markdown|json] [--out <file>]');
    process.exit(1);
  }

  const built = await runImsccAuditFile(targetFile);
  const output =
    format === 'json'
      ? JSON.stringify(
          {
            id: built.id,
            title: built.title,
            frameCount: built.frameCount,
            checkpointCount: built.checkpointCount,
            astBytes: Buffer.byteLength(built.astSource, 'utf8'),
            svgBytes: Buffer.byteLength(built.svgMarkup, 'utf8'),
            packagedAssetCount: built.course.packagedAssets.length,
            report: built.report,
          },
          null,
          2
        ) + '\n'
      : formatImsccAuditMarkdown(
          built.report,
          Buffer.byteLength(built.astSource, 'utf8'),
          Buffer.byteLength(built.svgMarkup, 'utf8')
        );

  if (outFile) {
    const outPath = path.resolve(outFile);
    fs.writeFileSync(outPath, output, 'utf8');
    console.log(`Wrote IMSCC ${format} audit report to ${outPath}`);
  } else {
    process.stdout.write(output);
  }
}

const isDirectCli =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectCli) {
  main().catch((err) => {
    console.error(`[audit-imscc] ${err?.message || String(err)}`);
    process.exit(1);
  });
}
