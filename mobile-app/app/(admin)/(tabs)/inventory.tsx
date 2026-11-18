import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Package } from 'lucide-react-native';
import { inventoryService } from '../../../src/services/inventoryService';
import { Product } from '../../../src/types';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { colors } from '../../../src/config/theme';
import { useAuthStore } from '../../../src/stores/useAuthStore';

export default function AdminInventoryScreen() {
  const { profile, getOrganizationId } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInventory = async () => {
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const list = await inventoryService.getInventoryProducts(orgId);
      setProducts(list);
    } catch (err) {
      console.error('Error fetching admin inventory:', err);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [profile?.organizationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchInventory();
    setRefreshing(false);
  };

  const getStockBadge = (available: number, minStock: number) => {
    if (available <= 0) {
      return <Badge label="OUT OF STOCK" variant="danger" />;
    }
    if (available <= minStock) {
      return <Badge label="LOW STOCK" variant="warning" />;
    }
    return <Badge label="IN STOCK" variant="success" />;
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Warehouse Inventory Stock</Text>
        <Text style={styles.headerSubtitle}>{products.length} Products Cataloged</Text>
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.topRow}>
              <View style={styles.skuBox}>
                <Text style={styles.skuText}>{item.sku}</Text>
                <Text style={styles.categoryText}>{item.category}</Text>
              </View>
              {getStockBadge(item.totalAvailableStock, item.minStock)}
            </View>

            <Text style={styles.productName}>{item.name}</Text>
            
            <View style={styles.stockNumbersRow}>
              <View style={styles.stockCol}>
                <Text style={styles.stockLabel}>Physical Stock</Text>
                <Text style={styles.stockNum}>{item.totalPhysicalStock} {item.unit}</Text>
              </View>
              <View style={styles.stockCol}>
                <Text style={styles.stockLabel}>Reserved Stock</Text>
                <Text style={[styles.stockNum, styles.reservedText]}>{item.totalReservedStock} {item.unit}</Text>
              </View>
              <View style={[styles.stockCol, styles.availCol]}>
                <Text style={styles.stockLabel}>Available Stock</Text>
                <Text style={[styles.stockNum, styles.availText]}>{item.totalAvailableStock} {item.unit}</Text>
              </View>
            </View>
          </Card>
        )}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[colors.brand.amber500]}
            tintColor={colors.brand.amber500}
            progressBackgroundColor={colors.brand.white}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Package size={40} color={colors.brand.slate400} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No products found</Text>
            <Text style={styles.emptySubtitle}>No inventory products found in the database.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
    padding: 16,
  },
  headerRow: {
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  skuBox: {
    flex: 1,
  },
  skuText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  categoryText: {
    fontSize: 11,
    color: colors.brand.slate500,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.slate900,
    marginBottom: 12,
  },
  stockNumbersRow: {
    flexDirection: 'row',
    backgroundColor: colors.brand.slate50,
    borderRadius: 8,
    padding: 10,
    justifyContent: 'space-between',
  },
  stockCol: {
    alignItems: 'center',
    flex: 1,
  },
  availCol: {
    borderLeftWidth: 1,
    borderLeftColor: colors.brand.slate200,
  },
  stockLabel: {
    fontSize: 10,
    color: colors.brand.slate500,
    fontWeight: '600',
  },
  stockNum: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.slate800,
    marginTop: 2,
  },
  reservedText: {
    color: colors.brand.amber600,
  },
  availText: {
    color: colors.status.emerald,
    fontWeight: '800',
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    textAlign: 'center',
    marginTop: 4,
  },
});
