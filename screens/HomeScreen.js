import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../utils/ThemeContext';
import ContributionGraph from '../components/ContributionGraph';
import MiniLineChart from '../components/MiniLineChart';
import {
  getDailyData,
  saveDailyData,
  getTodayKey,
  getLastNDateKeys,
  getCompletionBatch,
  getWeeklyConsistency,
  getCurrentStreak,
  calculateCompletion,
} from '../storage/dietStorage';

const TODAY_KEY = getTodayKey();

const TODAY_LABEL = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

const FOOD_ITEMS = [
  { id: '1', name: "Whole Eggs", target: 6, unit: "units", type: 'quantity' },
  { id: '2', name: "Soya Chunks", target: 50, unit: "g", type: 'toggle' },
  { id: '3', name: "Milk", target: 280, unit: "ml", type: 'toggle' },
  { id: '4', name: "Peanut Butter", target: 32, unit: "g", type: 'toggle' },
  { id: '5', name: "Bananas", target: 4, unit: "units", type: 'quantity' },
  { id: '6', name: "Roti", target: 8, unit: "units", type: 'quantity' },
  { id: '7', name: "Rice", target: 300, unit: "g", type: 'toggle' },
  { id: '8', name: "Ghee", target: 26, unit: "g", type: 'toggle' },
  { id: '9', name: "Sabzi", target: 1, unit: "bowl", type: 'toggle' }
];

const CATEGORIZED_FOODS = [
  { title: 'Protein', data: [FOOD_ITEMS[0], FOOD_ITEMS[1], FOOD_ITEMS[2]] },
  { title: 'Carbs', data: [FOOD_ITEMS[4], FOOD_ITEMS[5], FOOD_ITEMS[6]] },
  { title: 'Fats', data: [FOOD_ITEMS[3], FOOD_ITEMS[7]] },
  { title: 'Others', data: [FOOD_ITEMS[8]] },
];

// ── Checkbox ──────────────────────────────────────────────────────────────────
function AnimatedCheckbox({ checked, onPress, theme }) {
  const scale = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const bgAnim = useRef(new Animated.Value(checked ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: checked ? 1 : 0, useNativeDriver: false, damping: 12, stiffness: 200 }),
      Animated.timing(bgAnim, { toValue: checked ? 1 : 0, duration: 200, useNativeDriver: false }),
    ]).start();
  }, [checked]);

  const backgroundColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.checkboxUncheckedBg, theme.accent],
  });
  const borderColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.checkboxUncheckedBorder, theme.accent],
  });

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <Animated.View style={[st.checkbox, { borderColor, backgroundColor }]}>
        <Animated.Text style={[st.checkmark, { transform: [{ scale }] }]}>✓</Animated.Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

// ── Quantity Picker ───────────────────────────────────────────────────────────
function QuantityPicker({ value, target, onUpdate, theme }) {
  const scalePlus = useRef(new Animated.Value(1)).current;
  const scaleMinus = useRef(new Animated.Value(1)).current;

  const animate = (ref) => {
    Animated.sequence([
      Animated.timing(ref, { toValue: 1.2, duration: 100, useNativeDriver: false }),
      Animated.spring(ref, { toValue: 1, friction: 3, useNativeDriver: false })
    ]).start();
  };

  return (
    <View style={[st.pickerContainer, { backgroundColor: theme.pickerBg }]}>
      <TouchableOpacity
        onPress={() => { animate(scaleMinus); onUpdate(Math.max(0, value - 1)); }}
        activeOpacity={0.7}
        disabled={value <= 0}
      >
        <Animated.View style={[
          st.pickerBtn,
          { backgroundColor: theme.pickerBtnBg },
          value <= 0 && st.pickerBtnDisabled,
          { transform: [{ scale: scaleMinus }] }
        ]}>
          <Text style={[st.pickerBtnText, { color: theme.accent }]}>−</Text>
        </Animated.View>
      </TouchableOpacity>

      <View style={st.pickerValueWrap}>
        <Text style={[st.pickerValueText, { color: theme.textBody }]}>{value}</Text>
        <Text style={[st.pickerTargetText, { color: theme.textSecondary }]}>/ {target}</Text>
      </View>

      <TouchableOpacity
        onPress={() => { animate(scalePlus); onUpdate(Math.min(target, value + 1)); }}
        activeOpacity={0.7}
        disabled={value >= target}
      >
        <Animated.View style={[
          st.pickerBtn,
          { backgroundColor: theme.pickerBtnBg },
          value >= target && st.pickerBtnDisabled,
          { transform: [{ scale: scalePlus }] }
        ]}>
          <Text style={[st.pickerBtnText, { color: theme.accent }]}>+</Text>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

// ── Food Item Row ─────────────────────────────────────────────────────────────
function FoodItemRow({ item, consumed, onUpdate, theme }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isDone = consumed >= item.target;

  return (
    <Animated.View style={[
      st.foodCard,
      { backgroundColor: theme.card },
      isDone && { backgroundColor: theme.cardDone, borderColor: theme.cardDoneBorder },
      { transform: [{ scale: scaleAnim }] }
    ]}>
      <View style={st.foodInfo}>
        <Text style={[st.foodName, { color: theme.textBody }, isDone && { color: theme.textSecondary }]}>
          {item.name}
        </Text>
        <Text style={[st.foodUnit, { color: theme.textUnit }]}>
          {item.type === 'quantity' ? item.unit : `${item.target} ${item.unit}`}
        </Text>
      </View>

      {item.type === 'quantity' ? (
        <QuantityPicker
          value={consumed}
          target={item.target}
          onUpdate={onUpdate}
          theme={theme}
        />
      ) : (
        <AnimatedCheckbox
          checked={isDone}
          onPress={() => onUpdate(isDone ? 0 : item.target)}
          theme={theme}
        />
      )}
    </Animated.View>
  );
}

// ── HomeScreen ────────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { theme, isDark, toggleTheme, pref } = useTheme();
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [weeklyConsistency, setWeeklyConsistency] = useState(0);
  const [streak, setStreak] = useState(0);
  const [heatData, setHeatData] = useState({});
  const [lineData, setLineData] = useState([]);

  const progressAnim = useRef(new Animated.Value(0)).current;

  // ── Weighted progress (memoized) ──
  const progressPercent = useMemo(
    () => calculateCompletion(counts, FOOD_ITEMS),
    [counts]
  );
  const completedCount = useMemo(
    () => FOOD_ITEMS.filter(item => (counts[item.name] || 0) >= item.target).length,
    [counts]
  );
  const allDone = progressPercent === 100;

  // ── Load data on mount ──
  useEffect(() => {
    (async () => {
      const [dailyResult, weekly, currentStreak] = await Promise.all([
        getDailyData(TODAY_KEY),
        getWeeklyConsistency(),
        getCurrentStreak(),
      ]);

      const validCounts = (dailyResult.items && typeof dailyResult.items === 'object')
        ? dailyResult.items
        : {};
      setCounts(validCounts);
      setWeeklyConsistency(weekly);
      setStreak(currentStreak);

      // Load graph data
      const last166Keys = getLastNDateKeys(166);
      const last7Keys = getLastNDateKeys(7).reverse(); // oldest first
      const batch = await getCompletionBatch([...new Set([...last166Keys, ...last7Keys])]);

      // Heatmap: 0-1 values
      const heat = {};
      last166Keys.forEach(d => { heat[d] = (batch[d] || 0) / 100; });
      setHeatData(heat);

      // Line chart: [{date, percent}]
      setLineData(last7Keys.map(d => ({ date: d, percent: batch[d] || 0 })));

      setLoading(false);
    })();
  }, []);

  // ── Animate progress bar ──
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPercent / 100,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [progressPercent]);

  // ── Update + persist ──
  const updateItem = useCallback((name, val) => {
    setCounts((prev) => {
      const next = { ...prev, [name]: val };
      const completion = calculateCompletion(next, FOOD_ITEMS);
      saveDailyData(TODAY_KEY, next, completion).then(() => {
        getWeeklyConsistency().then(setWeeklyConsistency);
        getCurrentStreak().then(setStreak);
      });

      // Update line data for today
      setLineData(prev => prev.map(d =>
        d.date === TODAY_KEY ? { ...d, percent: completion } : d
      ));
      // Update heat data for today
      setHeatData(prev => ({ ...prev, [TODAY_KEY]: completion / 100 }));

      return next;
    });
  }, []);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const themeIcon = pref === 'system' ? 'smartphone' : pref === 'dark' ? 'moon' : 'sun';

  if (loading) {
    return (
      <SafeAreaView style={[st.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={st.loadingWrap}>
          <Text style={[st.loadingText, { color: theme.textSecondary }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[st.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scroll}
      >
        {/* ── Header ── */}
        <View style={st.headerRow}>
          <View>
            <Text style={[st.date, { color: theme.textSecondary }]}>{TODAY_LABEL}</Text>
            {streak > 0 && (
              <View style={[st.streakBadge, { backgroundColor: theme.streakBg, borderColor: theme.streakBorder }]}>
                <Text style={[st.streakText, { color: theme.streakText }]}>🔥 {streak} Day Streak</Text>
              </View>
            )}
          </View>
          <TouchableOpacity
            activeOpacity={0.6}
            style={[st.themeBtn, { backgroundColor: theme.card }]}
            onPress={toggleTheme}
          >
            <Feather name={themeIcon} size={16} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* ── Title ── */}
        <Text style={[st.title, { color: theme.textPrimary }]}>Daily Nutrition</Text>
        <Text style={[st.subtitle, { color: theme.textSecondary }]}>Track your food consistency</Text>

        {/* ── Weekly Consistency ── */}
        <View style={[st.consistencyRow, { backgroundColor: theme.card }]}>
          <Text style={[st.consistencyLabel, { color: theme.textSecondary }]}>📅 Weekly Consistency</Text>
          <Text style={[
            st.consistencyValue,
            { color: theme.textSecondary },
            weeklyConsistency >= 80 && { color: theme.success },
            weeklyConsistency >= 50 && weeklyConsistency < 80 && { color: theme.warning },
          ]}>
            {weeklyConsistency}%
          </Text>
        </View>

        {/* ── Progress Card ── */}
        <View style={[st.card, { backgroundColor: theme.card }]}>
          <View style={st.progressHeader}>
            <Text style={[st.progressLabel, { color: theme.textSecondary }]}>Today's Progress</Text>
            <Text style={[st.progressValue, { color: theme.accent }, allDone && { color: theme.success }]}>
              {progressPercent}%
            </Text>
          </View>

          <View style={[st.progressTrack, { backgroundColor: theme.progressTrack }]}>
            <Animated.View
              style={[
                st.progressFill,
                { width: progressWidth, backgroundColor: theme.accent },
                allDone && { backgroundColor: theme.success },
              ]}
            />
          </View>

          <View style={st.progressFooter}>
            <Text style={[st.progressSub, { color: theme.textTertiary }]}>
              {completedCount} of {FOOD_ITEMS.length} items completed
            </Text>
            {allDone && <Text style={[st.doneTag, { color: theme.success }]}>🎉 All done!</Text>}
          </View>
        </View>

        {/* ── Activity Preview ── */}
        <View style={[st.card, { backgroundColor: theme.card, marginBottom: 16 }]}>
          <Text style={[st.miniSectionLabel, { color: theme.textSecondary }]}>Last 166 Days</Text>
          <ContributionGraph data={heatData} compact={true} theme={theme} />
        </View>

        <View style={[st.card, { backgroundColor: theme.card }]}>
          <Text style={[st.miniSectionLabel, { color: theme.textSecondary }]}>7-Day Trend</Text>
          <MiniLineChart data={lineData} />
        </View>

        {/* ── Food Items ── */}
        {CATEGORIZED_FOODS.map((section) => (
          <View key={section.title}>
            <Text style={[st.sectionTitle, { color: theme.textSecondary }]}>{section.title}</Text>
            {section.data.map((item) => (
              <FoodItemRow
                key={item.id}
                item={item}
                consumed={counts[item.name] || 0}
                onUpdate={(val) => updateItem(item.name, val)}
                theme={theme}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 100,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
  },

  /* Header */
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  date: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  streakBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  streakText: {
    fontSize: 11,
    fontWeight: '600',
  },
  themeBtn: {
    padding: 10,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },

  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 15,
    marginTop: 4,
    marginBottom: 24,
    fontWeight: '500',
  },

  /* Weekly Consistency */
  consistencyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  consistencyLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  consistencyValue: {
    fontSize: 16,
    fontWeight: '800',
  },

  /* Card */
  card: {
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
    marginBottom: 32,
  },

  /* Mini Section */
  miniSectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },

  /* Progress */
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressSub: {
    fontSize: 12,
  },
  doneTag: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Section */
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 10,
    marginLeft: 4,
  },

  /* Food Card */
  foodCard: {
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  foodUnit: {
    fontSize: 12,
    fontWeight: '500',
  },

  /* Quantity Picker */
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 4,
  },
  pickerBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  pickerBtnDisabled: {
    backgroundColor: 'transparent',
    elevation: 0,
    shadowOpacity: 0,
  },
  pickerBtnText: {
    fontSize: 18,
    fontWeight: '600',
  },
  pickerValueWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 12,
    minWidth: 60,
    justifyContent: 'center',
  },
  pickerValueText: {
    fontSize: 16,
    fontWeight: '800',
  },
  pickerTargetText: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '600',
  },

  /* Checkbox */
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
