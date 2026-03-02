import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Separator } from '../components/ui/separator';
import { ArrowLeft, Receipt, DollarSign, Plus, CreditCard, Banknote, Download, Trash2, ShoppingBag, BedDouble, Coffee, Shirt, UtensilsCrossed, Percent, Wallet } from 'lucide-react';
import { toast } from 'sonner';

const invoiceStatusMap = {
  pendiente: { label: 'Pendiente', style: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' },
  parcial: { label: 'Pago Parcial', style: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400' },
  pagado: { label: 'Pagado', style: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' },
};


const serviceCategories = [
  { value: 'minibar', label: 'Minibar', icon: Coffee },
  { value: 'restaurante', label: 'Restaurante', icon: UtensilsCrossed },
  { value: 'lavanderia', label: 'Lavandería', icon: Shirt },
  { value: 'servicio_hab', label: 'Servicio a Habitación', icon: BedDouble },
  { value: 'otro', label: 'Otro', icon: ShoppingBag },
];

export default function Facturacion() {
  const { reservaId } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payDialog, setPayDialog] = useState(false);
  const [chargeDialog, setChargeDialog] = useState(false);
  const [discountDialog, setDiscountDialog] = useState(false);
  const [payForm, setPayForm] = useState({ method: 'efectivo', amount: 0, notes: '' });
  const [chargeForm, setChargeForm] = useState({ description: '', category: 'minibar', quantity: 1, unit_price: 0 });
  const [discountAmount, setDiscountAmount] = useState(0);
  const [downloading, setDownloading] = useState(false);

  const fetchInvoice = () => {
    setLoading(true);
    api.get(`/invoices/${reservaId}`).then(r => { setInvoice(r.data); setLoading(false); })
      .catch((err) => { toast.error(err.response?.data?.detail || 'Error cargando factura'); setLoading(false); });
  };

  useEffect(() => { fetchInvoice(); }, [reservaId]);

  const handlePayment = async () => {
    if (!payForm.method) { toast.error('Debe seleccionar un método de pago'); return; }
    if (!payForm.amount || payForm.amount <= 0) { toast.error('Ingrese un monto válido'); return; }
    try {
      await api.post('/invoices/payments', { invoice_id: invoice.id, ...payForm });
      toast.success('Pago registrado exitosamente');
      setPayDialog(false);
      setPayForm({ method: '', amount: 0, notes: '' });
      fetchInvoice();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleQuickPay = (percentage) => {
    const amount = Math.round(invoice.balance * percentage / 100);
    setPayForm({ method: '', amount, notes: percentage === 100 ? 'Pago total' : `Pago ${percentage}%` });
    setPayDialog(true);
  };

  const handleAddCharge = async () => {
    if (!chargeForm.description || !chargeForm.unit_price) { toast.error('Complete descripción y precio'); return; }
    try {
      await api.post('/service-charges', { ...chargeForm, reservation_id: reservaId });
      toast.success('Cargo agregado');
      setChargeDialog(false);
      setChargeForm({ description: '', category: 'minibar', quantity: 1, unit_price: 0 });
      fetchInvoice();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleRemoveCharge = async (chargeId, type = 'service') => {
    try {
      if (type === 'consumption') {
        const roomId = room?.id;
        if (!roomId) throw new Error("No room ID");
        await api.delete(`/rooms/${roomId}/consumptions/${chargeId}`);
      } else {
        await api.delete(`/service-charges/${chargeId}`);
      }
      toast.success(type === 'consumption' ? 'Consumo eliminado' : 'Cargo eliminado');
      fetchInvoice();
    } catch { toast.error('Error al eliminar'); }
  };

  const handleDiscount = async () => {
    try {
      await api.put(`/invoices/${invoice.id}`, {
        reservation_id: reservaId,
        subtotal: invoice.subtotal,
        tax_rate: invoice.tax_rate,
        discount: discountAmount,
      });
      toast.success('Descuento aplicado');
      setDiscountDialog(false);
      fetchInvoice();
    } catch { toast.error('Error'); }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const response = await api.get(`/invoices/${reservaId}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `factura_${reservaId.slice(0, 8)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('PDF descargado');
    } catch { toast.error('Error descargando PDF'); }
    finally { setDownloading(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!invoice) return <p className="text-center py-10 text-muted-foreground">Factura no encontrada</p>;

  const res = invoice.reservation || {};
  const room = invoice.room;
  const isPaid = invoice.status === 'pagado';

  return (
    <div className="space-y-6" data-testid="facturacion-page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/reservas"><Button variant="ghost" size="icon" className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button></Link>
          <div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Facturación</h1>
            <p className="text-muted-foreground">Factura #{invoice.id?.slice(0, 8).toUpperCase()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={`${invoiceStatusMap[invoice.status]?.style || ''} border-0 text-sm px-4 py-1.5`}>
            {invoiceStatusMap[invoice.status]?.label || invoice.status}
          </Badge>
          <Button variant="outline" onClick={handleDownloadPDF} disabled={downloading} className="rounded-full gap-2" data-testid="download-pdf-btn">
            <Download className="h-4 w-4" /> {downloading ? 'Descargando...' : 'Exportar PDF'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Invoice - Left */}
        <div className="lg:col-span-8 space-y-6">
          {/* Guest Info Bar */}
          <Card className="bg-muted/30">
            <CardContent className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Huésped</p>
                  <p className="font-semibold">{res.guest_name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Habitación</p>
                  <p className="font-semibold">{room ? `No. ${room.number} (Piso ${room.floor})` : 'Sin asignar'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Check-in</p>
                  <p className="font-semibold">{res.check_in}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Check-out</p>
                  <p className="font-semibold">{res.check_out}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Line Items */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="font-heading text-xl flex items-center gap-2"><Receipt className="h-5 w-5" /> Detalle de Cargos</CardTitle>
                {!isPaid && (
                  <Button size="sm" variant="outline" onClick={() => setChargeDialog(true)} className="rounded-full gap-1.5" data-testid="add-charge-btn">
                    <Plus className="h-3.5 w-3.5" /> Agregar Cargo
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {/* Table Header */}
                <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider py-2 px-3 bg-muted/50 rounded-lg">
                  <div className="col-span-5">Descripción</div>
                  <div className="col-span-2 text-center">Cant.</div>
                  <div className="col-span-2 text-right">Precio</div>
                  <div className="col-span-2 text-right">Total</div>
                  <div className="col-span-1"></div>
                </div>

                {/* Room charges */}
                {invoice.line_items?.filter(i => i.type === 'room').map((item, idx) => (
                  <div key={`room-${idx}`} className="grid grid-cols-12 gap-2 items-center py-3 px-3 hover:bg-muted/30 rounded-lg transition-colors" data-testid="room-charge-item">
                    <div className="col-span-5">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <BedDouble className="h-4 w-4 text-primary" strokeWidth={1.5} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{item.description}</p>
                          <p className="text-xs text-muted-foreground">{item.detail}</p>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 text-center text-sm">{item.quantity}</div>
                    <div className="col-span-2 text-right text-sm">{formatCOP(item.unit_price)}</div>
                    <div className="col-span-2 text-right font-semibold text-sm">{formatCOP(item.total)}</div>
                    <div className="col-span-1"></div>
                  </div>
                ))}

                {/* Service charges */}
                {invoice.line_items?.filter(i => i.type === 'service').map((item) => {
                  const cat = serviceCategories.find(c => c.value === item.detail) || serviceCategories[4];
                  const CatIcon = cat.icon;
                  return (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center py-3 px-3 hover:bg-muted/30 rounded-lg transition-colors group" data-testid={`service-charge-${item.id}`}>
                      <div className="col-span-5">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-lg bg-secondary/10 flex items-center justify-center shrink-0">
                            <CatIcon className="h-4 w-4 text-secondary" strokeWidth={1.5} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{item.description}</p>
                            <p className="text-xs text-muted-foreground capitalize">{cat.label}</p>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-2 text-center text-sm">{item.quantity}</div>
                      <div className="col-span-2 text-right text-sm">{formatCOP(item.unit_price)}</div>
                      <div className="col-span-2 text-right font-semibold text-sm">{formatCOP(item.total)}</div>
                      <div className="col-span-1 text-right">
                        {!isPaid && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive transition-opacity"
                            onClick={() => handleRemoveCharge(item.id, 'service')} data-testid={`remove-charge-${item.id}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Consumption charges */}
                {invoice.line_items?.filter(i => i.type === 'consumption').map((item) => {
                  return (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center py-3 px-3 hover:bg-muted/30 rounded-lg transition-colors group" data-testid={`consumption-charge-${item.id}`}>
                      <div className="col-span-5">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0">
                            <ShoppingCart className="h-4 w-4 text-orange-500" strokeWidth={1.5} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{item.description}</p>
                            <p className="text-xs text-muted-foreground capitalize">Consumo ({item.detail})</p>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-2 text-center text-sm">{item.quantity}</div>
                      <div className="col-span-2 text-right text-sm">{formatCOP(item.unit_price)}</div>
                      <div className="col-span-2 text-right font-semibold text-sm">{formatCOP(item.total)}</div>
                      <div className="col-span-1 text-right">
                        {!isPaid && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive transition-opacity"
                            onClick={() => handleRemoveCharge(item.id, 'consumption')} data-testid={`remove-consumption-${item.id}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {invoice.line_items?.length === 0 && (
                  <p className="text-center py-8 text-muted-foreground text-sm">Sin cargos registrados</p>
                )}
              </div>

              {/* Totals */}
              <div className="mt-6 pt-4 border-t space-y-2">
                <div className="flex justify-between text-sm px-3">
                  <span className="text-muted-foreground">Alojamiento</span>
                  <span>{formatCOP(invoice.room_subtotal || 0)}</span>
                </div>
                {(invoice.services_subtotal || 0) > 0 && (
                  <div className="flex justify-between text-sm px-3">
                    <span className="text-muted-foreground">Servicios y consumos</span>
                    <span>{formatCOP(invoice.services_subtotal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm px-3">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">{formatCOP(invoice.subtotal)}</span>
                </div>
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-sm px-3 text-emerald-600">
                    <span>Descuento</span>
                    <span>-{formatCOP(invoice.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm px-3">
                  <span className="text-muted-foreground">IVA ({invoice.tax_rate}%)</span>
                  <span>{formatCOP(invoice.tax_amount)}</span>
                </div>
                <Separator />
                <div className="flex justify-between px-3 text-xl font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatCOP(invoice.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Payment Panel - Right */}
        <div className="lg:col-span-4 space-y-6">
          {/* Payment Summary */}
          <Card className="border-2 border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="font-heading text-lg flex items-center gap-2"><Wallet className="h-5 w-5" /> Resumen de Pago</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm"><span>Total factura</span><span className="font-bold">{formatCOP(invoice.total)}</span></div>
                <div className="flex justify-between text-sm"><span>Pagado</span><span className="font-bold text-emerald-600">{formatCOP(invoice.paid)}</span></div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Saldo</span>
                  <span className={invoice.balance > 0 ? 'text-destructive' : 'text-emerald-600'}>{formatCOP(invoice.balance)}</span>
                </div>
              </div>

              {/* Progress bar */}
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Progreso de pago</span>
                  <span>{invoice.total > 0 ? Math.round((invoice.paid / invoice.total) * 100) : 0}%</span>
                </div>
                <div className="h-3 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${invoice.total > 0 ? Math.min((invoice.paid / invoice.total) * 100, 100) : 0}%` }} />
                </div>
              </div>

              {/* Quick Actions */}
              {!isPaid && invoice.balance > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pago Rápido</p>
                  <Button className="w-full rounded-full gap-2 text-base py-5" onClick={() => handleQuickPay(100)} data-testid="pay-total-btn">
                    <DollarSign className="h-5 w-5" /> Pagar Total ({formatCOP(invoice.balance)})
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" className="rounded-full" onClick={() => handleQuickPay(50)} data-testid="pay-50-btn">
                      50% ({formatCOP(Math.round(invoice.balance * 0.5))})
                    </Button>
                    <Button variant="outline" className="rounded-full" onClick={() => handleQuickPay(25)} data-testid="pay-25-btn">
                      25% ({formatCOP(Math.round(invoice.balance * 0.25))})
                    </Button>
                  </div>
                  <Button variant="outline" className="w-full rounded-full gap-2" onClick={() => { setPayForm({ method: '', amount: 0, notes: '' }); setPayDialog(true); }} data-testid="custom-pay-btn">
                    <CreditCard className="h-4 w-4" /> Otro Monto
                  </Button>
                </div>
              )}

              {!isPaid && (
                <Button variant="ghost" className="w-full rounded-full gap-2 text-muted-foreground" onClick={() => { setDiscountAmount(invoice.discount || 0); setDiscountDialog(true); }} data-testid="discount-btn">
                  <Percent className="h-4 w-4" /> Aplicar Descuento
                </Button>
              )}

              {isPaid && (
                <div className="text-center py-4">
                  <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                    <DollarSign className="h-8 w-8 text-emerald-600" />
                  </div>
                  <p className="font-heading text-xl font-bold text-emerald-600">Pagado Completo</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment History */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-heading text-lg">Historial de Pagos</CardTitle>
            </CardHeader>
            <CardContent>
              {invoice.payments?.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-6">Sin pagos registrados</p>
              ) : (
                <div className="space-y-2">
                  {invoice.payments?.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg" data-testid={`payment-${p.id}`}>
                      <div className="flex items-center gap-3">
                        <div className={`h-9 w-9 rounded-full flex items-center justify-center ${p.method === 'efectivo' ? 'bg-emerald-100' : p.method === 'tarjeta' ? 'bg-blue-100' : 'bg-purple-100'}`}>
                          {p.method === 'efectivo' ? <Banknote className="h-4 w-4 text-emerald-600" /> : <CreditCard className="h-4 w-4 text-blue-600" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium capitalize">{p.method}</p>
                          <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      </div>
                      <span className="font-bold text-sm text-emerald-600">{formatCOP(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Service Charge Dialog */}
      <Dialog open={chargeDialog} onOpenChange={setChargeDialog}>
        <DialogContent data-testid="charge-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Agregar Cargo</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Categoría</Label>
              <Select value={chargeForm.category} onValueChange={(v) => setChargeForm({ ...chargeForm, category: v })}>
                <SelectTrigger data-testid="charge-category-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {serviceCategories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Descripción *</Label><Input placeholder="Ej: Botella de agua, Cena buffet..." value={chargeForm.description} onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })} data-testid="charge-description-input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Cantidad</Label><Input type="number" min="1" value={chargeForm.quantity} onChange={(e) => setChargeForm({ ...chargeForm, quantity: parseInt(e.target.value) || 1 })} data-testid="charge-qty-input" /></div>
              <div><Label>Precio Unitario (COP)</Label><Input type="number" value={chargeForm.unit_price} onChange={(e) => setChargeForm({ ...chargeForm, unit_price: parseFloat(e.target.value) || 0 })} data-testid="charge-price-input" /></div>
            </div>
            {chargeForm.unit_price > 0 && (
              <div className="bg-muted/50 rounded-lg p-3 text-sm flex justify-between">
                <span>Total del cargo:</span>
                <span className="font-bold">{formatCOP(chargeForm.quantity * chargeForm.unit_price)}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setChargeDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleAddCharge} className="rounded-full" data-testid="confirm-charge-btn">Agregar Cargo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={payDialog} onOpenChange={setPayDialog}>
        <DialogContent data-testid="payment-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Registrar Pago</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Método de Pago *</Label>
              <Select value={payForm.method} onValueChange={(v) => setPayForm({ ...payForm, method: v })}>
                <SelectTrigger className={!payForm.method ? "text-muted-foreground" : ""} data-testid="payment-method-select">
                  <SelectValue placeholder="Seleccione un método..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="efectivo">Efectivo</SelectItem>
                  <SelectItem value="tarjeta">Tarjeta de Crédito/Débito</SelectItem>
                  <SelectItem value="transferencia">Transferencia Bancaria</SelectItem>
                  <SelectItem value="nequi">Nequi</SelectItem>
                  <SelectItem value="daviplata">Daviplata</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Monto (COP)</Label>
              <Input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: parseFloat(e.target.value) || 0 })}
                className="text-xl font-bold text-center h-14" data-testid="payment-amount-input" />
              <p className="text-xs text-muted-foreground mt-1 text-center">Saldo pendiente: {formatCOP(invoice.balance)}</p>
            </div>
            <div><Label>Notas (opcional)</Label><Input value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} placeholder="Referencia, número de aprobación..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={handlePayment} className="rounded-full" data-testid="confirm-payment-btn">
              Confirmar Pago de {formatCOP(payForm.amount)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Dialog */}
      <Dialog open={discountDialog} onOpenChange={setDiscountDialog}>
        <DialogContent data-testid="discount-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Aplicar Descuento</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Monto del Descuento (COP)</Label>
              <Input type="number" value={discountAmount} onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                className="text-xl font-bold text-center h-14" data-testid="discount-amount-input" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 15].map(pct => (
                <Button key={pct} variant="outline" className="rounded-full" onClick={() => setDiscountAmount(Math.round(invoice.subtotal * pct / 100))}>
                  {pct}% ({formatCOP(Math.round(invoice.subtotal * pct / 100))})
                </Button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleDiscount} className="rounded-full" data-testid="confirm-discount-btn">Aplicar Descuento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
