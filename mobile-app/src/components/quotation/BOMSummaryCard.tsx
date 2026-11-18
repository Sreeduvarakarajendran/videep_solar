import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { QuotationCalculationResult } from '../../services/quotationService';
import { Card } from '../common/Card';
import { colors } from '../../config/theme';

export interface BOMSummaryCardProps {
  calculation: QuotationCalculationResult;
}

export const BOMSummaryCard: React.FC<BOMSummaryCardProps> = ({ calculation }) => {
  return (
    <Card>
      <Text style={styles.title}>Commercial & Pricing Breakdown</Text>
      
      {/* Items List */}
      <View style={styles.itemsContainer}>
        {calculation.items.map((it, idx) => (
          <View key={it.id || idx} style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{it.productName}</Text>
              <Text style={styles.itemQty}>Qty: {it.quantity} x ₹{it.unitPrice.toLocaleString()}</Text>
            </View>
            <Text style={styles.itemTotal}>₹{it.total.toLocaleString()}</Text>
          </View>
        ))}
      </View>

      {/* Financial Calculations */}
      <View style={styles.summaryBox}>
        <View style={styles.row}>
          <Text style={styles.label}>Gross Hardware Subtotal:</Text>
          <Text style={styles.value}>₹{calculation.subtotal.toLocaleString()}</Text>
        </View>

        {calculation.totalDiscount > 0 ? (
          <View style={styles.row}>
            <Text style={styles.label}>Commercial Discount:</Text>
            <Text style={[styles.value, styles.discountText]}>- ₹{calculation.totalDiscount.toLocaleString()}</Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.label}>Taxable Base Value:</Text>
          <Text style={styles.value}>₹{calculation.taxableAmount.toLocaleString()}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>GST (Solar 70:30 Split @ 13.8%):</Text>
          <Text style={styles.value}>₹{calculation.totalTax.toLocaleString()}</Text>
        </View>

        <View style={[styles.row, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total Project Contract Value:</Text>
          <Text style={styles.totalValue}>₹{calculation.grandTotal.toLocaleString()}</Text>
        </View>

        <View style={[styles.row, styles.subsidyRow]}>
          <Text style={styles.subsidyLabel}>PM Surya Ghar Central Subsidy:</Text>
          <Text style={styles.subsidyValue}>- ₹{calculation.subsidyAmountEstimated.toLocaleString()}</Text>
        </View>

        <View style={[styles.row, styles.netRow]}>
          <Text style={styles.netLabel}>Net Customer Investment:</Text>
          <Text style={styles.netValue}>₹{calculation.customerNetPayable.toLocaleString()}</Text>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 12,
  },
  itemsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    paddingBottom: 10,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brand.slate900,
  },
  itemQty: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  summaryBox: {
    backgroundColor: colors.brand.slate50,
    borderRadius: 8,
    padding: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    color: colors.brand.slate600,
  },
  value: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate900,
  },
  discountText: {
    color: colors.status.rose,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate200,
    marginTop: 8,
    paddingTop: 8,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  subsidyRow: {
    marginTop: 4,
  },
  subsidyLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.status.emerald,
  },
  subsidyValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.status.emerald,
  },
  netRow: {
    borderTopWidth: 1.5,
    borderTopColor: colors.brand.amber500,
    marginTop: 8,
    paddingTop: 8,
  },
  netLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  netValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brand.amber600,
  },
});
