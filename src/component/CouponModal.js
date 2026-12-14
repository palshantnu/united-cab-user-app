import React, { useEffect, useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, Modal, FlatList, ActivityIndicator, StyleSheet,
} from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { Color } from '../theme';
import { postData } from '../API';

// Lists coupons for the rider and applies one to the current fare.
// onApplied receives the /coupons/apply response: { coupon, discount, final_fare, message }
const CouponModal = ({ visible, userId, fare, onClose, onApplied }) => {
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(false);
    const [code, setCode] = useState('');
    const [applyingCode, setApplyingCode] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!visible) return;
        setCode('');
        setError('');
        setLoading(true);
        postData('coupons/available', { user_id: userId, fare })
            .then(res => setCoupons(res?.success ? res.coupons : []))
            .finally(() => setLoading(false));
    }, [visible, userId, fare]);

    const apply = async (couponCode) => {
        const trimmed = couponCode.trim();
        if (!trimmed) return;
        setError('');
        setApplyingCode(trimmed.toUpperCase());
        const res = await postData('coupons/apply', { user_id: userId, code: trimmed, fare });
        setApplyingCode(null);
        if (res?.success) {
            onApplied(res);
        } else {
            setError(res?.message || 'Could not apply coupon');
        }
    };

    const renderCoupon = ({ item }) => (
        <View style={[styles.card, !item.eligible && styles.cardLocked]}>
            <View style={styles.cardTop}>
                <View style={styles.codeBadge}>
                    <FontAwesome name={item.eligible ? 'tag' : 'lock'} size={13} color="#7a5b00" />
                    <Text style={styles.codeText}>{item.code}</Text>
                </View>
                {item.eligible ? (
                    <TouchableOpacity onPress={() => apply(item.code)} disabled={!!applyingCode}>
                        {applyingCode === item.code
                            ? <ActivityIndicator size="small" color={Color.apptheme} />
                            : <Text style={styles.applyText}>APPLY</Text>}
                    </TouchableOpacity>
                ) : null}
            </View>
            <Text style={styles.cardTitle}>{item.title}</Text>
            {item.description ? <Text style={styles.cardDesc}>{item.description}</Text> : null}
            <Text style={[styles.cardHint, item.eligible ? styles.saveHint : styles.lockedHint]}>
                {item.eligible ? `You save £${Number(item.discount).toFixed(2)} on this ride` : item.message}
            </Text>
        </View>
    );

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
            <View style={styles.overlay}>
                <View style={styles.sheet}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Apply Coupon</Text>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <FontAwesome name="close" size={20} color="#555" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputRow}>
                        <TextInput
                            style={styles.input}
                            value={code}
                            onChangeText={text => { setCode(text); setError(''); }}
                            placeholder="Enter coupon code"
                            placeholderTextColor="#999"
                            autoCapitalize="characters"
                            autoCorrect={false}
                        />
                        <TouchableOpacity
                            style={[styles.inputButton, !code.trim() && styles.inputButtonDisabled]}
                            onPress={() => apply(code)}
                            disabled={!code.trim() || !!applyingCode}
                        >
                            {applyingCode && applyingCode === code.trim().toUpperCase()
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <Text style={styles.inputButtonText}>Apply</Text>}
                        </TouchableOpacity>
                    </View>
                    {error ? <Text style={styles.error}>{error}</Text> : null}

                    {loading ? (
                        <ActivityIndicator style={{ marginTop: 30 }} color={Color.apptheme} />
                    ) : (
                        <FlatList
                            data={coupons}
                            keyExtractor={item => String(item.id)}
                            renderItem={renderCoupon}
                            contentContainerStyle={{ paddingBottom: 30 }}
                            ListEmptyComponent={<Text style={styles.empty}>No coupons available right now</Text>}
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
};

export default CouponModal;

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 20,
        paddingTop: 18,
        maxHeight: '80%',
        minHeight: '50%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#111',
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 15,
        color: '#111',
    },
    inputButton: {
        marginLeft: 10,
        backgroundColor: Color.apptheme,
        borderRadius: 10,
        paddingVertical: 11,
        paddingHorizontal: 18,
        minWidth: 76,
        alignItems: 'center',
    },
    inputButtonDisabled: {
        opacity: 0.5,
    },
    inputButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
    error: {
        color: Color.error,
        fontSize: 13,
        marginTop: 6,
    },
    card: {
        borderWidth: 1,
        borderColor: '#f0e2a8',
        backgroundColor: '#fffbea',
        borderRadius: 12,
        padding: 14,
        marginTop: 14,
    },
    cardLocked: {
        borderColor: '#e5e5e5',
        backgroundColor: '#f7f7f7',
    },
    cardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    codeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fde9a6',
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    codeText: {
        marginLeft: 6,
        fontWeight: '700',
        color: '#7a5b00',
        letterSpacing: 1,
    },
    applyText: {
        color: Color.apptheme,
        fontWeight: '800',
        fontSize: 14,
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#222',
        marginTop: 10,
    },
    cardDesc: {
        fontSize: 13,
        color: '#666',
        marginTop: 4,
    },
    cardHint: {
        fontSize: 13,
        marginTop: 8,
        fontWeight: '600',
    },
    saveHint: {
        color: '#1f8a3b',
    },
    lockedHint: {
        color: '#888',
    },
    empty: {
        textAlign: 'center',
        color: '#888',
        marginTop: 30,
    },
});
