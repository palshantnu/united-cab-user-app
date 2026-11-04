import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, PanResponder, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const ACCENT = '#4A7C59';
const ACCENT_LIGHT = '#D3E6DA';
const FACE = '#E6E6E6';

const CARD_WIDTH = Math.min(width - 48, 340);
const DIAL = CARD_WIDTH - 80;
const RADIUS = DIAL / 2;
const NUMBER_RADIUS = RADIUS - 30;
const SELECTOR = 44;

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const pad = (n) => String(n).padStart(2, '0');

// Material-style clock time picker, rendered as an overlay so it looks the same on Android and iOS.
// Render it inside the parent Modal's root view.
const ClockTimePicker = ({ visible, value, onCancel, onConfirm }) => {
    const [mode, setMode] = useState('hour');
    const [hour, setHour] = useState(12);
    const [minute, setMinute] = useState(0);
    const [period, setPeriod] = useState('am');

    // PanResponder is created once, so it reads the current mode from a ref
    const modeRef = useRef(mode);
    modeRef.current = mode;

    useEffect(() => {
        if (!visible) return;
        const d = value || new Date();
        const h = d.getHours();
        setHour(h % 12 || 12);
        setMinute(d.getMinutes());
        setPeriod(h >= 12 ? 'pm' : 'am');
        setMode('hour');
    }, [visible, value]);

    const pickFromTouch = (x, y) => {
        let angle = (Math.atan2(x - RADIUS, RADIUS - y) * 180) / Math.PI;
        if (angle < 0) angle += 360;

        if (modeRef.current === 'hour') {
            setHour(Math.round(angle / 30) % 12 || 12);
        } else {
            setMinute(Math.round(angle / 6) % 60);
        }
    };

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponder: () => true,
                onMoveShouldSetPanResponder: () => true,
                onPanResponderGrant: (e) => pickFromTouch(e.nativeEvent.locationX, e.nativeEvent.locationY),
                onPanResponderMove: (e) => pickFromTouch(e.nativeEvent.locationX, e.nativeEvent.locationY),
                onPanResponderRelease: () => {
                    if (modeRef.current === 'hour') setMode('minute');
                },
            }),
        []
    );

    if (!visible) return null;

    const handleOk = () => {
        const result = new Date(value || new Date());
        result.setHours((hour % 12) + (period === 'pm' ? 12 : 0), minute, 0, 0);
        onConfirm(result);
    };

    const selectedAngle = mode === 'hour' ? (hour % 12) * 30 : minute * 6;
    const rad = (selectedAngle * Math.PI) / 180;
    const selectorLeft = RADIUS + NUMBER_RADIUS * Math.sin(rad) - SELECTOR / 2;
    const selectorTop = RADIUS - NUMBER_RADIUS * Math.cos(rad) - SELECTOR / 2;

    const labels = mode === 'hour' ? HOURS : MINUTES;
    const isSelected = (n) => (mode === 'hour' ? n === hour : n === minute);

    return (
        <View style={styles.overlay}>
            <View style={styles.card}>
                <Text style={styles.title}>SELECT TIME</Text>

                <View style={styles.header}>
                    <TouchableOpacity
                        style={[styles.timeBox, mode === 'hour' && styles.timeBoxActive]}
                        onPress={() => setMode('hour')}
                    >
                        <Text style={[styles.timeText, mode === 'hour' && styles.timeTextActive]}>{pad(hour)}</Text>
                    </TouchableOpacity>
                    <Text style={styles.colon}>:</Text>
                    <TouchableOpacity
                        style={[styles.timeBox, mode === 'minute' && styles.timeBoxActive]}
                        onPress={() => setMode('minute')}
                    >
                        <Text style={[styles.timeText, mode === 'minute' && styles.timeTextActive]}>{pad(minute)}</Text>
                    </TouchableOpacity>

                    <View style={styles.periodBox}>
                        {['am', 'pm'].map((p, i) => (
                            <TouchableOpacity
                                key={p}
                                style={[
                                    styles.periodItem,
                                    i === 0 && styles.periodDivider,
                                    period === p && styles.periodItemActive,
                                ]}
                                onPress={() => setPeriod(p)}
                            >
                                <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                                    {p === 'am' ? 'a.m.' : 'p.m.'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.dial} {...panResponder.panHandlers}>
                    {/* children ignore touches so locationX/Y stay relative to the dial */}
                    <View style={StyleSheet.absoluteFill} pointerEvents="none">
                        <View
                            style={[
                                styles.hand,
                                { transform: [{ rotate: `${selectedAngle - 90}deg` }] },
                            ]}
                        >
                            <View style={styles.handHalf} />
                            <View style={[styles.handHalf, { backgroundColor: ACCENT }]} />
                        </View>
                        <View style={styles.centerDot} />
                        <View style={[styles.selector, { left: selectorLeft, top: selectorTop }]} />

                        {labels.map((n, i) => {
                            const a = (i * 30 * Math.PI) / 180;
                            return (
                                <View
                                    key={n}
                                    style={[
                                        styles.number,
                                        {
                                            left: RADIUS + NUMBER_RADIUS * Math.sin(a) - SELECTOR / 2,
                                            top: RADIUS - NUMBER_RADIUS * Math.cos(a) - SELECTOR / 2,
                                        },
                                    ]}
                                >
                                    <Text style={[styles.numberText, isSelected(n) && styles.numberTextActive]}>
                                        {mode === 'hour' ? n : pad(n)}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionButton} onPress={onCancel}>
                        <Text style={styles.actionText}>CANCEL</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton} onPress={handleOk}>
                        <Text style={styles.actionText}>OK</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
        elevation: 10,
    },
    card: {
        width: CARD_WIDTH,
        backgroundColor: '#fff',
        borderRadius: 6,
        paddingTop: 20,
        paddingHorizontal: 20,
        paddingBottom: 8,
    },
    title: {
        fontSize: 12,
        letterSpacing: 2,
        color: '#555',
        marginBottom: 18,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 28,
    },
    timeBox: {
        flex: 1,
        height: 80,
        borderRadius: 6,
        backgroundColor: '#E8E8E8',
        justifyContent: 'center',
        alignItems: 'center',
    },
    timeBoxActive: {
        backgroundColor: ACCENT_LIGHT,
    },
    timeText: {
        fontSize: 52,
        color: '#222',
    },
    timeTextActive: {
        color: ACCENT,
    },
    colon: {
        fontSize: 52,
        color: '#222',
        marginHorizontal: 6,
    },
    periodBox: {
        width: 56,
        height: 80,
        marginLeft: 12,
        borderWidth: 1,
        borderColor: '#999',
        borderRadius: 6,
        overflow: 'hidden',
    },
    periodItem: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    periodDivider: {
        borderBottomWidth: 1,
        borderBottomColor: '#999',
    },
    periodItemActive: {
        backgroundColor: ACCENT_LIGHT,
    },
    periodText: {
        fontSize: 15,
        color: '#555',
    },
    periodTextActive: {
        color: ACCENT,
        fontWeight: '600',
    },
    dial: {
        width: DIAL,
        height: DIAL,
        borderRadius: RADIUS,
        backgroundColor: FACE,
        alignSelf: 'center',
    },
    hand: {
        position: 'absolute',
        left: RADIUS - NUMBER_RADIUS,
        top: RADIUS - 1,
        width: NUMBER_RADIUS * 2,
        height: 2,
        flexDirection: 'row',
    },
    handHalf: {
        flex: 1,
    },
    centerDot: {
        position: 'absolute',
        left: RADIUS - 4,
        top: RADIUS - 4,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: ACCENT,
    },
    selector: {
        position: 'absolute',
        width: SELECTOR,
        height: SELECTOR,
        borderRadius: SELECTOR / 2,
        backgroundColor: ACCENT,
    },
    number: {
        position: 'absolute',
        width: SELECTOR,
        height: SELECTOR,
        justifyContent: 'center',
        alignItems: 'center',
    },
    numberText: {
        fontSize: 16,
        color: '#222',
    },
    numberTextActive: {
        color: '#fff',
    },
    actions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 20,
    },
    actionButton: {
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    actionText: {
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: 1,
        color: ACCENT,
    },
});

export default ClockTimePicker;
