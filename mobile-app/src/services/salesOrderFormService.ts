import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  GeoLocationRecord,
  Lead,
  SalesOrderFormData,
  SalesOrderFormStatus,
} from '../types';
import { offlineStorageService } from './offlineStorageService';

export interface SalesLocationInput {
  latitude?: string | number;
  longitude?: string | number;
  accuracyMeters?: number;
  capturedAt?: string;
  captureMethod?: 'GPS' | 'MANUAL';
  addressLabel?: string;
}

export const salesOrderFormService = {
  /**
   * Validates coordinates if supplied (never accepts NaN or 0,0)
   */
  parseSalesLocation(
    input: SalesLocationInput | undefined,
    currentUser: { uid: string; name: string },
    fallbackLabel?: string
  ): GeoLocationRecord | undefined {
    if (!input || input.latitude === undefined || input.longitude === undefined) {
      return undefined;
    }
    const latStr = String(input.latitude).trim();
    const lngStr = String(input.longitude).trim();
    if (!latStr && !lngStr) return undefined;

    const latNum = Number(latStr);
    const lngNum = Number(lngStr);
    if (isNaN(latNum) || isNaN(lngNum)) {
      throw new Error('Sales Person GPS coordinates must be valid numbers.');
    }
    if (latNum === 0 && lngNum === 0) {
      throw new Error('Invalid GPS coordinates (0, 0) cannot be saved.');
    }

    return {
      latitude: latNum,
      longitude: lngNum,
      accuracyMeters: input.accuracyMeters,
      capturedAt: input.capturedAt || new Date().toISOString(),
      capturedBy: currentUser.uid,
      capturedByName: currentUser.name,
      captureMethod: input.captureMethod || 'GPS',
      addressLabel: input.addressLabel || fallbackLabel || '',
    };
  },

  /**
   * Safe partial Firestore update for Sales Person GPS capture ONLY.
   * Links coordinates to the existing Lead & Sales Order Form without touching customer fields or siteLocation.
   */
  async saveSalesLocationOnly(
    leadId: string,
    salesLocationInput: SalesLocationInput,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<GeoLocationRecord> {
    if (currentUser.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical Engineers cannot modify Sales Person Location.');
    }
    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) {
      throw new Error('Lead record not found.');
    }
    const lead = { id: snap.id, ...snap.data() } as Lead;
    const salesLocation = this.parseSalesLocation(
      salesLocationInput,
      currentUser,
      `${lead.city || ''}${lead.state ? `, ${lead.state}` : ''}`
    );
    if (!salesLocation) {
      throw new Error('Valid numeric Latitude and Longitude are required.');
    }

    const now = salesLocation.capturedAt || new Date().toISOString();
    const partialUpdates: Record<string, any> = {
      salesLocation,
      'salesOrderForm.salesLocation': salesLocation,
      salesPersonGps: {
        latitude: salesLocation.latitude,
        longitude: salesLocation.longitude,
        accuracyMeters: salesLocation.accuracyMeters,
        capturedAt: now,
        capturedBy: salesLocation.capturedBy,
        capturedByName: salesLocation.capturedByName || currentUser.name,
        isManual: salesLocation.captureMethod === 'MANUAL',
        captureMethod: salesLocation.captureMethod,
        addressLabel: salesLocation.addressLabel || '',
      },
      salesOrderFormUpdatedAt: now,
      updatedAt: now,
    };

    try {
      await updateDoc(leadRef, partialUpdates);
      return salesLocation;
    } catch (err) {
      await offlineStorageService.enqueueMutation({
        type: 'SAVE_SALES_ORDER_FORM',
        leadId,
        payload: partialUpdates,
      });
      throw err;
    }
  },

  /**
   * Persists Phase 2 Sales Order Form + Sales Person Device GPS Location to shared leads/{leadId}.
   * Strictly preserves siteLocation / siteSurveyChecklist without modification.
   */
  async saveSalesOrderForm(
    leadId: string,
    payload: Partial<SalesOrderFormData>,
    salesLocationInput: SalesLocationInput | undefined,
    targetStatus: SalesOrderFormStatus,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    if (currentUser.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical Engineers perform Site Surveys only and cannot modify the Phase 2 Sales Order Form.');
    }

    if (targetStatus === 'COMPLETED') {
      if (!payload.solarPlantCapacity?.trim()) {
        throw new Error('Solar Plant Capacity is mandatory to complete Phase 2 Sales Order Form.');
      }
    }

    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) {
      throw new Error('Lead record not found.');
    }
    const lead = { id: snap.id, ...snap.data() } as Lead;

    const now = new Date().toISOString();
    const salesLocation =
      this.parseSalesLocation(
        salesLocationInput,
        currentUser,
        `${lead.city || ''}${lead.state ? `, ${lead.state}` : ''}`
      ) ||
      lead.salesLocation ||
      lead.salesOrderForm?.salesLocation;

    const salesOrderForm: SalesOrderFormData = {
      customerName: payload.customerName?.trim() || lead.contactPerson || lead.name || '',
      customerContactNumber: payload.customerContactNumber?.trim() || lead.phone || '',
      billingAddress: payload.billingAddress?.trim() || lead.address || '',
      tnebConsumerName: payload.tnebConsumerName?.trim() || '',
      tnebConsumerNumber: payload.tnebConsumerNumber?.trim() || '',
      tnebRegisteredMobileNumber: payload.tnebRegisteredMobileNumber?.trim() || '',
      ebSanctionedLoadAndPhase: payload.ebSanctionedLoadAndPhase?.trim() || '',
      tariffCode: payload.tariffCode?.trim() || '',
      averageUnitsPerMonth: payload.averageUnitsPerMonth?.trim() || '',
      solarPlantCapacity: payload.solarPlantCapacity?.trim() || '',
      expectedUnitsProducedPerMonth: payload.expectedUnitsProducedPerMonth?.trim() || '',
      expectedBimonthlyBill: payload.expectedBimonthlyBill?.trim() || '',
      panelMakeWattsAndNos: payload.panelMakeWattsAndNos?.trim() || '',
      inverterMakeAndCapacity: payload.inverterMakeAndCapacity?.trim() || '',
      structureRoofTop: payload.structureRoofTop?.trim() || '',
      totalProjectCost: payload.totalProjectCost?.trim() || '',
      subsidy: payload.subsidy?.trim() || '',
      notes: payload.notes?.trim() || '',
      totalUnitsConsumed: payload.totalUnitsConsumed?.trim() || lead.salesOrderForm?.totalUnitsConsumed,
      numberOfMonthsConsidered: payload.numberOfMonthsConsidered?.trim() || lead.salesOrderForm?.numberOfMonthsConsidered,
      solarEligibilityStatus: payload.solarEligibilityStatus?.trim() || lead.salesOrderForm?.solarEligibilityStatus,
      solarEligibilityRemarks: payload.solarEligibilityRemarks?.trim() || lead.salesOrderForm?.solarEligibilityRemarks,
      serviceDetailsPdfId: payload.serviceDetailsPdfId || lead.serviceDetailsPdf?.id,
      serviceDetailsPdfName: payload.serviceDetailsPdfName || lead.serviceDetailsPdf?.fileName,
      ...(salesLocation ? { salesLocation } : {}),
      savedAt: now,
      submittedAt: targetStatus === 'COMPLETED' ? now : lead.salesOrderForm?.submittedAt,
      submittedBy: targetStatus === 'COMPLETED' ? currentUser.uid : lead.salesOrderForm?.submittedBy,
      submittedByName: targetStatus === 'COMPLETED' ? currentUser.name : lead.salesOrderForm?.submittedByName,
    };

    const nextWorkflowStage =
      targetStatus === 'COMPLETED' && (!lead.workflowStage || ['TELECALLING', 'SALES_ASSIGNED'].includes(lead.workflowStage))
        ? 'INITIAL_SO_COMPLETED'
        : lead.workflowStage;

    const updates: Record<string, any> = {
      salesOrderForm: JSON.parse(JSON.stringify(salesOrderForm)),
      salesOrderFormStatus: targetStatus,
      salesOrderFormUpdatedAt: now,
      isQuotationReady: targetStatus === 'COMPLETED',
      ...(nextWorkflowStage ? { workflowStage: nextWorkflowStage } : {}),
      updatedAt: now,
    };

    if (salesLocation) {
      updates.salesLocation = salesLocation;
      updates.salesPersonGps = {
        latitude: salesLocation.latitude,
        longitude: salesLocation.longitude,
        accuracyMeters: salesLocation.accuracyMeters,
        capturedAt: salesLocation.capturedAt,
        capturedBy: salesLocation.capturedBy,
        capturedByName: salesLocation.capturedByName || currentUser.name,
        isManual: salesLocation.captureMethod === 'MANUAL',
        captureMethod: salesLocation.captureMethod,
        addressLabel: salesLocation.addressLabel || '',
      };
    }

    try {
      await updateDoc(leadRef, updates);
      return { ...lead, ...updates } as Lead;
    } catch (err) {
      await offlineStorageService.enqueueMutation({
        type: 'SAVE_SALES_ORDER_FORM',
        leadId,
        payload: updates,
      });
      throw err;
    }
  },
};
