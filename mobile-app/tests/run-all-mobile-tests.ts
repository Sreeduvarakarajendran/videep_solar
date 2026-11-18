import { testAuthAndRoles } from './test-auth-and-roles';
import { testAssignmentSync } from './test-assignment-sync';
import { testSurveyAndNonInvention } from './test-survey-and-non-invention';
import { testQuotationAndPdf } from './test-quotation-and-pdf';
import { testApprovalAndOfflineSync } from './test-approval-and-offline-sync';
import { testPhase2SyncAndSurvey } from './test-phase2-sync-and-survey';
import { testPhase4FivePagePdf } from './test-phase4-five-page-pdf';
import { testPhase5SharedApprovalWorkflow } from './test-phase5-shared-approval-workflow';
import { testPhase6EndToEndQA } from './test-phase6-end-to-end-qa';

async function runMobileAppTestSuite() {
  console.log('\n======================================================');
  console.log('   VIDEEP SOLAR MOBILE APP — INTEGRATED TEST SUITE');
  console.log('======================================================\n');

  const tests = [
    testAuthAndRoles,
    testAssignmentSync,
    testSurveyAndNonInvention,
    testPhase2SyncAndSurvey,
    testQuotationAndPdf,
    testApprovalAndOfflineSync,
    testPhase4FivePagePdf,
    testPhase5SharedApprovalWorkflow,
    testPhase6EndToEndQA,
  ];

  let passedCount = 0;
  let failedCount = 0;

  for (const testFn of tests) {
    const result = await testFn();
    if (result.passed) {
      console.log(`  ✓ [PASS] ${result.name}`);
      passedCount++;
    } else {
      console.error(`  ✗ [FAIL] ${result.name}: ${result.error}`);
      failedCount++;
    }
  }

  console.log('\n------------------------------------------------------');
  console.log(`RESULTS: ${passedCount} passed, ${failedCount} failed (${tests.length} total)`);
  console.log('------------------------------------------------------\n');

  if (failedCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runMobileAppTestSuite();

