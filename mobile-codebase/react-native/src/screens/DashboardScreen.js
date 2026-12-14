import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function DashboardScreen({ language, sales, expenses, products, onGoTab }) {
  const isSw = language === 'sw';
  const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
  const grossProfit = sales.reduce((sum, s) => sum + s.profit, 0);
  const opExpenses = expenses.filter((e) => !e.isPersonalDrawing).reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - opExpenses;
  const lowStockCount = products.filter((p) => p.quantity <= (p.lowStockThreshold || 10)).length;
  const growing = netProfit >= 0;

  return (
    <View style={styles.container}>
      <View style={[styles.healthCard, growing ? styles.healthGood : styles.healthWarn]}>
        <Text style={styles.healthTitle}>
          {growing
            ? isSw ? 'Biashara inakua' : 'Business is growing'
            : isSw ? 'Onyo: hasara zimegunduliwa' : 'Warning: losses detected'}
        </Text>
        <Text style={styles.healthSub}>
          {sales.length === 0
            ? isSw ? 'Hujarekodi mauzo leo.' : "You haven't recorded sales today."
            : isSw ? 'Mauzo yanaendelea vizuri.' : 'Sales and margin are covering costs.'}
        </Text>
      </View>

      <View style={styles.kpiGrid}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>{isSw ? 'Mauzo' : 'Sales'}</Text>
          <Text style={styles.kpiVal}>{totalSales.toLocaleString()} TZS</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>{isSw ? 'Faida Halisi' : 'Net Profit'}</Text>
          <Text style={styles.kpiVal}>{netProfit.toLocaleString()} TZS</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>{isSw ? 'Stoo Ndogo' : 'Low Stock'}</Text>
          <Text style={styles.kpiVal}>{lowStockCount}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={() => onGoTab('sales')}>
        <Text style={styles.primaryBtnText}>{isSw ? 'Rekodi Mauzo' : 'Record Sale'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  healthCard: { borderRadius: 16, padding: 16, borderWidth: 1 },
  healthGood: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  healthWarn: { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' },
  healthTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  healthSub: { fontSize: 13, color: '#334155', marginTop: 4 },
  kpiGrid: { flexDirection: 'row', gap: 8 },
  kpiBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  kpiLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  kpiVal: { fontSize: 14, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  primaryBtn: { height: 50, borderRadius: 14, backgroundColor: '#047857', alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
