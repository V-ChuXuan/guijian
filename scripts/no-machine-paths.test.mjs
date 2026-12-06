import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { findMachinePaths, formatMachinePathError, scanRepository } from './no-machine-paths.mjs';

const projectDirectory = fileURLToPath(new URL('../', import.meta.url));
const historicalDesignPath = `E:${'/Git_Code/pardo_item/DESIGN.md'}`;

test('historical agent rule rejects the workstation DESIGN.md path and names docs/DESIGN.md', () => {
  const historical = [
    '- Before UI work, read `DESIGN.md` at the workspace root',
    `  (\`${historicalDesignPath}\`). Follow the project's existing design system`,
    '  and more specific UI rules first.',
  ].join('\n');
  const findings = findMachinePaths(historical);
  assert.deepEqual(findings, [{ line: 2, path: historicalDesignPath }]);
  assert.equal(
    formatMachinePathError('AGENTS.md', findings[0].line, findings[0].path),
    `AGENTS.md:2: machine-local absolute path \`${historicalDesignPath}\`. Replace it with a repository-relative path. This repository's design system is docs/DESIGN.md.`,
  );
});

test('repository-relative design path and synthetic windows examples are allowed', () => {
  const text = [
    '- Before UI work, read `docs/DESIGN.md` in this repository.',
    'D:\\资料库\\工作\\年度报告.pdf',
    'E:/Other//a.docx',
    'C:\\Root\\A.txt',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'https://github.com/V-ChuXuan/guijian',
  ].join('\n');
  assert.deepEqual(findMachinePaths(text), []);
});

test('user profile absolute paths are the same class of machine-local path', () => {
  const profilePaths = [
    `C:${'\\Users\\wei\\notes.txt'}`,
    `${'/home'}/ubuntu/proj`,
    `${'/Users'}/wei/proj`,
  ];
  assert.deepEqual(findMachinePaths(profilePaths.join('\n')).map((finding) => finding.path), profilePaths);
  assert.equal(
    formatMachinePathError('notes.md', 1, profilePaths[0]),
    `notes.md:1: machine-local absolute path \`${profilePaths[0]}\`. Replace it with a repository-relative path.`,
  );
});

test('repository files contain no machine-local absolute paths', () => {
  assert.deepEqual(scanRepository(projectDirectory), []);
});
