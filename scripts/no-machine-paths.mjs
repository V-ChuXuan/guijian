import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDirectory = fileURLToPath(new URL('../', import.meta.url));
const driveRoots = ['Git_Code', 'Users', 'Documents', 'felis-shop', 'pardo_item'];
const textExtensions = new Set(['.md', '.mjs', '.js', '.cjs', '.ts', '.tsx', '.jsx', '.rs', '.yml', '.yaml', '.json', '.toml', '.ps1', '.html', '.css', '.svg', '.txt']);
const skipNames = new Set(['pnpm-lock.yaml', 'Cargo.lock']);
const drivePattern = new RegExp(String.raw`(?:^|[^A-Za-z0-9_])([A-Za-z]:[\\/](?:${driveRoots.join('|')})(?:[\\/][^\s\`'")\]]*)?)`, 'g');
const profilePattern = /(?:^|[^A-Za-z0-9_])(\/(?:Users|home)\/[^\s`'")]*)/g;

export function findMachinePaths(text) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    for (const pattern of [drivePattern, profilePattern]) {
      pattern.lastIndex = 0;
      for (const match of lines[index].matchAll(pattern)) {
        findings.push({ line: index + 1, path: match[1] });
      }
    }
  }
  return findings;
}

export function formatMachinePathError(file, line, machinePath) {
  const normalized = machinePath.replaceAll('\\', '/');
  const designFix = normalized.endsWith('/DESIGN.md')
    ? ' This repository\'s design system is docs/DESIGN.md.'
    : '';
  return `${file}:${line}: machine-local absolute path \`${machinePath}\`. Replace it with a repository-relative path.${designFix}`;
}

export function scanRepository(root = projectDirectory) {
  const names = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
  const findings = [];
  for (const name of names) {
    if (skipNames.has(path.basename(name)) || !textExtensions.has(path.extname(name).toLowerCase())) continue;
    const text = readFileSync(path.join(root, name), 'utf8');
    if (text.includes('\0')) continue;
    for (const finding of findMachinePaths(text)) {
      findings.push({ ...finding, file: name.replaceAll('\\', '/') });
    }
  }
  return findings;
}

function report(findings) {
  if (findings.length === 0) {
    console.log('No machine-local absolute paths.');
    return 0;
  }
  for (const finding of findings) console.error(formatMachinePathError(finding.file, finding.line, finding.path));
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  const findings = files.length === 0
    ? scanRepository()
    : files.flatMap((file) => findMachinePaths(readFileSync(file, 'utf8')).map((finding) => ({ ...finding, file })));
  process.exitCode = report(findings);
}
