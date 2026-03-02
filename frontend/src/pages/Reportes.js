import { useState, useEffect } from 'react';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { TrendingUp, TrendingDown, DollarSign, Plus, Trash2, CalendarDays, BarChart3, CreditCard, Banknote, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function Reportes() {
    const [summary, setSummary] = useState({});
    const [expenses, setExpenses] = useState([]);
    const [chartData, setChartData] = useState([]);
    const [cashRegister, setCashRegister] = useState({});
    const [loading, setLoading] = useState(true);

    // Modal for new expense
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
    const [newExpense, setNewExpense] = useState({ category: '', description: '', amount: '', date: new Date().toISOString().split('T')[0] });

    const fetchData = async () => {
        try {
            setLoading(true);
            const [sumRes, expRes, chartRes, cashRes] = await Promise.all([
                api.get('/reports/summary'),
                api.get('/reports/expenses'),
                api.get('/reports/chart-data'),
                api.get('/reports/daily-cash')
            ]);
            setSummary(sumRes.data);
            setExpenses(expRes.data);
            setChartData(chartRes.data);
            setCashRegister(cashRes.data);
        } catch (err) {
            toast.error('Error al cargar reportes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddExpense = async () => {
        if (!newExpense.category || !newExpense.description || !newExpense.amount || !newExpense.date) {
            return toast.error('Todos los campos son obligatorios');
        }
        try {
            await api.post('/reports/expenses', { ...newExpense, amount: parseFloat(newExpense.amount) });
            toast.success('Gasto registrado');
            setIsExpenseModalOpen(false);
            setNewExpense({ category: '', description: '', amount: '', date: new Date().toISOString().split('T')[0] });
            fetchData(); // Refresh all data
        } catch (err) {
            toast.error('Error al registrar gasto');
        }
    };

    const handleDeleteExpense = async (id) => {
        if (!window.confirm('¿Eliminar este gasto?')) return;
        try {
            await api.delete(`/reports/expenses/${id}`);
            toast.success('Gasto eliminado');
            fetchData();
        } catch (err) {
            toast.error('Error al eliminar');
        }
    };

    const getPaymentIcon = (method) => {
        if (method === 'efectivo') return <Banknote className="h-4 w-4" />;
        if (method === 'tarjeta' || method === 'credito' || method === 'debito') return <CreditCard className="h-4 w-4" />;
        return <HelpCircle className="h-4 w-4" />;
    };

    if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;

    return (
        <div className="space-y-6 animate-fade-in" data-testid="reportes-page">
            <div>
                <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Reportes y Finanzas</h1>
                <p className="text-muted-foreground">Resumen financiero, control de gastos y corte de caja</p>
            </div>

            <Tabs defaultValue="dashboard" className="space-y-6">
                <TabsList className="bg-muted/50 p-1 border">
                    <TabsTrigger value="dashboard" className="rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"><BarChart3 className="h-4 w-4 mr-2" /> Dashboard Financiero</TabsTrigger>
                    <TabsTrigger value="gastos" className="rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"><TrendingDown className="h-4 w-4 mr-2" /> Egresos (Gastos)</TabsTrigger>
                    <TabsTrigger value="caja" className="rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"><DollarSign className="h-4 w-4 mr-2" /> Corte de Caja Diario</TabsTrigger>
                </TabsList>

                <TabsContent value="dashboard" className="space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card className="border-emerald-200/50 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-900/10">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between space-y-0 pb-2">
                                    <p className="text-sm font-medium">Ingresos Totales</p>
                                    <TrendingUp className="h-4 w-4 text-emerald-500" />
                                </div>
                                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatCOP(summary.total_income)}</div>
                                <p className="text-xs text-muted-foreground mt-1">Basado en facturas pagadas</p>
                            </CardContent>
                        </Card>
                        <Card className="border-rose-200/50 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-900/10">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between space-y-0 pb-2">
                                    <p className="text-sm font-medium">Egresos Totales</p>
                                    <TrendingDown className="h-4 w-4 text-rose-500" />
                                </div>
                                <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{formatCOP(summary.total_expenses)}</div>
                                <p className="text-xs text-muted-foreground mt-1">Gastos operativos registrados</p>
                            </CardContent>
                        </Card>
                        <Card className={summary.net_profit >= 0 ? "border-primary/20 bg-primary/5" : "border-amber-200/50 bg-amber-50/30"}>
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between space-y-0 pb-2">
                                    <p className="text-sm font-medium">Utilidad Neta</p>
                                    <DollarSign className="h-4 w-4 text-primary" />
                                </div>
                                <div className="text-2xl font-bold">{formatCOP(summary.net_profit)}</div>
                                <p className="text-xs text-muted-foreground mt-1">Ingresos menos egresos</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="font-heading text-lg">Flujo de Caja (Ingresos vs Egresos)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[400px] w-full mt-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="colorEgresos" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis
                                            stroke="hsl(var(--muted-foreground))"
                                            fontSize={12}
                                            tickLine={false}
                                            axisLine={false}
                                            tickFormatter={(value) => `$${value / 1000}k`}
                                        />
                                        <Tooltip
                                            formatter={(value) => formatCOP(value)}
                                            contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                                        />
                                        <Legend />
                                        <Area type="monotone" dataKey="ingresos" name="Ingresos" stroke="#10b981" fillOpacity={1} fill="url(#colorIngresos)" strokeWidth={2} />
                                        <Area type="monotone" dataKey="egresos" name="Egresos" stroke="#f43f5e" fillOpacity={1} fill="url(#colorEgresos)" strokeWidth={2} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="gastos">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="font-heading text-lg">Registro de Egresos</CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Administra los gastos operativos del hotel.</p>
                            </div>
                            <Button onClick={() => setIsExpenseModalOpen(true)} className="rounded-full shadow-sm">
                                <Plus className="h-4 w-4 mr-2" /> Añadir Gasto
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {expenses.length === 0 ? (
                                <div className="text-center py-12 text-muted-foreground">
                                    <TrendingDown className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                    <p>No hay gastos registrados aún.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-y">
                                            <tr>
                                                <th className="px-4 py-3">Fecha</th>
                                                <th className="px-4 py-3">Categoría</th>
                                                <th className="px-4 py-3">Descripción</th>
                                                <th className="px-4 py-3 text-right">Monto</th>
                                                <th className="px-4 py-3 text-right">Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {expenses.map((exp) => (
                                                <tr key={exp.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                                                    <td className="px-4 py-3 flex items-center gap-2">
                                                        <CalendarDays className="h-4 w-4 text-muted-foreground" />
                                                        {new Date(exp.date).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium capitalize">{exp.category}</td>
                                                    <td className="px-4 py-3 text-muted-foreground">{exp.description}</td>
                                                    <td className="px-4 py-3 text-right font-semibold text-rose-600 dark:text-rose-400">-{formatCOP(exp.amount)}</td>
                                                    <td className="px-4 py-3 text-right">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" onClick={() => handleDeleteExpense(exp.id)}>
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="caja">
                    <Card>
                        <CardHeader>
                            <CardTitle className="font-heading text-lg">Corte de Caja Diario</CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">Resumen de ingresos por método de pago (Mock global en esta versión).</p>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">Desglose por Método</h3>
                                    {Object.entries(cashRegister.breakdown || {}).map(([method, amount]) => (
                                        <div key={method} className="flex items-center justify-between p-4 rounded-xl border bg-card">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                                    {getPaymentIcon(method)}
                                                </div>
                                                <span className="font-medium capitalize">{method.replace('_', ' ')}</span>
                                            </div>
                                            <span className="font-bold">{formatCOP(amount)}</span>
                                        </div>
                                    ))}
                                    {Object.keys(cashRegister.breakdown || {}).length === 0 && (
                                        <div className="text-center py-8 text-muted-foreground border rounded-xl border-dashed">
                                            <p>No hay pagos registrados activos.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col justify-center items-center p-8 bg-muted/30 rounded-2xl border">
                                    <p className="text-sm text-muted-foreground mb-2">Total Recaudado</p>
                                    <p className="text-5xl font-extrabold text-primary tracking-tight">{formatCOP(cashRegister.total || 0)}</p>
                                    <p className="text-xs text-muted-foreground mt-4 text-center max-w-[250px]">
                                        Este monto refleja la suma de todos los pagos registrados en el sistema.
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Expense Modal */}
            <Dialog open={isExpenseModalOpen} onOpenChange={setIsExpenseModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Registrar Nuevo Egreso</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Fecha</Label>
                                <Input type="date" value={newExpense.date} onChange={e => setNewExpense({ ...newExpense, date: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Categoría</Label>
                                <Select value={newExpense.category} onValueChange={v => setNewExpense({ ...newExpense, category: v })}>
                                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="operativo">Operativo</SelectItem>
                                        <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                                        <SelectItem value="insumos">Insumos (Aseo, etc)</SelectItem>
                                        <SelectItem value="nomina">Nómina</SelectItem>
                                        <SelectItem value="servicios">Servicios Públicos</SelectItem>
                                        <SelectItem value="otro">Otro</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Descripción</Label>
                            <Input value={newExpense.description} onChange={e => setNewExpense({ ...newExpense, description: e.target.value })} placeholder="Ej: Compra de artículos de limpieza" />
                        </div>
                        <div className="space-y-2">
                            <Label>Monto (COP)</Label>
                            <Input type="number" value={newExpense.amount} onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })} placeholder="0" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsExpenseModalOpen(false)}>Cancelar</Button>
                        <Button onClick={handleAddExpense}>Guardar Gasto</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
