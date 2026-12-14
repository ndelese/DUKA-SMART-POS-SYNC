import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { translations } from '../i18n/translations';
import { saveOfflineSale } from '../services/offlineDb';

export default function SalesFormScreen({ language, products, onSaleAdded }) {
  const t = translations[language];
  const [selectedProduct, setSelectedProduct] = useState(products[0]);
  const [quantity, setQuantity] = useState('1');
  const [sellingPrice, setSellingPrice] = useState(String(products[0]?.sellingPrice || 0));
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const total = (Number(quantity) || 0) * (Number(sellingPrice) || 0);

  const handleSave = async () => {
    if (!selectedProduct) return;
    const qtyNum = Math.max(1, Number(quantity) || 1);
    const sale = {
      id: `sale-${Date.now()}`,
      branchId: selectedProduct.branchId,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: qtyNum,
      buyingPrice: selectedProduct.buyingPrice,
      sellingPrice: Number(sellingPrice) || selectedProduct.sellingPrice,
      total,
      profit: total - selectedProduct.buyingPrice * qtyNum,
      paymentMethod,
      userId: 'user-owner',
      timestamp: new Date().toISOString(),
    };

    await saveOfflineSale(sale);
    onSaleAdded(sale);
    Alert.alert(t.appTitle, `${selectedProduct.name} · ${total.toLocaleString()} TZS`);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{t.recordSale}</Text>

      <Text style={styles.label}>{t.product}</Text>
      <View style={styles.rowWrap}>
        {products.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.choiceBtn, selectedProduct?.id === item.id && styles.choiceBtnActive]}
            onPress={() => {
              setSelectedProduct(item);
              setSellingPrice(String(item.sellingPrice));
            }}
          >
            <Text style={selectedProduct?.id === item.id ? styles.choiceTextActive : styles.choiceText}>
              {item.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>{t.quantity}</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={quantity}
        onChangeText={setQuantity}
      />

      <Text style={styles.label}>{t.sellingPrice}</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={sellingPrice}
        onChangeText={setSellingPrice}
      />

      <Text style={styles.label}>{t.paymentMethod}</Text>
      <View style={styles.rowWrap}>
        {['cash', 'mpesa', 'tigo_pesa', 'airtel_money', 'credit'].map((method) => (
          <TouchableOpacity
            key={method}
            style={[styles.choiceBtn, paymentMethod === method && styles.choiceBtnActive]}
            onPress={() => setPaymentMethod(method)}
          >
            <Text style={paymentMethod === method ? styles.choiceTextActive : styles.choiceText}>
              {method.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{t.total}</Text>
        <Text style={styles.totalValue}>{total.toLocaleString()} TZS</Text>
      </View>

      <TouchableOpacity style={styles.submitBtn} onPress={handleSave}>
        <Text style={styles.submitText}>{t.saveSale}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  heading: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 10, marginBottom: 4 },
  input: { height: 48, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceBtn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#F8FAFC' },
  choiceBtnActive: { backgroundColor: '#047857', borderColor: '#047857' },
  choiceText: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  choiceTextActive: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, padding: 12, backgroundColor: '#F1F5F9', borderRadius: 12 },
  totalLabel: { fontSize: 12, fontWeight: '600', color: '#475569' },
  totalValue: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  submitBtn: { marginTop: 16, height: 50, borderRadius: 12, backgroundColor: '#047857', alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
