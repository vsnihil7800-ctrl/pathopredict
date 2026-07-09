import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { jsPDF } from 'jspdf';
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer
} from 'recharts';
import { 
  Search, Plus, X, Activity, Brain, ArrowRight, Loader2, Download, Info 
} from 'lucide-react';

interface Symptom {
  id: string;
  name: string;
}

interface PredictionItem {
  disease: string;
  probability: number;
}

interface XaiItem {
  symptom: string;
  contribution: number;
}

interface DiseaseDetails {
  id: string;
  name: string;
  description: string;
  precautions: string[];
  symptoms: { name: string }[];
}

export const Dashboard: React.FC = () => {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Clinical inputs
  const [age, setAge] = useState<number>(30);
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [severity, setSeverity] = useState<number>(5);
  const [duration, setDuration] = useState<number>(3);
  const [modelName, setModelName] = useState<string>('Random Forest');

  // Predictions output
  const [predictions, setPredictions] = useState<PredictionItem[]>([]);
  const [explanation, setExplanation] = useState<XaiItem[]>([]);
  const [usedModel, setUsedModel] = useState<string>('');

  // Selected disease details modal
  const [selectedDisease, setSelectedDisease] = useState<DiseaseDetails | null>(null);
  const [, setLoadingDetails] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  const [loadingSymptoms, setLoadingSymptoms] = useState(true);
  const [loadingPrediction, setLoadingPrediction] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch symptom list for autocomplete
  useEffect(() => {
    const fetchSymptoms = async () => {
      try {
        const response = await api.get('/api/predictions/symptoms');
        setSymptoms(response.data.symptoms);
      } catch (err) {
        console.error('Error fetching symptoms:', err);
        setError('Failed to load symptoms list.');
      } finally {
        setLoadingSymptoms(false);
      }
    };
    fetchSymptoms();
  }, []);

  const handleAddSymptom = (name: string) => {
    if (!selectedSymptoms.includes(name)) {
      setSelectedSymptoms([...selectedSymptoms, name]);
    }
    setSearchQuery('');
  };

  const handleRemoveSymptom = (name: string) => {
    setSelectedSymptoms(selectedSymptoms.filter((s) => s !== name));
  };

  const handlePredict = async () => {
    if (selectedSymptoms.length === 0) {
      setError('Please select at least one symptom');
      return;
    }

    setError(null);
    setLoadingPrediction(true);
    setPredictions([]);
    setExplanation([]);

    try {
      const response = await api.post('/api/predictions', { 
        symptoms: selectedSymptoms,
        age,
        gender,
        severity,
        duration,
        modelName
      });
      const pred = response.data.prediction;
      setPredictions(pred.results);
      setExplanation(pred.explanation || []);
      setUsedModel(pred.modelUsed);
    } catch (err: any) {
      console.error('Prediction error:', err);
      setError(err.response?.data?.error || 'Failed to generate diagnostic prediction.');
    } finally {
      setLoadingPrediction(false);
    }
  };

  const fetchDiseaseDetails = async (diseaseName: string) => {
    setLoadingDetails(true);
    try {
      const response = await api.get(`/api/predictions/diseases/${diseaseName}`);
      setSelectedDisease(response.data.disease);
      setShowDetailsModal(true);
    } catch (err: any) {
      console.error('Failed to load disease details:', err);
      setError('Could not fetch specific disease precaution details.');
    } finally {
      setLoadingDetails(false);
    }
  };

  // PDF report downloader
  const downloadPDFReport = () => {
    if (predictions.length === 0) return;

    const doc = new jsPDF();
    const topMatch = predictions[0];

    // Design layout styles
    doc.setFillColor(30, 64, 175); // Header Primary Blue
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('PathoPredict - Diagnostic Analysis', 15, 25);

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    
    // Patient Metadata info
    doc.text(`Generated Date: ${new Date().toLocaleString()}`, 140, 55);
    doc.setFont('helvetica', 'bold');
    doc.text('PATIENT PROFILE:', 15, 65);
    doc.setFont('helvetica', 'normal');
    doc.text(`Age: ${age} years`, 15, 73);
    doc.text(`Gender: ${gender}`, 15, 79);
    doc.text(`Severity Index: ${severity}/10`, 15, 85);
    doc.text(`Symptom Duration: ${duration} days`, 15, 91);
    doc.text(`ML Classifier Model: ${usedModel}`, 15, 97);

    // Selected Symptoms
    doc.setFont('helvetica', 'bold');
    doc.text('SELECTED SYMPTOMS:', 15, 110);
    doc.setFont('helvetica', 'normal');
    const symptomsText = selectedSymptoms.join(', ');
    const splitSymptoms = doc.splitTextToSize(symptomsText, 180);
    doc.text(splitSymptoms, 15, 118);

    // Predictions Outcome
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
    predictions.forEach((p, idx) => {
      doc.text(`${idx + 1}. ${p.disease} - ${Math.round(p.probability * 100)}% probability`, 20, startY + 33 + (idx * 6));
    });

    // XAI Explanation details
    if (explanation.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('SYMPTOM CONTRIBUTION FACTORS (XAI):', 15, startY + 70);
      doc.setFont('helvetica', 'normal');
      explanation.slice(0, 5).forEach((item, idx) => {
        doc.text(`- ${item.symptom}: ${item.contribution}% weighting contribution`, 20, startY + 78 + (idx * 6));
      });
    }

    // Disclaimer Notice Footer
    doc.setFontSize(8);
    doc.setTextColor(200, 50, 50);
    doc.setFont('helvetica', 'italic');
    const disclaimer = 'Disclaimer: This report is generated by an educational artificial intelligence model and is not a clinical diagnosis. Please seek medical advice from a certified health professional.';
    const splitDisclaimer = doc.splitTextToSize(disclaimer, 180);
    doc.text(splitDisclaimer, 15, 275);

    doc.save(`PathoPredict_Report_${Date.now()}.pdf`);
  };

  const filteredSymptoms = searchQuery.trim() === ''
    ? []
    : symptoms.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !selectedSymptoms.includes(s.name)
      );

  // Colors for Recharts Pie Chart
  const COLORS = ['#7c3aed', '#a78bfa', '#c084fc', '#e9d5ff', '#f3e8ff'];

  // Recharts Pie Chart Data format
  const pieData = predictions.map((p) => ({
    name: p.disease,
    value: p.probability * 100,
  }));

  return (
    <div className="max-w-7xl mx-auto space-y-10 py-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">AI Diagnostics Studio</h1>
        <p className="text-muted-foreground">Select symptoms, provide patient metadata parameters, and run advanced classifiers (Random Forest, Decision Tree, Naive Bayes, SVM) with real-time explainable feature mappings.</p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Parameters Forms & Symptoms Autocomplete */}
        <div className="lg:col-span-6 space-y-6">
          <div className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-6">
            <h2 className="text-xl font-bold flex items-center space-x-2 border-b border-border pb-4">
              <Activity className="h-5 w-5 text-primary" />
              <span>Diagnostic Parameters</span>
            </h2>

            {/* Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Patient Age</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(parseInt(e.target.value) || 30)}
                  className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Gender Orientation</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Symptom Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 3)}
                  className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Classifier Engine</label>
                <select
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                >
                  <option value="Random Forest">Random Forest</option>
                  <option value="Decision Tree">Decision Tree</option>
                  <option value="SVM">SVM (Linear)</option>
                  <option value="Naive Bayes">Naive Bayes</option>
                </select>
              </div>
            </div>

            {/* Severity slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-baseline">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Symptom Severity Index</label>
                <span className="text-sm font-extrabold text-primary">{severity}/10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={severity}
                onChange={(e) => setSeverity(parseInt(e.target.value))}
                className="w-full accent-primary bg-secondary h-2 rounded-lg cursor-pointer"
              />
            </div>

            {/* Search symptoms autocomplete */}
            <div className="space-y-2 border-t border-border pt-4">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Add Symptoms</label>
              <div className="relative">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                    <Search className="h-5 w-5" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={loadingSymptoms ? 'Loading symptoms list...' : 'Search symptoms (fever, body aches, wheezing)...'}
                    disabled={loadingSymptoms}
                    className="w-full pl-11 pr-4 py-3 rounded-2xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                  />
                </div>

                {filteredSymptoms.length > 0 && (
                  <div className="absolute z-10 w-full mt-2 rounded-2xl bg-popover border border-border shadow-lg max-h-60 overflow-y-auto p-1.5">
                    {filteredSymptoms.map((symptom) => (
                      <button
                        key={symptom.id}
                        onClick={() => handleAddSymptom(symptom.name)}
                        className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-accent hover:text-accent-foreground text-sm flex items-center justify-between transition-colors duration-150"
                      >
                        <span>{symptom.name}</span>
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Selected Tags list */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Selected Symptoms ({selectedSymptoms.length})</span>
              {selectedSymptoms.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground border-2 border-dashed border-border rounded-2xl bg-background/50">
                  Select at least one symptom to trigger classification.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedSymptoms.map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center space-x-1.5 pl-3.5 pr-2.5 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-semibold"
                    >
                      <span>{name}</span>
                      <button
                        onClick={() => handleRemoveSymptom(name)}
                        className="hover:bg-primary/20 p-0.5 rounded-lg text-primary transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Submit diagnostics */}
            <button
              onClick={handlePredict}
              disabled={selectedSymptoms.length === 0 || loadingPrediction}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-extrabold hover:opacity-90 shadow-md shadow-primary/20 flex items-center justify-center space-x-2 transition-all duration-200 disabled:opacity-50 disabled:shadow-none"
            >
              {loadingPrediction ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Computing Vector Classification...</span>
                </>
              ) : (
                <>
                  <span>Run ML Diagnostics</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Side: Prediction Report + Visual Analytics */}
        <div className="lg:col-span-6 space-y-6">
          <div className="p-6 rounded-3xl bg-card border border-border shadow-sm min-h-[500px] flex flex-col justify-between space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="text-xl font-bold flex items-center space-x-2">
                <Brain className="h-5 w-5 text-purple-500" />
                <span>Diagnostic Report Details</span>
              </h2>
              {predictions.length > 0 && (
                <button
                  onClick={downloadPDFReport}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl border border-border hover:bg-secondary text-xs font-bold transition-all"
                  title="Download PDF Report"
                >
                  <Download className="h-4 w-4" />
                  <span>Download PDF</span>
                </button>
              )}
            </div>

            {/* Empty state */}
            {!loadingPrediction && predictions.length === 0 && (
              <div className="flex-grow flex flex-col items-center justify-center text-center p-8 space-y-4">
                <div className="p-4 bg-muted/50 text-muted-foreground rounded-2xl">
                  <Brain className="h-10 w-10 opacity-30" />
                </div>
                <h3 className="text-lg font-bold">Diagnostics Awaiting Trigger</h3>
                <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                  Provide symptoms, adjust severity/duration metrics, select your model choice and press run.
                </p>
              </div>
            )}

            {/* Loading skeletons */}
            {loadingPrediction && (
              <div className="flex-grow space-y-6">
                <div className="h-40 bg-muted animate-pulse rounded-2xl"></div>
                <div className="space-y-3">
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className="h-4 bg-muted animate-pulse rounded w-full"></div>
                  ))}
                </div>
              </div>
            )}

            {/* Prediction Reports */}
            {!loadingPrediction && predictions.length > 0 && (
              <div className="flex-grow space-y-6">
                
                {/* Visual charting */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-secondary/20 p-4 rounded-3xl border border-border">
                  <div className="sm:col-span-5 h-44 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pieData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `${Math.round(value as number)}%`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="sm:col-span-7 space-y-2">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Top Match Probabilities</span>
                    {predictions.slice(0, 3).map((p, idx) => (
                      <div key={p.disease} className="flex items-center space-x-2 text-sm">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[idx] }}></span>
                        <button
                          onClick={() => fetchDiseaseDetails(p.disease)}
                          className="font-bold hover:text-primary hover:underline text-left flex items-center group"
                        >
                          <span>{p.disease}</span>
                          <Info className="h-3.5 w-3.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                        <span className="text-xs text-muted-foreground">({Math.round(p.probability * 100)}%)</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* XAI: Feature Contributions list */}
                {explanation.length > 0 && (
                  <div className="space-y-3.5">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Explainable AI (Symptom Contributors)</h4>
                      <p className="text-xs text-muted-foreground">Quantifies the influence weight of each selected symptom on the top match.</p>
                    </div>
                    
                    <div className="space-y-3 bg-secondary/15 p-4 rounded-3xl border border-border">
                      {explanation.map((item) => (
                        <div key={item.symptom} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span>{item.symptom}</span>
                            <span className="text-primary font-bold">{item.contribution}%</span>
                          </div>
                          <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary rounded-full" 
                              style={{ width: `${item.contribution}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {predictions.length > 0 && (
              <div className="p-3.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-600 dark:text-yellow-500 rounded-2xl text-xs font-semibold leading-relaxed">
                Caution: Machine learning metrics are decision support estimators. Click on individual disease names above to view medical precaution summaries.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Disease Precaution details Modal */}
      {showDetailsModal && selectedDisease && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg p-6 rounded-3xl bg-card border border-border shadow-2xl relative space-y-6 animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowDetailsModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider px-2 py-1 rounded bg-primary/10 border border-primary/20">Medical Index Sheet</span>
              <h2 className="text-2xl font-bold tracking-tight">{selectedDisease.name}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{selectedDisease.description}</p>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Clinical Care Precautions:</h3>
              <ul className="space-y-2 text-sm">
                {selectedDisease.precautions.map((prec, i) => (
                  <li key={i} className="flex items-start space-x-2 text-foreground font-medium">
                    <span className="text-green-500 font-bold mr-1">✓</span>
                    <span>{prec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Correlated System Symptoms:</h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedDisease.symptoms.map((s) => (
                  <span key={s.name} className="px-2.5 py-0.5 rounded-lg bg-secondary text-xs text-muted-foreground border border-border">
                    {s.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-4 text-center">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-6 py-2 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-95 transition-opacity"
              >
                Close Sheet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
