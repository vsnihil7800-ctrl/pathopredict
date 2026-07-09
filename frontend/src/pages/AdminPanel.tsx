import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { 
  Users, Brain, RefreshCw, Activity, ShieldAlert, CheckCircle2, UserCheck, Loader2 
} from 'lucide-react';

interface Stats {
  usersCount: number;
  predictionsCount: number;
  symptomsCount: number;
  diseasesCount: number;
}

interface RocPoint {
  fpr: number;
  tpr: number;
}

interface ModelStats {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: {
    classes: string[];
    matrix: number[][];
  };
  rocCurve: RocPoint[];
}

interface User {
  id: string;
  email: string;
  role: string;
  isVerified: boolean;
  createdAt: string;
}

export const AdminPanel: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [modelMetrics, setModelMetrics] = useState<Record<string, ModelStats>>({});
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Model selector for detailed Confusion Matrix and ROC Curve analysis
  const [selectedModel, setSelectedModel] = useState<string>('Random Forest');
  const [hoveredCell, setHoveredCell] = useState<{ actual: string; pred: string; count: number } | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const statsRes = await api.get('/api/admin/stats');
      setStats(statsRes.data.stats);
      
      const metrics = statsRes.data.mlMetrics.metrics || statsRes.data.mlMetrics || {};
      setModelMetrics(metrics);
      
      // Auto-set selectedModel to the first available if Random Forest isn't loaded
      if (Object.keys(metrics).length > 0 && !metrics[selectedModel]) {
        setSelectedModel(Object.keys(metrics)[0]);
      }

      const usersRes = await api.get('/api/admin/users');
      setUsers(usersRes.data.users);
    } catch (err: any) {
      console.error('Error fetching admin data:', err);
      setError(err.response?.data?.error || 'Failed to load administrator data panel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleRetrain = async () => {
    setRetraining(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const response = await api.post('/api/admin/retrain');
      setSuccessMsg(response.data.message || 'Models successfully retrained!');
      await fetchAdminData();
    } catch (err: any) {
      console.error('Error retraining models:', err);
      setError(err.response?.data?.error || 'Retraining pipeline failed.');
      setRetraining(false);
    }
  };

  const handleToggleRole = async (userId: string, currentRole: string) => {
    setError(null);
    setSuccessMsg(null);
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      const response = await api.put(`/api/admin/users/${userId}/role`, { role: newRole });
      setSuccessMsg(response.data.message || 'User role updated.');
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err: any) {
      console.error('Error updating user role:', err);
      setError(err.response?.data?.error || 'Failed to update user role.');
    }
  };

  const chartData = Object.entries(modelMetrics).map(([name, data]) => ({
    name,
    Accuracy: Math.round(data.accuracy * 1000) / 10,
    'F1-Score': Math.round(data.f1Score * 1000) / 10,
    Precision: Math.round(data.precision * 1000) / 10,
    Recall: Math.round(data.recall * 1000) / 10,
  }));

  const activeModelData = modelMetrics[selectedModel];

  // Helper to compute CSS colors for confusion matrix heatmap tiles
  const getHeatmapColor = (value: number, max: number) => {
    if (value === 0) return 'rgba(var(--background), 0.05)';
    const opacity = max > 0 ? 0.1 + (value / max) * 0.9 : 0.1;
    return `rgba(124, 58, 237, ${opacity})`;
  };

  // Helper to compute diagonal class coordinates for reference in ROC chart
  const diagonalReferenceLine = [
    { fpr: 0, tpr: 0 },
    { fpr: 1, tpr: 1 }
  ];

  if (loading && !stats) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-semibold">Loading admin panel datasets...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 py-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent flex items-center space-x-2">
            <span>Administrator Control Center</span>
          </h1>
          <p className="text-muted-foreground">Manage user configurations, trigger model retrains, and verify diagnostics performance profiles.</p>
        </div>
        <button
          onClick={handleRetrain}
          disabled={retraining}
          className="flex items-center space-x-1.5 px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold transition-all duration-200 disabled:opacity-50 shadow-md"
        >
          {retraining ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Retraining pipeline...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-5 w-5" />
              <span>Retrain ML Classifier</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-sm font-semibold">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-500 text-sm font-semibold">
          {successMsg}
        </div>
      )}

      {/* Grid Stats Summary */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-3xl bg-card border border-border shadow-sm flex items-center space-x-4">
            <div className="p-4 bg-primary/10 text-primary rounded-2xl">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Registered Users</span>
              <h3 className="text-3xl font-extrabold">{stats.usersCount}</h3>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-card border border-border shadow-sm flex items-center space-x-4">
            <div className="p-4 bg-purple-500/10 text-purple-500 rounded-2xl">
              <Brain className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Analyses Performed</span>
              <h3 className="text-3xl font-extrabold">{stats.predictionsCount}</h3>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-card border border-border shadow-sm flex items-center space-x-4">
            <div className="p-4 bg-indigo-500/10 text-indigo-500 rounded-2xl">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Active Symptoms</span>
              <h3 className="text-3xl font-extrabold">{stats.symptomsCount}</h3>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-card border border-border shadow-sm flex items-center space-x-4">
            <div className="p-4 bg-emerald-500/10 text-emerald-500 rounded-2xl">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Indexed Diseases</span>
              <h3 className="text-3xl font-extrabold">{stats.diseasesCount}</h3>
            </div>
          </div>
        </div>
      )}

      {/* Model Performance Comparison Charts */}
      {chartData.length > 0 && (
        <div className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold flex items-center space-x-2">
              <Activity className="h-5 w-5 text-purple-500" />
              <span>Model Classifier Comparisons (%)</span>
            </h2>
            <p className="text-xs text-muted-foreground">Evaluates metrics across train/test splits (macro average percentages).</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Accuracy" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1-Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Precision" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recall" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Confusion Matrix and ROC Curve details drill down */}
      {Object.keys(modelMetrics).length > 0 && activeModelData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Confusion Matrix Heatmap */}
          <div className="lg:col-span-7 p-6 rounded-3xl bg-card border border-border shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-purple-500" />
                  <span>Confusion Matrix Heatmap</span>
                </h3>
                <p className="text-xs text-muted-foreground">Rows represent Actual conditions. Columns represent Predicted conditions.</p>
              </div>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="px-4 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {Object.keys(modelMetrics).map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Matrix grid container */}
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <div className="min-w-[500px] flex flex-col space-y-1">
                  {activeModelData.confusionMatrix.matrix.map((row, actualIdx) => {
                    const actualClass = activeModelData.confusionMatrix.classes[actualIdx];
                    const maxInMatrix = Math.max(...activeModelData.confusionMatrix.matrix.flat());

                    return (
                      <div key={actualIdx} className="flex items-center space-x-1">
                        {/* Row Header */}
                        <div className="w-28 text-right text-[10px] font-bold text-muted-foreground truncate pr-2" title={actualClass}>
                          {actualClass}
                        </div>
                        {/* Matrix cells */}
                        <div className="flex-grow grid grid-cols-15 gap-1" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
                          {row.map((count, predIdx) => {
                            const predClass = activeModelData.confusionMatrix.classes[predIdx];
                            const cellColor = getHeatmapColor(count, maxInMatrix);

                            return (
                              <div
                                key={predIdx}
                                onMouseEnter={() => setHoveredCell({ actual: actualClass, pred: predClass, count })}
                                onMouseLeave={() => setHoveredCell(null)}
                                className="aspect-square flex items-center justify-center text-[10px] font-extrabold rounded cursor-pointer border border-border/10 transition-all hover:scale-110"
                                style={{ backgroundColor: cellColor }}
                              >
                                {count > 0 ? count : ''}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Column footer headers placeholder (Diagonal label layout is too wide, so hover provides details) */}
                  <div className="flex items-center space-x-1 pt-2">
                    <div className="w-28"></div>
                    <div className="flex-grow grid grid-cols-15 text-center text-[8px] font-bold text-muted-foreground" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
                      {activeModelData.confusionMatrix.classes.map((_, idx) => (
                        <div key={idx}>{idx + 1}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Hover cell detail label */}
              <div className="h-10 p-3 rounded-xl bg-secondary/30 border border-border flex items-center justify-between text-xs">
                {hoveredCell ? (
                  <>
                    <span>Actual: <strong className="text-foreground">{hoveredCell.actual}</strong></span>
                    <span>Predicted: <strong className="text-primary">{hoveredCell.pred}</strong></span>
                    <span>Count: <strong className="text-purple-600 dark:text-purple-400 font-extrabold">{hoveredCell.count}</strong></span>
                  </>
                ) : (
                  <span className="text-muted-foreground italic">Hover over any tile to view detail classification counts.</span>
                )}
              </div>
            </div>
          </div>

          {/* ROC Curve Chart */}
          <div className="lg:col-span-5 p-6 rounded-3xl bg-card border border-border shadow-sm space-y-6">
            <div className="space-y-1">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <Brain className="h-5 w-5 text-indigo-500" />
                <span>ROC Curve (Receiver Operating Characteristic)</span>
              </h3>
              <p className="text-xs text-muted-foreground">Plots True Positive Rate (Sensitivity) vs False Positive Rate (1-Specificity).</p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="fpr" 
                    type="number" 
                    domain={[0, 1]} 
                    tickFormatter={(v) => v.toFixed(1)} 
                    name="False Positive Rate"
                    label={{ value: 'FPR (False Positive Rate)', position: 'insideBottom', offset: -5, fontSize: 10 }}
                  />
                  <YAxis 
                    domain={[0, 1]} 
                    tickFormatter={(v) => v.toFixed(1)} 
                    name="True Positive Rate"
                    label={{ value: 'TPR (True Positive Rate)', angle: -90, position: 'insideLeft', fontSize: 10 }}
                  />
                  <Tooltip formatter={(value) => `${(value as number).toFixed(3)}`} />
                  
                  {/* Random Guess Reference Line */}
                  <Line 
                    data={diagonalReferenceLine} 
                    type="monotone" 
                    dataKey="tpr" 
                    stroke="#ef4444" 
                    strokeDasharray="4 4" 
                    dot={false} 
                    activeDot={false}
                    name="Random Guess (AUC = 0.5)"
                  />
                  
                  {/* Model ROC Line */}
                  <Line 
                    data={activeModelData.rocCurve || []} 
                    type="monotone" 
                    dataKey="tpr" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3} 
                    dot={false}
                    name={`${selectedModel} ROC`}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="p-3 bg-secondary/20 rounded-2xl border border-border text-[11px] text-muted-foreground leading-relaxed">
              An ROC curve closer to the top-left corner indicates higher performance classification. The diagonal dashed line shows outcomes from completely random guesses.
            </div>
          </div>

        </div>
      )}

      {/* User Management panel */}
      <div className="p-6 rounded-3xl bg-card border border-border shadow-sm space-y-6">
        <h2 className="text-xl font-bold flex items-center space-x-2">
          <Users className="h-5 w-5 text-indigo-500" />
          <span>User Profiles System Registry</span>
        </h2>

        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-secondary/40 text-muted-foreground text-xs uppercase font-extrabold border-b border-border">
              <tr>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Verification</th>
                <th className="px-6 py-4">Registered Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-muted/10 transition-colors">
                  <td className="px-6 py-4 font-semibold">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2.5 py-1 rounded-xl text-xs font-bold border ${
                      u.role === 'ADMIN' 
                        ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' 
                        : 'bg-secondary text-foreground border-border'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {u.isVerified ? (
                      <span className="flex items-center space-x-1 text-green-500 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <span className="flex items-center space-x-1 text-destructive text-xs font-bold">
                        <ShieldAlert className="h-4 w-4" />
                        <span>Unverified</span>
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleToggleRole(u.id, u.role)}
                      disabled={u.email === 'admin@pathopredict.com'}
                      className="px-4 py-2 rounded-xl border border-border text-xs font-bold bg-background hover:bg-secondary transition-colors disabled:opacity-30"
                    >
                      Toggle Admin
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
