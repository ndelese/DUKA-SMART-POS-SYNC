import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { translations } from '../i18n/translations';

export default function StockAuditScreen({ language, products }) {
  const t = translations[language];
  const [selected, setSelected] = useState(products[0]);
  const [actualCount, setActualCount] = useState('');
  const [result, setResult] = useState(null);

  const runAudit = () => {
    if (!selected) return;
    const expected = selected.openingStock + selected.purchases - selected.soldUnits;
    const actual = Number(actualCount) || 0;
    const theftAlert = actual < expected;
    setResult({ expected, actual, missing: Math.max(0, expected - actual), theftAlert });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{t.stockAudit}</Text>

      <TextInput
        style={styles.input}
        keyboardType="numeric"
        placeholder={t.actualCount}
        value={actualCount}
        onChangeText={setActualCount}
      />

      <TouchableOpacity style={styles.btn} onPress={runAudit}>
        <Text style={styles.btnText}>{t.verifyCount}</Text>
      </TouchableOpacity>

      {result && (
        <View style={[styles.banner, result.theftAlert ? styles.alertBad : styles.alertGood]}>
          <Text style={styles.bannerTitle}>
            {result.theftAlert ? t.possibleTheft : t.stockOk}
          </Text>
          <Text style={styles.bannerMeta}>
            Expected: {result.expected} · Actual: {result.actual} · Missing: {result.missing}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  heading: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  input: { height: 48, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  btn: { marginTop: 12, height: 48, borderRadius: 12, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  banner: { marginTop: 14, padding: 12, borderRadius: 12, borderWidth: 1 },
  alertBad: { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' },
  alertGood: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerTitle: { fontWeight: '700', fontSize: 14, color: '#0F172A' },
  bannerMeta: { fontSize: 12, color: '#334155', marginTop: 4 },
});
