import { siteSurveyService } from '../src/services/siteSurveyService';
import { SiteSurveyChecklistData } from '../src/types';

export async function testSurveyAndNonInvention(): Promise<{ name: string; passed: boolean; error?: string }> {
  try {
    // 1. Mandatory capacity validation
    const invalidSurvey: Partial<SiteSurveyChecklistData> = {
      voltageRN: '230',
      voltageNE: '1.2',
      proposedPlantCapacity: '', // Missing
    };
    const invalidRes = siteSurveyService.validateSurvey(invalidSurvey);
    if (invalidRes.isValid) {
      throw new Error('Expected validation to fail when proposedPlantCapacity is empty');
    }

    // 2. Strict Non-Invention Rule test
    // Unmeasured fields (YN, BN, cable distances) must remain undefined/empty, NOT invented
    const validSurveyWithGaps: Partial<SiteSurveyChecklistData> = {
      proposedPlantCapacity: '5 kWp',
      voltageRN: '232.0',
      voltageNE: '1.5',
      // No voltageYN, no voltageBN, no parapetWallHeight
    };
    const validRes = siteSurveyService.validateSurvey(validSurveyWithGaps);
    if (!validRes.isValid) {
      throw new Error(`Expected valid survey despite unmeasured fields: ${validRes.errors.join(', ')}`);
    }

    // 3. Critically high Neutral-to-Earth voltage test (V_NE > 5.0V)
    const dangerousSurvey: Partial<SiteSurveyChecklistData> = {
      proposedPlantCapacity: '5 kWp',
      voltageNE: '6.2', // dangerous
    };
    const dangerRes = siteSurveyService.validateSurvey(dangerousSurvey);
    if (dangerRes.isValid) {
      throw new Error('Expected validation to fail on dangerous V_NE > 5.0V');
    }

    // 4. Draft Key generation
    const draftKey = siteSurveyService.getDraftKey('lead_999');
    if (!draftKey.includes('lead_999')) {
      throw new Error(`Expected draft key to contain lead ID, got ${draftKey}`);
    }

    return { name: 'Site Survey Checklist & Strict Non-Invention', passed: true };
  } catch (err: any) {
    return { name: 'Site Survey Checklist & Strict Non-Invention', passed: false, error: err.message };
  }
}
