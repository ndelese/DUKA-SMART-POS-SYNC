import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { translations } from './src/i18n/translations';
import { syncPendingWithPhpBackend } from './src/services/offlineDb';
import DashboardScreen from './src/screens/DashboardScreen';
import SalesFormScreen from './src/screens/SalesFormScreen';
import StockAuditScreen from './src/screens/StockAuditScreen';
import FinanceScreen from './src/screens/FinanceScreen';

const INITIAL_PRODUCTS = [
  { id: 'prod-1', branchId: 'branch-kariakoo', name: 'Azam Cola 350ml', buyingPrice: 12000, sellingPrice: 15500, openingStock: 40, purchases: 25, quantity: 18, soldUnits: 47, lowStockThreshold: 12 },
  { id: 'prod-2', branchId: 'branch-kariakoo', name: 'Sembe 5kg', buyingPrice: 7200, sellingPrice: 9000, openingStock: 50, purchases: 30, quantity: 22, soldUnits: 58, lowStockThreshold: 15 },
];

export default function App() {
  const [language, setLanguage] = useState('en');
  const [tab, setTab] = useState('home');
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const t = translations[language];

  const handleSaleAdded = (sale) => {
    setSales((prev) => [sale, ...prev]);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === sale.productId
          ? { ...p, quantity: Math.max(0, p.quantity - sale.quantity), soldUnits: p.soldUnits + sale.quantity }
          : p
      )
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.appTitle}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => syncPendingWithPhpBackend().catch(() => {})}
          >
            <Text style={styles.headerBtnText}>Sync</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setLanguage((prev) => (prev === 'en' ? 'sw' : 'en'))}
          >
            <Text style={styles.headerBtnText}>{t.switchLang}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {tab === 'home' && (
          <DashboardScreen
            language={language}
            sales={sales}
            expenses={expenses}
            products={products}
            onGoTab={setTab}
          />
        )}
        {tab === 'sales' && (
          <SalesFormScreen
            language={language}
            products={products}
            onSaleAdded={handleSaleAdded}
          />
        )}
        {tab === 'audit' && <StockAuditScreen language={language} products={products} />}
        {tab === 'finance' && (
          <FinanceScreen
            language={language}
            expenses={expenses}
            onAddExpense={(e) => setExpenses((prev) => [e, ...prev])}
          />
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          { id: 'home', label: language === 'sw' ? 'Nyumbani' : 'Home' },
          { id: 'sales', label: language === 'sw' ? 'Uza' : 'Sell' },
          { id: 'audit', label: language === 'sw' ? 'Stoo/Wizi' : 'Audit' },
          { id: 'finance', label: language === 'sw' ? 'Fedha' : 'Ledger' },
        ].map((item) => (
          <TouchableOpacity key={item.id} style={styles.tabBtn} onPress={() => setTab(item.id)}>
            <Text style={tab === item.id ? styles.tabActive : styles.tabText}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { height: 56, paddingHorizontal: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderColor: '#E2E8F0', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1' },
  headerBtnText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  body: { padding: 16 },
  tabBar: { height: 60, flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderColor: '#E2E8F0' },
  tabBtn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  tabActive: { fontSize: 12, fontWeight: '700', color: '#047857' },
});
