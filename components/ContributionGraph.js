import React, { useMemo, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { useTheme as useThemeCtx } from '../utils/ThemeContext';

const DAYS_IN_WEEK = 7;

/**
 * Contribution heatmap graph.
 * @param {Object} props
 * @param {Object} props.data - { "2026-03-20": 0.72, ... } values 0-1
 * @param {number} [props.totalItems=9]
 * @param {boolean} [props.compact=false] - compact mode shows 30 days, hides legend
 * @param {Object} [props.theme] - optional theme override
 */
export default function ContributionGraph({ data = {}, totalItems = 9, compact = false, theme: themeProp }) {
  const ctx = useThemeCtx();
  const theme = themeProp || ctx.theme;

  const DAYS_TO_SHOW = compact ? 166 : 150;

  const [selectedDate, setSelectedDate] = useState(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, []);

  const formatModalDate = (dString) => {
    const [y, m, d] = dString.split('-');
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const weeks = useMemo(() => {
    const grid = [];
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - (DAYS_TO_SHOW - 1));

    let currentWeek = [];
    const startDayOfWeek = start.getDay();

    for (let i = 0; i < startDayOfWeek; i++) {
      currentWeek.push(null);
    }

    let current = new Date(start);
    for (let i = 0; i < DAYS_TO_SHOW; i++) {
      const y = current.getFullYear();
      const m = String(current.getMonth() + 1).padStart(2, '0');
      const d = String(current.getDate()).padStart(2, '0');
      const dateKey = `${y}-${m}-${d}`;

      currentWeek.push(dateKey);

      if (currentWeek.length === DAYS_IN_WEEK) {
        grid.push(currentWeek);
        currentWeek = [];
      }
      current.setDate(current.getDate() + 1);
    }

    if (currentWeek.length > 0) {
      while (currentWeek.length < DAYS_IN_WEEK) {
        currentWeek.push(null);
      }
      grid.push(currentWeek);
    }

    return grid;
  }, [DAYS_TO_SHOW]);

  const getColor = (value) => {
    if (value === undefined || value === 0) return theme.heatEmpty;
    if (value <= 0.3) return theme.heatLow;
    if (value <= 0.6) return theme.heatMid;
    return theme.heatHigh;
  };

  const squareSize = compact ? 10 : 12;
  const gap = compact ? 3 : 4;
  const borderR = compact ? 2.5 : 3.5;

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        {/* ── Y-Axis Labels ── */}
        {!compact && (
          <View style={styles.yAxis}>
            <Text style={[styles.dayLabel, { opacity: 0, color: theme.textSecondary }]}>S</Text>
            <Text style={[styles.dayLabel, { color: theme.textSecondary }]}>Mon</Text>
            <Text style={[styles.dayLabel, { opacity: 0, color: theme.textSecondary }]}>T</Text>
            <Text style={[styles.dayLabel, { color: theme.textSecondary }]}>Wed</Text>
            <Text style={[styles.dayLabel, { opacity: 0, color: theme.textSecondary }]}>T</Text>
            <Text style={[styles.dayLabel, { color: theme.textSecondary }]}>Fri</Text>
            <Text style={[styles.dayLabel, { opacity: 0, color: theme.textSecondary }]}>S</Text>
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.grid, { gap }]}
          ref={ref => { setTimeout(() => ref?.scrollToEnd({ animated: false }), 0) }}
        >
          {weeks.map((week, wIndex) => (
            <View key={wIndex} style={[styles.weekColumn, { gap }]}>
              {week.map((dateKey, dIndex) => {
                if (!dateKey) {
                  return <View key={dIndex} style={[styles.square, { width: squareSize, height: squareSize, borderRadius: borderR }, styles.emptySquare]} />;
                }
                const val = data[dateKey] || 0;
                return (
                  <TouchableOpacity
                    key={dIndex}
                    activeOpacity={0.7}
                    onPress={() => !compact && setSelectedDate({ date: dateKey, val })}
                  >
                    <View style={[styles.square, { width: squareSize, height: squareSize, borderRadius: borderR, backgroundColor: getColor(val) }]} />
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </Animated.View>

      {/* ── Legend (full mode only) ── */}
      {!compact && (
        <Animated.View style={[styles.legendRow, { opacity: fadeAnim }]}>
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Less</Text>
          <View style={[styles.square, { backgroundColor: theme.heatEmpty, width: 10, height: 10, borderRadius: 2.5 }]} />
          <View style={[styles.square, { backgroundColor: theme.heatLow, width: 10, height: 10, borderRadius: 2.5 }]} />
          <View style={[styles.square, { backgroundColor: theme.heatMid, width: 10, height: 10, borderRadius: 2.5 }]} />
          <View style={[styles.square, { backgroundColor: theme.heatHigh, width: 10, height: 10, borderRadius: 2.5 }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>More</Text>
        </Animated.View>
      )}

      {/* ── Tooltip Modal (full mode only) ── */}
      {!compact && (
        <Modal visible={!!selectedDate} transparent animationType="fade" onRequestClose={() => setSelectedDate(null)}>
          <TouchableWithoutFeedback onPress={() => setSelectedDate(null)}>
            <View style={[styles.modalOverlay, { backgroundColor: theme.modalOverlay }]}>
              <TouchableWithoutFeedback>
                <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
                  {selectedDate && (
                    <>
                      <Text style={[styles.modalDate, { color: theme.textSecondary }]}>{formatModalDate(selectedDate.date)}</Text>
                      <Text style={[styles.modalPercent, { color: theme.textBody }]}>{Math.round(selectedDate.val * 100)}% Completed</Text>
                      <Text style={[styles.modalItems, { color: theme.success }]}>
                        {Math.round(selectedDate.val * totalItems)} of {totalItems} items logged
                      </Text>
                    </>
                  )}
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  container: {
    flexDirection: 'row',
  },
  yAxis: {
    justifyContent: 'flex-start',
    marginRight: 8,
    paddingTop: 2,
  },
  dayLabel: {
    fontSize: 10,
    fontWeight: '500',
    height: 12,
    marginBottom: 4,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  grid: {
    flexDirection: 'row',
    paddingRight: 10,
  },
  weekColumn: {
    flexDirection: 'column',
  },
  square: {
    width: 12,
    height: 12,
    borderRadius: 3.5,
  },
  emptySquare: {
    backgroundColor: 'transparent',
  },

  /* Legend */
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 14,
    marginRight: 6,
  },
  legendText: {
    fontSize: 10,
    marginHorizontal: 3,
  },

  /* Modal Tooltip */
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    paddingVertical: 24,
    paddingHorizontal: 32,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 8,
    minWidth: 240,
  },
  modalDate: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalPercent: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  modalItems: {
    fontSize: 14,
    fontWeight: '700',
  },
});
