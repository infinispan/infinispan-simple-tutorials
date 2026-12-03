'use strict';

const { execSync } = require('child_process');
const path = require('path');

const TUTORIALS = [
  { name: 'cache', expects: ['get(name) = Infinispan', 'Cache cleared'] },
  { name: 'counter', expects: ['counter'] },
  { name: 'encoding', expects: [] },
  { name: 'listeners', expects: ['listener'] },
  { name: 'near-cache', expects: [] },
  { name: 'query', expects: [] },
  { name: 'continuous-query', expects: [] },
  { name: 'schemas', expects: ['Registered'] },
  { name: 'security', expects: [] },
  { name: 'spatial-queries', expects: [] },
  { name: 'transactions', expects: [] },
  { name: 'vector-search', expects: ['dark roasty', 'kNN'] },
];

let passed = 0;
let failed = 0;
const failures = [];

for (const tutorial of TUTORIALS) {
  const script = path.join(__dirname, tutorial.name, 'main.js');
  process.stdout.write(`  ${tutorial.name} ... `);

  try {
    const output = execSync(`node ${script}`, {
      timeout: 60000,
      encoding: 'utf-8',
      env: Object.assign({}, process.env, {
        ISPN_HOST: process.env.ISPN_HOST || '127.0.0.1',
        ISPN_PORT: process.env.ISPN_PORT || '11222',
        ISPN_PASSWORD: process.env.ISPN_PASSWORD || 'password'
      })
    });

    // Check expected output strings
    const missing = tutorial.expects.filter(function(s) {
      return !output.toLowerCase().includes(s.toLowerCase());
    });

    if (missing.length > 0) {
      console.log('FAIL (missing output: ' + missing.join(', ') + ')');
      failed++;
      failures.push(tutorial.name + ': missing ' + missing.join(', '));
    } else {
      console.log('OK');
      passed++;
    }
  } catch (err) {
    console.log('FAIL');
    failed++;
    var msg = err.stderr ? err.stderr.toString().split('\n')[0] : err.message;
    failures.push(tutorial.name + ': ' + msg);
  }
}

console.log('\n' + passed + ' passed, ' + failed + ' failed, ' + TUTORIALS.length + ' total');

if (failures.length > 0) {
  console.log('\nFailures:');
  failures.forEach(function(f) { console.log('  ' + f); });
  process.exit(1);
}
