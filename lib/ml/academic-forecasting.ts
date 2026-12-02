import { linearRegression, linearRegressionLine, standardDeviation } from "simple-statistics";

export interface HistoricalTermPoint {
  termLabel: string;
  termIndex: number; // 0, 1, 2, ...
  averageScore: number;
}

export interface ForecastResult {
  modelKey: string;
  version: string;
  algorithm: string;
  historical: HistoricalTermPoint[];
  predictions: Array<{
    termLabel: string;
    predictedScore: number;
    lowerBound95: number;
    upperBound95: number;
  }>;
  evaluation: {
    mae: number;
    rmse: number;
    mape: number;
    rSquared: number;
    slopePerTerm: number;
    baselineMae: number;
    improvementOverBaselinePct: number;
    trainSize: number;
    testSize: number;
  };
  generatedAt: string;
}

/**
 * Evaluates and forecasts academic score trends using Ordinary Least Squares (OLS)
 * Linear Regression compared against a naive persistence baseline.
 * Uses a 2-point holdout backtest when >= 5 historical periods exist so MAE & RMSE capture
 * multi-step error variance accurately.
 */
export function forecastAcademicTrend(
  series: HistoricalTermPoint[],
  horizonTerms: number = 2,
  futureLabels: string[] = ["Sem 2 24/25 (Proyeksi)", "Sem 1 25/26 (Proyeksi)"]
): ForecastResult {
  if (!Array.isArray(series) || series.length < 3) {
    throw new Error("Minimal 3 periode historis diperlukan untuk evaluasi dan peramalan.");
  }

  for (const pt of series) {
    if (!Number.isFinite(pt.termIndex) || !Number.isFinite(pt.averageScore)) {
      throw new Error("Data deret waktu mengandung nilai numerik tidak valid.");
    }
  }

  const boundedHorizon = Math.max(1, Math.min(6, Math.floor(horizonTerms)));

  // Out-of-sample holdout split (2 test points when n >= 5, else 1 point)
  const testSize = series.length >= 5 ? 2 : 1;
  const trainSet = series.slice(0, series.length - testSize);
  const testSet = series.slice(series.length - testSize);

  const trainPairs: [number, number][] = trainSet.map((p) => [p.termIndex, p.averageScore]);
  const reg = linearRegression(trainPairs);
  const regLine = linearRegressionLine(reg);

  const lastTrainVal = trainSet[trainSet.length - 1].averageScore;
  let sumAbsErr = 0;
  let sumSqErr = 0;
  let sumPctErr = 0;
  let sumBaselineAbsErr = 0;

  for (const tp of testSet) {
    const pred = regLine(tp.termIndex);
    const absErr = Math.abs(tp.averageScore - pred);
    sumAbsErr += absErr;
    sumSqErr += Math.pow(tp.averageScore - pred, 2);
    sumPctErr += tp.averageScore !== 0 ? (absErr / tp.averageScore) * 100 : 0;
    sumBaselineAbsErr += Math.abs(tp.averageScore - lastTrainVal);
  }

  const mae = sumAbsErr / testSet.length;
  const rmse = Math.sqrt(sumSqErr / testSet.length);
  const mape = sumPctErr / testSet.length;
  const baselineMae = sumBaselineAbsErr / testSet.length;
  const improvementPct =
    baselineMae > 0 ? ((baselineMae - mae) / baselineMae) * 100 : 0;

  // Refit OLS on full series for future horizon forecast & R^2
  const fullPairs: [number, number][] = series.map((p) => [p.termIndex, p.averageScore]);
  const fullReg = linearRegression(fullPairs);
  const fullLine = linearRegressionLine(fullReg);

  const meanY = series.reduce((s, p) => s + p.averageScore, 0) / series.length;
  const ssTot = series.reduce((s, p) => s + Math.pow(p.averageScore - meanY, 2), 0);
  const residuals = series.map((p) => p.averageScore - fullLine(p.termIndex));
  const ssRes = residuals.reduce((s, r) => s + r * r, 0);
  const rSquared = ssTot > 0 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 1;

  const residStd = residuals.length > 1 ? standardDeviation(residuals) : 1.0;
  const margin95 = 1.96 * Math.max(residStd, 0.8);

  const lastIdx = series[series.length - 1].termIndex;
  const predictions = Array.from({ length: boundedHorizon }, (_, i) => {
    const idx = lastIdx + i + 1;
    const rawPred = Math.min(100, Math.max(0, fullLine(idx)));
    const widener = 1 + i * 0.25;
    return {
      termLabel: futureLabels[i] || `Periode +${i + 1}`,
      predictedScore: parseFloat(rawPred.toFixed(2)),
      lowerBound95: parseFloat(Math.max(0, rawPred - margin95 * widener).toFixed(2)),
      upperBound95: parseFloat(Math.min(100, rawPred + margin95 * widener).toFixed(2)),
    };
  });

  return {
    modelKey: "academic_trend_forecast",
    version: "v1.3.0",
    algorithm: "Linear Regression (OLS) + Multi-Step Holdout Backtest",
    historical: series,
    predictions,
    evaluation: {
      mae: parseFloat(mae.toFixed(3)),
      rmse: parseFloat(rmse.toFixed(3)),
      mape: parseFloat(mape.toFixed(2)),
      rSquared: parseFloat(rSquared.toFixed(4)),
      slopePerTerm: parseFloat(fullReg.m.toFixed(3)),
      baselineMae: parseFloat(baselineMae.toFixed(3)),
      improvementOverBaselinePct: parseFloat(improvementPct.toFixed(1)),
      trainSize: trainSet.length,
      testSize: testSet.length,
    },
    generatedAt: new Date().toISOString(),
  };
}
