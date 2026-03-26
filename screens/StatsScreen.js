import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart } from 'react-native-chart-kit';
import ContributionGraph from '../components/ContributionGraph';
import { useTheme } from '../utils/ThemeContext';
import {
  getCompletionBatch,
  getLastNDateKeys,
} from '../storage/dietStorage';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_WIDTH = SCREEN_WIDTH - 40;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatShortDate(dateKey) {
  const [yyyy, mm, dd] = dateKey.split('-');
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDayName(dateKey) {
  const [yyyy, mm, dd] = dateKey.split('-');
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

// ── StatsScreen ───────────────────────────────────────────────────────────────
export default function StatsScreen() {
  const { theme } = useTheme();
  const [data, setData] = useState([]);           // 7-day [{date, percent}] oldest→newest
  const [heatData, setHeatData] = useState({});    // 90-day { dateKey: 0-1 }
  const [totalActive, setTotalActive] = useState(0);
  const [heatBestStreak, setHeatBestStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  // Reload data when screen is focused (reflects changes made on Home tab)
  const loadData = useCallback(async () => {
    const last7 = getLastNDateKeys(7).reverse();
    const last150 = getLastNDateKeys(150);

    // Single batch read for all needed dates
    const allDates = [...new Set([...last7, ...last150])];
    const batch = await getCompletionBatch(allDates);

    // 7-day line chart data
    setData(last7.map(date => ({ date, percent: batch[date] || 0 })));

    // 90-day heatmap data
    const heatMap = {};
    let activeCount = 0;

    // Streak calculation on chronological order
    const chronological = [...last150].reverse();
    let currentS = 0;
    let maxS = 0;
    chronological.forEach(dateKey => {
      const p = batch[dateKey] || 0;
      if (p >= 80) {
        currentS++;
        if (currentS > maxS) maxS = currentS;
      } else {
        currentS = 0;
      }
    });

    last150.forEach(dateKey => {
      const p = batch[dateKey] || 0;
      heatMap[dateKey] = p / 100;
      if (p > 0) activeCount++;
    });

    setHeatData(heatMap);
    setTotalActive(activeCount);
    setHeatBestStreak(maxS);
    setLoading(false);
  }, []);

  // Refresh data when this screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // ── Memoized computed stats ──
  const { percents, hasData, bestPercent, worstPercent, avgPercent, bestDay, worstDay, chartLabels, chartData } = useMemo(() => {
    const percents = data.map(d => d.percent);
    const hasData = percents.some(p => p > 0);
    const bestPercent = hasData ? Math.max(...percents) : 0;
    const worstPercent = hasData ? Math.min(...percents) : 0;
    const avgPercent = hasData
      ? Math.round(percents.reduce((s, p) => s + p, 0) / percents.length)
      : 0;
    const bestDay = hasData ? data[percents.indexOf(bestPercent)]?.date : null;
    const worstDay = hasData ? data[percents.indexOf(worstPercent)]?.date : null;
    const chartLabels = data.map(d => formatDayName(d.date));
    const chartData = percents.map(p => (p === 0 ? 0 : p));

    return { percents, hasData, bestPercent, worstPercent, avgPercent, bestDay, worstDay, chartLabels, chartData };
  }, [data]);

  if (loading) {
    return (
      <SafeAreaView style={[s.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={s.loadingWrap}>
          <Text style={[s.loadingText, { color: theme.textSecondary }]}>Loading stats…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.safeArea, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {/* ── Header ── */}
        <View style={s.header}>
          <Text style={[s.title, { color: theme.textPrimary }]}>Statistics</Text>
          <Text style={[s.subtitle, { color: theme.textSecondary }]}>Activity & History</Text>
        </View>

        {/* ── 90-Day Contribution Graph ── */}
        <Text style={[s.sectionTitle, { color: theme.textBody }]}>Consistency Map</Text>
        <View style={[s.heatCard, { backgroundColor: theme.card }]}>
          <ContributionGraph data={heatData} compact={false} theme={theme} />
        </View>

        {/* ── 90-Day Stats ── */}
        <View style={s.statsRow}>
          <View style={[s.statCard, { backgroundColor: theme.card, borderTopColor: theme.warning, borderTopWidth: 3 }]}>
            <Text style={s.statIcon}>🔥</Text>
            <Text style={[s.statValue, { color: theme.textBody }]}>{heatBestStreak}</Text>
            <Text style={[s.statLabel, { color: theme.textSecondary }]}>Best Streak</Text>
            <Text style={[s.statDate, { color: theme.textTertiary }]}>days</Text>
          </View>

          <View style={[s.statCard, { backgroundColor: theme.card, borderTopColor: theme.purple, borderTopWidth: 3 }]}>
            <Text style={s.statIcon}>📅</Text>
            <Text style={[s.statValue, { color: theme.textBody }]}>{totalActive}</Text>
            <Text style={[s.statLabel, { color: theme.textSecondary }]}>Active Days</Text>
            <Text style={[s.statDate, { color: theme.textTertiary }]}>out of 150</Text>
          </View>
        </View>

        {/* ── Line Chart ── */}
        <View style={[s.chartCard, { backgroundColor: theme.card }]}>
          <Text style={[s.chartTitle, { color: theme.textSecondary }]}>Daily Completion</Text>

          {hasData ? (
            <LineChart
              data={{
                labels: chartLabels,
                datasets: [{ data: chartData }],
              }}
              width={CHART_WIDTH - 32}
              height={200}
              yAxisSuffix="%"
              yAxisInterval={1}
              fromZero
              chartConfig={{
                backgroundColor: theme.chartBg,
                backgroundGradientFrom: theme.chartBg,
                backgroundGradientTo: theme.chartBg,
                decimalPlaces: 0,
                color: (opacity = 1) => {
                  if (theme.mode === 'dark') return `rgba(100, 181, 246, ${opacity})`;
                  return `rgba(94, 155, 255, ${opacity})`;
                },
                labelColor: () => theme.textSecondary,
                style: { borderRadius: 12 },
                propsForDots: {
                  r: '5',
                  strokeWidth: '2',
                  stroke: theme.accent,
                },
                propsForBackgroundLines: {
                  stroke: theme.chartLine,
                  strokeDasharray: '',
                },
              }}
              bezier
              style={s.chart}
            />
          ) : (
            <View style={s.emptyChart}>
              <Text style={s.emptyIcon}>📊</Text>
              <Text style={[s.emptyText, { color: theme.textBody }]}>No data yet.</Text>
              <Text style={[s.emptySubText, { color: theme.textSecondary }]}>Start logging meals on the Home screen.</Text>
            </View>
          )}
        </View>

        {/* ── Summary Stats ── */}
        <Text style={[s.sectionTitle, { color: theme.textBody }]}>This Week</Text>
        <View style={s.statsRow}>
          <View style={[s.statCard, { backgroundColor: theme.card, borderTopWidth: 3, borderTopColor: theme.success }]}>
            <Text style={s.statIcon}>🏆</Text>
            <Text style={[s.statValue, { color: theme.textBody }]}>{bestPercent}%</Text>
            <Text style={[s.statLabel, { color: theme.textSecondary }]}>Best Day</Text>
            {bestDay && (
              <Text style={[s.statDate, { color: theme.textTertiary }]}>{formatShortDate(bestDay)}</Text>
            )}
          </View>

          <View style={[s.statCard, { backgroundColor: theme.card, borderTopWidth: 3, borderTopColor: theme.accent }]}>
            <Text style={s.statIcon}>📈</Text>
            <Text style={[s.statValue, { color: theme.textBody }]}>{avgPercent}%</Text>
            <Text style={[s.statLabel, { color: theme.textSecondary }]}>Average</Text>
            <Text style={[s.statDate, { color: theme.textTertiary }]}>7-day avg</Text>
          </View>

          <View style={[s.statCard, { backgroundColor: theme.card, borderTopWidth: 3, borderTopColor: theme.danger }]}>
            <Text style={s.statIcon}>📉</Text>
            <Text style={[s.statValue, { color: theme.textBody }]}>{worstPercent}%</Text>
            <Text style={[s.statLabel, { color: theme.textSecondary }]}>Worst Day</Text>
            {worstDay && (
              <Text style={[s.statDate, { color: theme.textTertiary }]}>{formatShortDate(worstDay)}</Text>
            )}
          </View>
        </View>

        {/* ── Daily Breakdown ── */}
        <Text style={[s.sectionTitle, { color: theme.textBody }]}>Day by Day</Text>
        {[...data].reverse().map((item) => (
          <View key={item.date} style={[s.dayRow, { backgroundColor: theme.card }]}>
            <View style={s.dayLeft}>
              <Text style={[s.dayName, { color: theme.textBody }]}>{formatDayName(item.date)}</Text>
              <Text style={[s.dayDate, { color: theme.textSecondary }]}>{formatShortDate(item.date)}</Text>
            </View>
            <View style={s.dayBarWrap}>
              <View style={[s.dayBarTrack, { backgroundColor: theme.dayBarTrack }]}>
                <View
                  style={[
                    s.dayBarFill,
                    { width: `${item.percent}%`, backgroundColor: theme.accent },
                    item.percent === 100 && { backgroundColor: theme.success },
                    item.percent === 0 && s.dayBarEmpty,
                  ]}
                />
              </View>
            </View>
            <Text style={[
              s.dayPercent,
              { color: theme.textSecondary },
              item.percent === 100 && { color: theme.success },
            ]}>
              {item.percent}%
            </Text>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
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
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 15,
    marginTop: 4,
    fontWeight: '500',
  },

  /* Chart Card */
  chartCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  chart: {
    borderRadius: 12,
    marginLeft: -8,
  },
  emptyChart: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubText: {
    fontSize: 13,
    textAlign: 'center',
  },

  /* Section */
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 12,
  },
  
  /* Heatmap Card */
  heatCard: {
    borderRadius: 24,
    padding: 18,
    paddingBottom: 22,
    marginBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },

  /* Summary Stat Cards */
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  statIcon: {
    fontSize: 20,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 2,
  },
  statDate: {
    fontSize: 10,
  },

  /* Day Breakdown */
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  dayLeft: {
    width: 44,
  },
  dayName: {
    fontSize: 13,
    fontWeight: '600',
  },
  dayDate: {
    fontSize: 10,
    marginTop: 1,
  },
  dayBarWrap: {
    flex: 1,
    marginHorizontal: 12,
  },
  dayBarTrack: {
    height: 7,
    borderRadius: 99,
    overflow: 'hidden',
  },
  dayBarFill: {
    height: '100%',
    borderRadius: 99,
    minWidth: 4,
  },
  dayBarEmpty: {
    minWidth: 0,
  },
  dayPercent: {
    width: 36,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
});
