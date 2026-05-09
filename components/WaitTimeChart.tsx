import { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  LayoutChangeEvent,
} from "react-native";
import Svg, {
  Path,
  Line,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
  Rect,
} from "react-native-svg";
import { useTranslation } from "react-i18next";
import type { HourlyPrediction, BestTimeSuggestion } from "@/lib/shared/types";
import {
  getCurrentHourInTimezone,
  formatHourInTimezone,
} from "@/lib/shared/timezone";
import { colors } from "@/theme/colors";

interface WaitTimeChartProps {
  recentHistory: {
    observedAt: string;
    laneTypeId: number;
    waitMinutes: number | null;
  }[];
  predictions: HourlyPrediction[];
  bestTime: BestTimeSuggestion | null;
  laneTypeId?: number;
  timezone: string;
}

interface ChartPoint {
  x: number;
  label: string;
  actual: number | null;
  predicted: number | null;
  p25: number | null;
  p75: number | null;
  confidence?: string;
}

const CHART_HEIGHT = 180;
const PADDING = { top: 20, right: 12, bottom: 28, left: 36 };

function formatHour(hour: number): string {
  if (hour === 0) return "12a";
  if (hour < 12) return `${hour}a`;
  if (hour === 12) return "12p";
  return `${hour - 12}p`;
}

function formatHourLong(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

function buildPath(
  points: { x: number; y: number }[],
  smooth: boolean = true
): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  if (!smooth || points.length === 2) {
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x} ${points[i].y}`;
    }
    return d;
  }

  const n = points.length;
  const deltas: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    deltas.push(dx);
    slopes.push(dx === 0 ? 0 : dy / dx);
  }

  // Monotone tangents: average of adjacent slopes, zero at sign changes
  const tangents: number[] = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    const dx = deltas[i] / 3;
    const cp1x = points[i].x + dx;
    const cp1y = points[i].y + tangents[i] * dx;
    const cp2x = points[i + 1].x - dx;
    const cp2y = points[i + 1].y - tangents[i + 1] * dx;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i + 1].x} ${points[i + 1].y}`;
  }
  return d;
}

export default function WaitTimeChart({
  recentHistory,
  predictions,
  bestTime,
  laneTypeId,
  timezone,
}: WaitTimeChartProps) {
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const currentHour = getCurrentHourInTimezone(timezone);
  const now = Date.now();
  const sixHoursAgo = now - 6 * 60 * 60 * 1000;

  const chartData = useMemo(() => {
    const actualPoints: ChartPoint[] = recentHistory
      .filter((d) => {
        if (d.waitMinutes === null) return false;
        if (new Date(d.observedAt).getTime() < sixHoursAgo) return false;
        if (laneTypeId !== undefined && d.laneTypeId !== laneTypeId)
          return false;
        return true;
      })
      .reverse()
      .map((d) => {
        const ts = new Date(d.observedAt).getTime();
        const h = new Date(ts).getHours();
        return {
          x: ts,
          label: formatHour(h),
          actual: d.waitMinutes!,
          predicted: null,
          p25: null,
          p75: null,
        };
      });

    const today = new Date();
    const hasActual = actualPoints.length > 0;
    const predictionPoints: ChartPoint[] = predictions
      .map((h) => {
        const d = new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate(),
          h.hour,
          0,
          0
        );
        return {
          x: d.getTime(),
          label: formatHour(h.hour),
          actual: null,
          predicted: h.predictedWait,
          p25: h.p25Wait,
          p75: h.p75Wait,
          confidence: h.confidence,
        };
      })
      // When we have actual data, the bridge anchors the forecast at "now".
      // Drop predictions whose timestamp is at or before "now" so the dashed
      // line never goes backwards from the bridge to a same-hour:00 point.
      // Without actual data, keep the current hour so the chart isn't empty.
      .filter((p) => (hasActual ? p.x > now : p.x >= now - 60 * 60 * 1000))
      .sort((a, b) => a.x - b.x);

    const bridge: ChartPoint[] = [];
    if (hasActual && predictionPoints.length > 0) {
      const lastActual = actualPoints[actualPoints.length - 1];
      bridge.push({
        x: now,
        label: t("chart.now"),
        actual: lastActual.actual,
        predicted: lastActual.actual,
        p25: null,
        p75: null,
      });
    }

    return [...actualPoints, ...bridge, ...predictionPoints];
  }, [recentHistory, predictions, laneTypeId, now, sixHoursAgo, t]);

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  if (chartData.length < 2) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{t("chart.notEnoughData")}</Text>
      </View>
    );
  }

  const chartWidth = width - PADDING.left - PADDING.right;
  const chartHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;

  const allWaits = chartData.map((p) => p.actual ?? p.predicted ?? 0);
  const minWait = Math.min(...allWaits);
  const maxWait = Math.max(...allWaits);
  const yPad = Math.max(2, (maxWait - minWait) * 0.15);
  const yMin = Math.max(0, Math.floor(minWait - yPad));
  const yMax = Math.ceil(maxWait + yPad);
  const yRange = yMax - yMin || 1;

  const xMin = chartData[0].x;
  const xMax = chartData[chartData.length - 1].x;
  const xRange = xMax - xMin || 1;

  function toSvgX(val: number): number {
    return PADDING.left + ((val - xMin) / xRange) * chartWidth;
  }
  function toSvgY(val: number): number {
    return PADDING.top + (1 - (val - yMin) / yRange) * chartHeight;
  }

  const actualSvgPoints = chartData
    .filter((p) => p.actual !== null)
    .map((p) => ({ x: toSvgX(p.x), y: toSvgY(p.actual!) }));

  const predictedSvgPoints = chartData
    .filter((p) => p.predicted !== null)
    .map((p) => ({ x: toSvgX(p.x), y: toSvgY(p.predicted!) }));

  const actualPath = buildPath(actualSvgPoints);
  const predictedPath = buildPath(predictedSvgPoints);

  const bottomY = PADDING.top + chartHeight;
  const actualAreaPath =
    actualPath && actualSvgPoints.length >= 2
      ? `${actualPath} L ${actualSvgPoints[actualSvgPoints.length - 1].x} ${bottomY} L ${actualSvgPoints[0].x} ${bottomY} Z`
      : "";
  const predictedAreaPath =
    predictedPath && predictedSvgPoints.length >= 2
      ? `${predictedPath} L ${predictedSvgPoints[predictedSvgPoints.length - 1].x} ${bottomY} L ${predictedSvgPoints[0].x} ${bottomY} Z`
      : "";

  const nowX = toSvgX(now);
  const hasNowLine =
    chartData.some((p) => p.actual !== null) &&
    chartData.some((p) => p.predicted !== null && p.actual === null);

  const bestHourX =
    bestTime?.bestHour != null && bestTime.bestHour > currentHour
      ? toSvgX(
          new Date(
            new Date().getFullYear(),
            new Date().getMonth(),
            new Date().getDate(),
            bestTime.bestHour,
            0,
            0
          ).getTime()
        )
      : null;

  const xTimeTicks: { x: number; label: string }[] = (() => {
    const totalHours = (xMax - xMin) / 3600000;
    let hourStep = 1;
    if (totalHours > 18) hourStep = 4;
    else if (totalHours > 12) hourStep = 3;
    else if (totalHours > 6) hourStep = 2;

    const startDate = new Date(xMin);
    const firstHour = new Date(startDate);
    firstHour.setMinutes(0, 0, 0);
    if (firstHour.getTime() < xMin)
      firstHour.setHours(firstHour.getHours() + 1);
    const h0 = firstHour.getHours();
    const aligned = Math.ceil(h0 / hourStep) * hourStep;
    firstHour.setHours(aligned);

    const result: { x: number; label: string }[] = [];
    let t = firstHour.getTime();
    while (t <= xMax) {
      const hr = new Date(t).getHours();
      result.push({ x: t, label: formatHour(hr) });
      t += hourStep * 3600000;
    }
    return result;
  })();

  const yTickCount = 4;
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) =>
    Math.round(yMin + (yRange * i) / yTickCount)
  );

  const selected = selectedIndex !== null ? chartData[selectedIndex] : null;

  const handlePress = (idx: number) => {
    setSelectedIndex(selectedIndex === idx ? null : idx);
  };

  // Build a localized best-time message from the structured data so we don't
  // depend on the API's English-only `message` field.
  const bestMessage = (() => {
    if (!bestTime || bestTime.bestHour == null || bestTime.bestWait == null) {
      return null;
    }
    const current = bestTime.currentWait ?? bestTime.bestWait;
    // Negative savings means NOW is already better than the best forecast
    if (current <= bestTime.bestWait) return t("chart.bestNow");
    const savings = current - bestTime.bestWait;
    if (savings < 5) return t("chart.bestStable");
    if (bestTime.bestHour <= currentHour) return t("chart.bestNow");
    return t("chart.bestLater", {
      time: formatHourLong(bestTime.bestHour),
      wait: Math.round(bestTime.bestWait),
      savings: Math.round(savings),
      current: Math.round(current),
    });
  })();

  return (
    <View>
      {bestMessage && (
        <View style={styles.bestTimeCard}>
          <Text style={styles.bestTimeText}>{bestMessage}</Text>
          {bestTime?.confidence === "low" && (
            <Text style={styles.bestTimeLow}>
              {t("chart.lowConfidenceNote")}
            </Text>
          )}
        </View>
      )}

      <View onLayout={onLayout} style={styles.chartContainer}>
        {width > 0 && (
          <Svg width={width} height={CHART_HEIGHT}>
            <Defs>
              <LinearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#60A5FA" stopOpacity={0.2} />
                <Stop offset="100%" stopColor="#60A5FA" stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id="predictGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#94A3B8" stopOpacity={0.1} />
                <Stop offset="100%" stopColor="#94A3B8" stopOpacity={0} />
              </LinearGradient>
            </Defs>

            {/* Grid lines */}
            {yTicks.map((val) => (
              <Line
                key={`grid-${val}`}
                x1={PADDING.left}
                y1={toSvgY(val)}
                x2={width - PADDING.right}
                y2={toSvgY(val)}
                stroke="rgba(255,255,255,0.04)"
                strokeWidth={1}
              />
            ))}

            {/* Y-axis labels */}
            {yTicks.map((val) => (
              <SvgText
                key={`ylbl-${val}`}
                x={PADDING.left - 6}
                y={toSvgY(val) + 3}
                fill="#475569"
                fontSize={9}
                textAnchor="end"
              >
                {val}m
              </SvgText>
            ))}

            {/* X-axis labels */}
            {xTimeTicks.map((tick) => (
              <SvgText
                key={`xlbl-${tick.x}`}
                x={toSvgX(tick.x)}
                y={CHART_HEIGHT - 4}
                fill="#475569"
                fontSize={9}
                textAnchor="middle"
              >
                {tick.label}
              </SvgText>
            ))}

            {/* Area fills */}
            {actualAreaPath ? (
              <Path d={actualAreaPath} fill="url(#actualGrad)" />
            ) : null}
            {predictedAreaPath ? (
              <Path d={predictedAreaPath} fill="url(#predictGrad)" />
            ) : null}

            {/* Actual line */}
            {actualPath ? (
              <Path
                d={actualPath}
                stroke="#60A5FA"
                strokeWidth={2}
                fill="none"
              />
            ) : null}

            {/* Predicted line (dashed) */}
            {predictedPath ? (
              <Path
                d={predictedPath}
                stroke="#94A3B8"
                strokeWidth={1.5}
                strokeDasharray="4,3"
                fill="none"
              />
            ) : null}

            {/* "Now" reference line */}
            {hasNowLine && (
              <>
                <Line
                  x1={nowX}
                  y1={PADDING.top}
                  x2={nowX}
                  y2={bottomY}
                  stroke="rgba(255,255,255,0.15)"
                  strokeWidth={1}
                  strokeDasharray="3,3"
                />
                <SvgText
                  x={nowX}
                  y={PADDING.top - 4}
                  fill="#64748B"
                  fontSize={9}
                  textAnchor="middle"
                >
                  {t("chart.now")}
                </SvgText>
              </>
            )}

            {/* Best time line */}
            {bestHourX !== null && (
              <Line
                x1={bestHourX}
                y1={PADDING.top}
                x2={bestHourX}
                y2={bottomY}
                stroke="#34D399"
                strokeWidth={1}
                strokeDasharray="3,3"
                strokeOpacity={0.5}
              />
            )}

            {/* Touch targets */}
            {chartData.map((pt, i) => {
              const px = toSvgX(pt.x);
              const val = pt.actual ?? pt.predicted;
              if (val === null) return null;
              const py = toSvgY(val);
              return (
                <Circle
                  key={i}
                  cx={px}
                  cy={py}
                  r={selectedIndex === i ? 4 : 0}
                  fill={pt.actual !== null ? "#60A5FA" : "#E2E8F0"}
                  onPress={() => handlePress(i)}
                />
              );
            })}

            {/* Invisible touch areas for easier selection */}
            {chartData.map((pt, i) => {
              const px = toSvgX(pt.x);
              return (
                <Rect
                  key={`touch-${i}`}
                  x={px - 12}
                  y={PADDING.top}
                  width={24}
                  height={chartHeight}
                  fill="transparent"
                  onPress={() => handlePress(i)}
                />
              );
            })}
          </Svg>
        )}

        {/* Tooltip */}
        {selected && (
          <View
            style={[
              styles.tooltip,
              {
                left: Math.min(
                  width - 140,
                  Math.max(8, toSvgX(selected.x) - 70)
                ),
              },
            ]}
          >
            <Text style={styles.tooltipTitle}>
              {selected.label}: {selected.actual === null ? "~" : ""}
              {Math.round(selected.actual ?? selected.predicted ?? 0)} min
            </Text>
            {selected.actual === null &&
              selected.p25 !== null &&
              selected.p75 !== null && (
                <Text style={styles.tooltipRange}>
                  {t("chart.range", {
                    min: selected.p25,
                    max: selected.p75,
                  })}
                </Text>
              )}
            <Text style={styles.tooltipType}>
              {selected.actual !== null
                ? t("chart.actual")
                : t("chart.forecast")}
              {selected.actual === null &&
                selected.confidence &&
                ` · ${
                  selected.confidence === "high"
                    ? t("chart.reliable")
                    : selected.confidence === "medium"
                      ? t("chart.moderate")
                      : t("chart.limitedData")
                }`}
            </Text>
          </View>
        )}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: "#60A5FA" }]} />
          <Text style={styles.legendText}>{t("chart.actual")}</Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendLine,
              {
                backgroundColor: "#94A3B8",
                borderStyle: "dashed",
              },
            ]}
          />
          <Text style={styles.legendText}>{t("chart.forecastLegend")}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartContainer: {
    height: CHART_HEIGHT,
    position: "relative",
  },
  emptyContainer: {
    height: CHART_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.slate[600],
  },
  bestTimeCard: {
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: colors.border,
  },
  bestTimeText: {
    fontFamily: "DMSans-Regular",
    fontSize: 13,
    color: colors.slate[300],
  },
  bestTimeLow: {
    fontFamily: "DMSans-Regular",
    fontSize: 11,
    color: colors.slate[600],
    marginTop: 4,
  },
  tooltip: {
    position: "absolute",
    top: 0,
    backgroundColor: colors.navy[800],
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 120,
  },
  tooltipTitle: {
    fontFamily: "SpaceGrotesk-SemiBold",
    fontSize: 12,
    color: colors.white,
  },
  tooltipRange: {
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.slate[400],
    marginTop: 2,
  },
  tooltipType: {
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.slate[600],
    marginTop: 2,
  },
  legend: {
    flexDirection: "row",
    gap: 12,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendLine: {
    width: 12,
    height: 2,
    borderRadius: 1,
  },
  legendText: {
    fontFamily: "DMSans-Regular",
    fontSize: 10,
    color: colors.slate[600],
  },
});
