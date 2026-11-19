import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const testScripts = [
  'scripts/test-rbac.ts',
  'scripts/test-phase2-auth-security.ts',
  'scripts/test-crm-flow-comprehensive.ts',
  'scripts/test-quotation-flow.ts',
  'scripts/test-five-page-quotation.ts',
  'scripts/test-inventory-offline.ts',
  'scripts/test-dispatch-billing-offline.ts',
  'scripts/test-analytics-audit-notifications-offline.ts',
  'scripts/test-simplified-solar-workflow-offline.ts',
  'scripts/test-crm-table-and-analytics-view.ts',
  'scripts/test-sales-orders-pipeline-view.ts',
  'scripts/test-dispatch-and-invoices-view.ts',
  'scripts/test-payments-reports-and-audit-view.ts',
  'scripts/test-audit-and-team-members-view.ts',
  'scripts/test-rbac-matrix-and-settings-view.ts',
  'scripts/test-complete-business-workflow.ts',
  'scripts/test-performance-benchmarks.ts',
  'scripts/test-quotation-pdf-download.ts',
  'scripts/test-rebuilt-dashboard.ts',
  'scripts/test-crm-lead-details-redesign-and-validation.ts',
  'scripts/test-crm-kanban-redesign-and-sales-orders-no-kanban.ts',
  'scripts/test-targeted-ui-and-permissions.ts',
  'scripts/test-crm-to-quotations-shameer-flow.ts',
  'scripts/test-crm-monthly-report-and-location-filter.ts',
  'scripts/test-global-location-crm-dashboard-and-export.ts',
  'scripts/test-pdf-upload-and-extraction-workflow.ts',
  'scripts/test-inventory-sync-and-reversal-engine.ts',
  'scripts/test-firebase-shared-backend-integration.ts',
  'scripts/test-eb-consumer-name-workflow.ts',
  'scripts/test-site-survey-media-workflow.ts',
];

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — UNIFIED TEST SUITE RUNNER');
console.log(`Running all ${testScripts.length} acceptance and scenario test suites...`);
console.log('========================================================================\n');

let passed = 0;
let failed = 0;
const results: { file: string; success: boolean; durationMs: number }[] = [];
const tsxBin = resolve('./node_modules/.bin/tsx');

for (let i = 0; i < testScripts.length; i++) {
  const scriptPath = testScripts[i];
  const startTime = Date.now();
  process.stdout.write(`[${i + 1}/${testScripts.length}] Running ${scriptPath}... `);

  const res = spawnSync(process.execPath, ['--loader', './scripts/ts-loader.mjs', scriptPath], {
    cwd: resolve('.'),
    stdio: 'pipe',
    encoding: 'utf-8',
  });

  const durationMs = Date.now() - startTime;

  if (res.status === 0) {
    passed++;
    console.log(`✅ PASSED (${durationMs}ms)`);
    results.push({ file: scriptPath, success: true, durationMs });
  } else {
    failed++;
    console.log(`❌ FAILED (${durationMs}ms)`);
    console.error(res.stderr || res.stdout);
    results.push({ file: scriptPath, success: false, durationMs });
  }
}

console.log('\n========================================================================');
console.log('SUMMARY OF ALL TEST RESULTS:');
console.log('========================================================================');
console.log(`Total Suites: ${testScripts.length}`);
console.log(`Passed:       ${passed}`);
console.log(`Failed:       ${failed}`);
console.log('========================================================================');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('🎉 ALL SUITES PASSED WITH 100% SUCCESS!');
  process.exit(0);
}

