import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { jsPDF } from 'jspdf';
import { 
  Calendar, Activity, ListFilter, RefreshCw, Download, FileSpreadsheet, User, Clock, AlertTriangle 
} from 'lucide-react';

interface PredictionItem {
  disease: string;
  probability: number;
}

interface XaiItem {
  symptom: string;
  contribution: number;
}

interface PredictionHistoryRecord {
  id: string;
  symptoms: string[];
  age: number;
  gender: string;
  severity: number;
  duration: number;
  results: PredictionItem[];
  explanation: XaiItem[];
  modelUsed: string;
  createdAt: string;
}

export const History: React.FC = () => {
  const [history, setHistory] = useState<PredictionHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/api/predictions');
      setHistory(response.data.predictions);
    } catch (err) {
      console.error('Error fetching history:', err);
      setError('Failed to load prediction history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // CSV Exporter for full history
  const downloadCSVHistory = () => {
    if (history.length === 0) return;

    // Headers
    let csvContent = 'Date,Age,Gender,Severity Index,Duration (Days),Model Used,Queried Symptoms,Top Predicted Diagnosis,Confidence\n';

    // Populate rows
    history.forEach((record) => {
      const date = new Date(record.createdAt).toLocaleString().replace(/,/g, '');
      const symptoms = record.symptoms.join('; ');
      const topMatch = record.results[0] ? record.results[0].disease : 'N/A';
      const topProb = record.results[0] ? `${Math.round(record.results[0].probability * 100)}%` : 'N/A';

      csvContent += `"${date}",${record.age},"${record.gender}",${record.severity},${record.duration},"${record.modelUsed}","${symptoms}","${topMatch}","${topProb}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `PathoPredict_Diagnostics_History_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // PDF Exporter for single record
  const downloadPDFReport = (record: PredictionHistoryRecord) => {
    const doc = new jsPDF();
    const topMatch = record.results[0];
    if (!topMatch) return;

    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('PathoPredict - Diagnostic Analysis', 15, 25);

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');

    doc.text(`Generated Date: ${new Date(record.createdAt).toLocaleString()}`, 140, 55);
    doc.setFont('helvetica', 'bold');
    doc.text('PATIENT PROFILE:', 15, 65);
    doc.setFont('helvetica', 'normal');
    doc.text(`Age: ${record.age} years`, 15, 73);
    doc.text(`Gender: ${record.gender}`, 15, 79);
    doc.text(`Severity Index: ${record.severity}/10`, 15, 85);
    doc.text(`Symptom Duration: ${record.duration} days`, 15, 91);
    doc.text(`ML Classifier Model: ${record.modelUsed}`, 15, 97);

    doc.setFont('helvetica', 'bold');
    doc.text('SELECTED SYMPTOMS:', 15, 110);
    doc.setFont('helvetica', 'normal');
    const symptomsText = record.symptoms.join(', ');
    const splitSymptoms = doc.splitTextToSize(symptomsText, 180);
    doc.text(splitSymptoms, 15, 118);

    let startY = 135;
    doc.setFont('helvetica', 'bold');
    doc.text('TOP PREDICTED CONDITION:', 15, startY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(30, 64, 175);
    doc.text(`${topMatch.disease} (${Math.round(topMatch.probability * 100)}% match)`, 15, startY + 8);

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(11);

    doc.setFont('helvetica', 'bold');
    doc.text('CLASSIFIER OUTCOMES:', 15, startY + 25);
    doc.setFont('helvetica', 'normal');
    record.results.forEach((p, idx) => {
      doc.text(`${idx + 1}. ${p.disease} - ${Math.round(p.probability * 100)}% probability`, 20, startY + 33 + (idx * 6));
    });

    if (record.explanation && record.explanation.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('SYMPTOM CONTRIBUTION FACTORS (XAI):', 15, startY + 70);
      doc.setFont('helvetica', 'normal');
      record.explanation.slice(0, 5).forEach((item, idx) => {
        doc.text(`- ${item.symptom}: ${item.contribution}% weighting contribution`, 20, startY + 78 + (idx * 6));
      });
    }

    doc.setFontSize(8);
    doc.setTextColor(200, 50, 50);
    doc.setFont('helvetica', 'italic');
    const disclaimer = 'Disclaimer: This report is generated by an educational artificial intelligence model and is not a clinical diagnosis. Please seek medical advice from a certified health professional.';
    const splitDisclaimer = doc.splitTextToSize(disclaimer, 180);
    doc.text(splitDisclaimer, 15, 275);

    doc.save(`PathoPredict_Report_Archive_${record.id}.pdf`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight">Diagnostic Logs</h1>
          <p className="text-muted-foreground">Review, search, and export details of all your previously generated diagnostic evaluations.</p>
        </div>
        <div className="flex items-center space-x-2.5">
          {history.length > 0 && (
            <button
              onClick={downloadCSVHistory}
              className="flex items-center space-x-1.5 px-4.5 py-2.5 rounded-xl border border-border hover:bg-secondary text-sm font-semibold transition-all"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
              <span>Export CSV History</span>
            </button>
          )}
          <button
            onClick={fetchHistory}
            disabled={loading}
            className="flex items-center space-x-1.5 px-4.5 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-sm font-semibold transition-all duration-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-6">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-4 animate-pulse">
              <div className="flex justify-between w-full">
                <div className="h-4 bg-muted rounded w-1/4"></div>
                <div className="h-4 bg-muted rounded w-1/6"></div>
              </div>
              <div className="h-3 bg-muted rounded w-2/3"></div>
              <div className="h-10 bg-muted rounded w-full"></div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && history.length === 0 && (
        <div className="py-16 text-center border-2 border-dashed border-border rounded-3xl bg-card/50 flex flex-col items-center justify-center space-y-4">
          <div className="p-4 bg-muted/65 text-muted-foreground rounded-2xl">
            <ListFilter className="h-10 w-10 opacity-40" />
          </div>
          <h3 className="text-lg font-bold">No Records Found</h3>
          <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
            Run symptom classification on the predictor dashboard to populate diagnostic history logs.
          </p>
        </div>
      )}

      {/* History Records */}
      {!loading && history.length > 0 && (
        <div className="space-y-6">
          {history.map((record) => (
            <div
              key={record.id}
              className="p-6 rounded-3xl bg-card border border-border shadow-sm hover:shadow-md transition-all duration-200 space-y-5"
            >
              {/* Header metadata */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3.5 gap-2">
                <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                  <span className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>{formatDate(record.createdAt)}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <User className="h-4 w-4 text-purple-500" />
                    <span>{record.age}y / {record.gender}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <span>Dur: {record.duration}d</span>
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-lg bg-secondary border border-border text-muted-foreground">
                    Model: {record.modelUsed}
                  </span>
                  <button
                    onClick={() => downloadPDFReport(record)}
                    className="p-1.5 rounded-lg border border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                    title="Download PDF"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Symptoms queried list */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center space-x-1.5">
                  <Activity className="h-3.5 w-3.5" />
                  <span>Symptom Vector</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {record.symptoms.map((symptom) => (
                    <span
                      key={symptom}
                      className="px-2.5 py-1 rounded-lg bg-secondary text-foreground text-xs font-medium border border-border"
                    >
                      {symptom}
                    </span>
                  ))}
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-500 text-xs font-bold border border-amber-500/10">
                    Severity: {record.severity}/10
                  </span>
                </div>
              </div>

              {/* Top Diagnoses outcome layout */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Top Classifications Output
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {record.results.slice(0, 3).map((item, index) => {
                    const percentage = Math.round(item.probability * 100);
                    return (
                      <div
                        key={item.disease}
                        className={`p-3 rounded-2xl flex items-center justify-between border ${
                          index === 0
                            ? 'bg-primary/5 border-primary/20 text-primary'
                            : 'bg-background border-border'
                        }`}
                      >
                        <span className="text-xs font-bold flex items-center">
                          {index === 0 && <span className="mr-1 text-xs font-black uppercase text-primary">★</span>}
                          {item.disease}
                        </span>
                        <span className="text-xs font-extrabold">{percentage}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* XAI list inside History card */}
              {record.explanation && record.explanation.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center space-x-1">
                    <AlertTriangle className="h-3.5 w-3.5 text-purple-500" />
                    <span>Explainable AI (Top Symptom Contributions)</span>
                  </span>
                  <div className="flex flex-wrap gap-2 p-3 bg-secondary/20 rounded-2xl border border-border">
                    {record.explanation.slice(0, 4).map((item) => (
                      <span key={item.symptom} className="text-xs font-medium text-muted-foreground">
                        {item.symptom}: <strong className="text-foreground">{item.contribution}%</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
