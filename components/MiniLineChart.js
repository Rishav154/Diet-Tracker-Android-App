import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useTheme } from '../utils/ThemeContext';

const SCREEN_WIDTH = Dimensions.get('window').width;

/**
 * Compact 7-day line chart for HomeScreen preview.
 * @param {{ data: Array<{date: string, percent: number}> }} props
 */
export default function MiniLineChart({ data = [] }) {
  const { theme } = useTheme();

  const chartWidth = SCREEN_WIDTH - 84; // card padding + outer padding

  const { labels, values, hasData } = useMemo(() => {
    const labels = data.map(d => {
      const [, , dd] = d.date.split('-');
      return dd; // just day number for compactness
    });
    const values = data.map(d => d.percent);
    return { labels, values, hasData: values.some(v => v > 0) };
  }, [data]);

  if (!hasData || data.length === 0) {
    return (
      <View style={s.emptyWrap}>
        <Text style={[s.emptyText, { color: theme.textTertiary }]}>No data yet</Text>
      </View>
    );
  }

  return (
    <View style={s.wrapper}>
      <LineChart
        data={{
          labels,
          datasets: [{ data: values }],
        }}
        width={chartWidth}
        height={120}
        yAxisSuffix="%"
        fromZero
        withVerticalLabels={true}
        withHorizontalLabels={false}
        withDots={true}
        withShadow={false}
        chartConfig={{
          backgroundColor: 'transparent',
          backgroundGradientFrom: theme.card,
          backgroundGradientTo: theme.card,
          decimalPlaces: 0,
          color: (opacity = 1) => {
            if (theme.mode === 'dark') return `rgba(100, 181, 246, ${opacity})`;
            return `rgba(94, 155, 255, ${opacity})`;
          },
          labelColor: () => theme.textTertiary,
          style: { borderRadius: 12 },
          propsForDots: {
            r: '3',
            strokeWidth: '1.5',
            stroke: theme.accent,
          },
          propsForBackgroundLines: {
            stroke: 'transparent',
          },
        }}
        bezier
        style={s.chart}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    marginTop: 4,
  },
  chart: {
    borderRadius: 12,
    marginLeft: -16,
  },
  emptyWrap: {
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
