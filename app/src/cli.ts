#!/usr/bin/env node
/**
 * Blue Team Sentinel — sentinel-triage-kit CLI
 * SPDX-License-Identifier: MIT
 *
 * Usage:
 *   sentinel triage --input <file> [--format auth|windows|network] [--rules rules.json] [--report out.md] [--json]
 *   sentinel ioc   --input <file>
 *   sentinel email --input <file.eml>
 *   sentinel attack --tech T1110.001
 */

import { readFileSync, writeFileSync } from 'node:fs';
import {
  parseAuthLog, parseWindowsEvents, parseNetworkEvents,
  parseEmail, extractIocs, triage, renderMarkdownReport,
  loadRules, BUILTIN_RULES, attack
} from './index.js';

interface Args {
  [key: string]: string | boolean | undefined;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i] ?? '';
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    }
  }
  return args;
}

function readInput(file: string): string {
  return readFileSync(file, 'utf8');
}

function requireInput(args: Args): string {
  const input = args['input'];
  if (typeof input !== 'string') {
    throw new Error('--input <file> is required');
  }
  return input;
}

function detectFormat(args: Args, file: string): 'auth' | 'windows' | 'network' {
  const explicit = args['format'];
  if (explicit === 'auth' || explicit === 'windows' || explicit === 'network') return explicit;
  if (/\.jsonl$/i.test(file)) return 'network'; // caller should disambiguate with --format
  return 'auth';
}

function main(): number {
  const [cmd] = process.argv.slice(2);
  const args = parseArgs(process.argv.slice(3));

  switch (cmd) {
    case 'triage': {
      const input = args['input'];
      if (typeof input !== 'string') throw new Error('--input <file> is required');
      const text = readInput(input);
      const fmt = detectFormat(args, input);
      const events = fmt === 'auth' ? parseAuthLog(text) : fmt === 'windows' ? parseWindowsEvents(text) : parseNetworkEvents(text);
      const rules = args['rules'] ? loadRules(readFileSync(String(args['rules']), 'utf8')) : BUILTIN_RULES;
      const report = triage(events, rules, input);
      if (args['json']) {
        process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      } else {
        process.stdout.write(`${renderMarkdownReport(report)}\n`);
      }
      if (typeof args['report'] === 'string') {
        writeFileSync(String(args['report']), renderMarkdownReport(report), 'utf8');
        process.stderr.write(`report written to ${String(args['report'])}\n`);
      }
      return 0;
    }
    case 'ioc': {
      const text = readInput(requireInput(args));
      const iocs = extractIocs(text);
      process.stdout.write(`${JSON.stringify(iocs, null, 2)}\n`);
      return 0;
    }
    case 'email': {
      const text = readInput(requireInput(args));
      const analysis = parseEmail(text);
      process.stdout.write(`${JSON.stringify(analysis, null, 2)}\n`);
      return 0;
    }
    case 'attack': {
      const tech = String(args['tech'] ?? '');
      const t = attack(tech);
      if (!t) {
        process.stderr.write(`unknown technique ${tech}\n`);
        return 2;
      }
      process.stdout.write(`${JSON.stringify(t, null, 2)}\n`);
      return 0;
    }
    default:
      process.stderr.write('Usage: sentinel <triage|ioc|email|attack> [options]\n');
      return 1;
  }
}

try {
  process.exit(main());
} catch (e) {
  process.stderr.write(`error: ${(e as Error).message}\n`);
  process.exit(1);
}
