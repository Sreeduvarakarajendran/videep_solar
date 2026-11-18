import { mapLeadToAssignment, AssignmentItem } from '../src/services/assignmentService';
import { Lead } from '../src/types';

export async function testAssignmentSync(): Promise<{ name: string; passed: boolean; error?: string }> {
  try {
    const mockLead: Lead = {
      id: 'lead_123',
      organizationId: 'org_videep',
      leadNumber: 'LD-2026-0042',
      contactPerson: 'Vinothkumar Thangavel',
      phone: '9790211303',
      address: 'SF No 30, Emerald City, Palani',
      city: 'Palani',
      state: 'Tamil Nadu',
      pincode: '624601',
      source: 'Walk-in',
      requirement: '5 kWp Commercial Rooftop',
      estimatedValue: 485000,
      status: 'QUALIFIED',
      temperature: 'HOT',
      priority: 'HIGH',
      assignedTo: 'sales_1',
      assignedToName: 'Amit Sharma',
      technicalEngineerId: 'tech_prem',
      technicalEngineerName: 'Prem',
      technicalAssignedAt: '2026-11-03T10:00:00Z',
      salesOrderFormStatus: 'COMPLETED',
      salesOrderForm: {
        customerName: 'Vinothkumar Thangavel',
        customerContactNumber: '9790211303',
        billingAddress: 'SF No 30, Emerald City, Palani',
        tnebConsumerName: 'Vinothkumar',
        tnebConsumerNumber: '031260043500',
        tnebRegisteredMobileNumber: '9790211303',
        ebSanctionedLoadAndPhase: '4 KW (3-Phase)',
        tariffCode: 'LA1A',
        averageUnitsPerMonth: '650',
        solarPlantCapacity: '5 kWp',
        expectedUnitsProducedPerMonth: '650',
        expectedBimonthlyBill: '1428',
        panelMakeWattsAndNos: 'Waaree 540W x 10 Nos',
        inverterMakeAndCapacity: 'Growatt 5kW 3-Phase',
        structureRoofTop: 'RCC Flat Elevated',
        totalProjectCost: '485000',
        subsidy: '78000',
      },
      siteSurveyFormStatus: 'NOT_STARTED',
      createdAt: '2026-11-01T08:00:00Z',
      updatedAt: '2026-11-03T10:00:00Z',
      createdBy: 'admin',
    };

    // 1. Map to AssignmentItem
    const item: AssignmentItem = mapLeadToAssignment(mockLead);

    if (item.leadId !== 'lead_123') throw new Error(`Expected leadId lead_123, got ${item.leadId}`);
    if (item.customerName !== 'Vinothkumar Thangavel') throw new Error(`Customer name mismatch`);
    if (item.priority !== 'HIGH') throw new Error(`Priority mismatch`);
    if (item.status !== 'NOT_STARTED') throw new Error(`Status mismatch`);
    if (item.solarPlantCapacity !== '5 kWp') throw new Error(`Capacity mismatch`);

    // 2. Assignment state transitions
    const validTransitions = ['NOT_STARTED', 'IN_PROGRESS', 'VISIT_SCHEDULED', 'COMPLETED'];
    if (!validTransitions.includes(item.status)) {
      throw new Error(`Invalid status ${item.status}`);
    }

    return { name: 'Assignment Synchronization & Mapping', passed: true };
  } catch (err: any) {
    return { name: 'Assignment Synchronization & Mapping', passed: false, error: err.message };
  }
}
