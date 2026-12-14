import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

export default function FinanceScreen({ language, expenses, onAddExpense }) {
  const isSw = language === 'sw';
  const [type, setType] = useState('rent');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');

  const handleSave = () => {
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    onAddExpense({
      id: `exp-${Date.now()}`,
      type,
      isPersonalDrawing: type === 'personal_drawing',
      description: desc || type,
      amount: amt,
      date: new Date().toISOString().split('T')[0],
    });
    setAmount('');
    setDesc('');
  };

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>
        {isSw ? 'Fomu ya Matumizi & Fedha Binafsi' : 'Expense & Personal Drawing Form'}
      </Text>

      <View style={styles.rowWrap}>
        {['rent', 'transport', 'utilities', 'personal_drawing'].map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.btn, type === cat && styles.btnActive]}
            onPress={() => setType(cat)}
          >
            <Text style={type === cat ? styles.btnTextActive : styles.btnText}>
              {cat === 'personal_drawing' ? (isSw ? 'Binafsi' : 'Personal') : cat.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={styles.input}
        keyboardType="numeric"
        placeholder={isSw ? 'Kiasi (TZS)' : 'Amount (TZS)'}
        value={amount}
        onChangeText={setAmount}
      />
      <TextInput
        style={styles.input}
        placeholder={isSw ? 'Maelezo' : 'Description'}
        value={desc}
        onChangeText={setDesc}
      />

      <TouchableOpacity style={styles.submit} onPress={handleSave}>
        <Text style={styles.submitText}>{isSw ? 'Hifadhi Matumizi' : 'Save Expense'}</Text>
      </TouchableOpacity>

      <View style={styles.list}>
        {expenses.slice(0, 5).map((e) => (
          <View key={e.id} style={styles.row}>
            <Text style={styles.rowText}>{e.description}</Text>
            <Text style={styles.rowAmt}>-{e.amount.toLocaleString()} TZS</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', gap: 10 },
  heading: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1' },
  btnActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  btnText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  btnTextActive: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  input: { height: 46, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 12, paddingHorizontal: 12 },
  submit: { height: 48, borderRadius: 12, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#FFFFFF', fontWeight: '700' },
  list: { marginTop: 8, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  rowText: { fontSize: 13, color: '#1E293B' },
  rowAmt: { fontSize: 13, fontWeight: '700', color: '#BE123C' },
});
