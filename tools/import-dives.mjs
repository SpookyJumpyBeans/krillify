// Rebuilds extension/dives.json from the public Daily Dive dataset.
//
//   node tools/import-dives.mjs            # downloads the latest dataset
//   node tools/import-dives.mjs dives.json # converts a local copy
//
// Dataset: https://github.com/StruggleYang/krillion-dataset (CC BY 4.0, KrillionHQ / StruggleYang).
// Keeps each prompt's answers and rarity tiers, newest dive first. Credit the dataset wherever
// the answers are shown or described.

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {divesToBank} from '../extension/bank.js';

export const datasetUrl = 'https://raw.githubusercontent.com/StruggleYang/krillion-dataset/main/data/krillion_dives.json';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const local = process.argv[2];
const data = local ? JSON.parse(fs.readFileSync(local, 'utf8')) : await (await fetch(datasetUrl)).json();
const bank = divesToBank(data);
const prompts = Object.keys(bank).length;
const answers = Object.values(bank).reduce((n, grouped) => n + Object.values(grouped).flat().length, 0);
const newest = data.map(d => d?.date).filter(Boolean).sort().at(-1);
const out = path.join(root, 'extension', 'dives.json');
// One prompt per line keeps diffs readable.
fs.writeFileSync(out, '{\n' + Object.entries(bank).map(([prompt, grouped]) => `  ${JSON.stringify(prompt)}: ${JSON.stringify(grouped)}`).join(',\n') + '\n}\n');
console.log(`${prompts} prompts, ${answers} answers, newest dive ${newest} -> ${path.relative(root, out)}`);
