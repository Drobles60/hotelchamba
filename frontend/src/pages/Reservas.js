import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Separator } from '../components/ui/separator';
import { Plus, Search, Trash2, CheckCircle, XCircle, LogIn, LogOut, Receipt, ArrowRight, ArrowLeft, User, BedDouble, ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';

const statusMap = {
  pendiente: { label: 'Pendiente', style: 'bg-amber-100 text-amber-700' },
  confirmada: { label: 'Confirmada', style: 'bg-blue-100 text-blue-700' },
  en_curso: { label: 'En curso', style: 'bg-emerald-100 text-emerald-700' },
  finalizada: { label: 'Finalizada', style: 'bg-slate-100 text-slate-600' },
  cancelada: { label: 'Cancelada', style: 'bg-red-100 text-red-700' },
  no_show: { label: 'No show', style: 'bg-red-100 text-red-700' },
};

export default function Reservas() {
  const [reservations, setReservations] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({
    guest_name: '', guest_email: '', guest_phone: '', guest_document_type: 'CC', guest_document_number: '',
    room_type_id: '', room_id: '', check_in: '', check_out: '', notes: '', total_price: 0,
  });

  // Wizard state
  const [wizardDialog, setWizardDialog] = useState(null);
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardAction, setWizardAction] = useState(''); // 'confirm', 'checkin', 'checkout', 'cancel'
  const [wizardRoom, setWizardRoom] = useState('');
  const [wizardGuest, setWizardGuest] = useState({});

  const fetchReservations = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (statusFilter) params.set('status', statusFilter);
    api.get(`/reservations?${params.toString()}`).then(r => {
      setReservations(r.data.items); setTotal(r.data.total); setLoading(false);
    }).catch(() => setLoading(false));
  };

  const fetchRooms = () => {
    api.get('/rooms?status=disponible&limit=200').then(r => setRooms(r.data.items || [])).catch(() => { });
  };

  useEffect(() => {
    fetchReservations();
    api.get('/room-types').then(r => setRoomTypes(r.data)).catch(() => { });
    fetchRooms();
  }, []);

  const openCreate = () => {
    setForm({ guest_name: '', guest_email: '', guest_phone: '', guest_document_type: 'CC', guest_document_number: '', room_type_id: roomTypes[0]?.id || '', room_id: '', check_in: '', check_out: '', notes: '', total_price: 0 });
    setDialog('create');
  };

  const handleSave = async () => {
    if (!form.guest_name || !form.room_type_id || !form.check_in || !form.check_out) { toast.error('Complete los campos obligatorios'); return; }
    try {
      await api.post('/reservations', form);
      toast.success('Reserva creada exitosamente');
      setDialog(null); fetchReservations();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  // Open wizard for status changes
  const openWizard = (res, action) => {
    setWizardDialog(res);
    setWizardAction(action);
    setWizardStep(1);
    setWizardRoom(res.room_id || '');
    setWizardGuest({
      guest_name: res.guest_name || '',
      guest_email: res.guest_email || '',
      guest_phone: res.guest_phone || '',
      guest_document_type: res.guest_document_type || 'CC',
      guest_document_number: res.guest_document_number || '',
    });
  };

  const handleWizardComplete = async () => {
    const statusMapping = {
      confirm: 'confirmada',
      checkin: 'en_curso',
      checkout: 'finalizada',
      cancel: 'cancelada',
    };
    const newStatus = statusMapping[wizardAction];

    try {
      // If confirming, update guest data first
      if (wizardAction === 'confirm' || wizardAction === 'checkin') {
        await api.put(`/reservations/${wizardDialog.id}`, {
          ...wizardGuest,
          room_type_id: wizardDialog.room_type_id,
          check_in: wizardDialog.check_in,
          check_out: wizardDialog.check_out,
          room_id: wizardRoom || wizardDialog.room_id || '',
          notes: wizardDialog.notes || '',
          total_price: wizardDialog.total_price || 0,
        });
      }

      await api.put(`/reservations/${wizardDialog.id}/status`, {
        status: newStatus,
        room_id: wizardRoom || '',
      });

      toast.success(
        wizardAction === 'confirm' ? 'Reserva confirmada' :
          wizardAction === 'checkin' ? 'Check-in registrado exitosamente' :
            wizardAction === 'checkout' ? 'Check-out registrado' :
              'Reserva cancelada'
      );
      setWizardDialog(null);
      fetchReservations();
      fetchRooms();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al actualizar');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta reserva?')) return;
    try { await api.delete(`/reservations/${id}`); toast.success('Eliminada'); fetchReservations(); fetchRooms(); } catch { toast.error('Error'); }
  };

  // Wizard step titles
  const wizardTitles = {
    confirm: ['Datos del Huésped', 'Asignar Habitación', 'Confirmar'],
    checkin: ['Verificar Datos', 'Verificar Habitación', 'Registrar Check-in'],
    checkout: ['Resumen de Estadía', 'Confirmar Check-out'],
    cancel: ['Confirmar Cancelación'],
  };

  const getMaxSteps = () => (wizardTitles[wizardAction] || []).length;

  // Filtered rooms for room assignment
  const availableRooms = rooms.filter(r =>
    !wizardDialog?.room_type_id || r.room_type_id === wizardDialog.room_type_id
  );

  return (
    <div className="space-y-6" data-testid="reservas-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Reservas</h1>
          <p className="text-muted-foreground">{total} reservas registradas</p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="create-reservation-btn">
          <Plus className="h-4 w-4 mr-2" /> Nueva Reserva
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por nombre o email..." className="pl-9" value={search}
                onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && fetchReservations()} data-testid="search-reservations" />
            </div>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {Object.entries(statusMap).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetchReservations} className="rounded-full">Filtrar</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Huésped</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Habitación</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto" /></TableCell></TableRow>
              ) : reservations.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Sin reservas</TableCell></TableRow>
              ) : reservations.map((r) => (
                <TableRow key={r.id} data-testid={`reservation-row-${r.id}`}>
                  <TableCell>
                    <div><p className="font-semibold text-sm">{r.guest_name}</p><p className="text-xs text-muted-foreground">{r.guest_email}</p></div>
                  </TableCell>
                  <TableCell className="text-sm">{r.room_type_name}</TableCell>
                  <TableCell className="text-sm font-medium">{r.room_number}</TableCell>
                  <TableCell className="text-sm">{r.check_in}</TableCell>
                  <TableCell className="text-sm">{r.check_out}</TableCell>
                  <TableCell className="font-bold text-sm">{formatCOP(r.total_price)}</TableCell>
                  <TableCell><Badge className={`${statusMap[r.status]?.style || ''} border-0 text-xs`}>{statusMap[r.status]?.label || r.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-0.5 flex-wrap">
                      {r.status === 'pendiente' && (
                        <Button variant="ghost" size="sm" className="h-8 gap-1 text-blue-600" title="Confirmar" onClick={() => openWizard(r, 'confirm')} data-testid={`confirm-res-${r.id}`}>
                          <CheckCircle className="h-3.5 w-3.5" /> Confirmar
                        </Button>
                      )}
                      {r.status === 'confirmada' && (
                        <Button variant="ghost" size="sm" className="h-8 gap-1 text-emerald-600" title="Check-in" onClick={() => openWizard(r, 'checkin')} data-testid={`checkin-res-${r.id}`}>
                          <LogIn className="h-3.5 w-3.5" /> Check-in
                        </Button>
                      )}
                      {r.status === 'en_curso' && (
                        <Button variant="ghost" size="sm" className="h-8 gap-1 text-slate-600" title="Check-out" onClick={() => openWizard(r, 'checkout')} data-testid={`checkout-res-${r.id}`}>
                          <LogOut className="h-3.5 w-3.5" /> Check-out
                        </Button>
                      )}
                      {['pendiente', 'confirmada'].includes(r.status) && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Cancelar" onClick={() => openWizard(r, 'cancel')} data-testid={`cancel-res-${r.id}`}>
                          <XCircle className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      )}
                      <Link to={`/facturacion/${r.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Factura" data-testid={`invoice-res-${r.id}`}><Receipt className="h-3.5 w-3.5" /></Button>
                      </Link>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create Reservation Dialog */}
      <Dialog open={dialog === 'create'} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-lg" data-testid="reservation-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Nueva Reserva</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Nombre *</Label><Input value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} data-testid="res-guest-name" /></div>
              <div><Label>Email</Label><Input value={form.guest_email} onChange={(e) => setForm({ ...form, guest_email: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Teléfono</Label><Input value={form.guest_phone} onChange={(e) => setForm({ ...form, guest_phone: e.target.value })} /></div>
              <div><Label>Documento</Label><Input value={form.guest_document_number} onChange={(e) => setForm({ ...form, guest_document_number: e.target.value })} /></div>
            </div>
            <div>
              <Label>Tipo de Habitación *</Label>
              <Select value={form.room_type_id} onValueChange={(v) => setForm({ ...form, room_type_id: v })}>
                <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                <SelectContent>{roomTypes.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Check-in *</Label>
                <Input type="date" min={new Date().toISOString().split('T')[0]} value={form.check_in} onChange={(e) => {
                  const newCheckIn = e.target.value;
                  let updates = { check_in: newCheckIn };
                  if (newCheckIn && form.check_out && new Date(newCheckIn) >= new Date(form.check_out)) {
                    const nextDay = new Date(newCheckIn);
                    nextDay.setDate(nextDay.getDate() + 1);
                    updates.check_out = nextDay.toISOString().split('T')[0];
                  }
                  setForm({ ...form, ...updates });
                }} data-testid="res-checkin" />
              </div>
              <div>
                <Label>Check-out *</Label>
                <Input type="date" min={form.check_in ? (() => {
                  const d = new Date(form.check_in);
                  d.setDate(d.getDate() + 1);
                  return d.toISOString().split('T')[0];
                })() : new Date().toISOString().split('T')[0]} value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value })} data-testid="res-checkout" />
              </div>
            </div>
            <div><Label>Notas</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full" data-testid="save-reservation-btn">Crear Reserva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Wizard Dialog */}
      <Dialog open={!!wizardDialog} onOpenChange={(o) => !o && setWizardDialog(null)}>
        <DialogContent className="max-w-lg" data-testid="wizard-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {wizardAction === 'confirm' && 'Confirmar Reserva'}
              {wizardAction === 'checkin' && 'Registrar Check-in'}
              {wizardAction === 'checkout' && 'Registrar Check-out'}
              {wizardAction === 'cancel' && 'Cancelar Reserva'}
            </DialogTitle>
          </DialogHeader>

          {/* Step indicator */}
          {getMaxSteps() > 1 && (
            <div className="flex items-center justify-center gap-2 py-2">
              {wizardTitles[wizardAction]?.map((title, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${idx + 1 === wizardStep ? 'bg-primary text-white' :
                      idx + 1 < wizardStep ? 'bg-emerald-500 text-white' :
                        'bg-muted text-muted-foreground'
                    }`}>
                    {idx + 1 < wizardStep ? '✓' : idx + 1}
                  </div>
                  <span className={`text-xs hidden sm:block ${idx + 1 === wizardStep ? 'font-semibold' : 'text-muted-foreground'}`}>{title}</span>
                  {idx < getMaxSteps() - 1 && <div className="w-8 h-0.5 bg-muted" />}
                </div>
              ))}
            </div>
          )}

          <Separator />

          {/* CONFIRM flow */}
          {wizardAction === 'confirm' && wizardStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center gap-3 mb-2"><User className="h-5 w-5 text-primary" /><span className="font-semibold">Datos del Huésped</span></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Nombre *</Label><Input value={wizardGuest.guest_name} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_name: e.target.value })} data-testid="wizard-guest-name" /></div>
                <div><Label>Email</Label><Input value={wizardGuest.guest_email} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_email: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Teléfono</Label><Input value={wizardGuest.guest_phone} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_phone: e.target.value })} /></div>
                <div className="grid grid-cols-3 gap-1">
                  <div className="col-span-1">
                    <Label>Doc.</Label>
                    <Select value={wizardGuest.guest_document_type} onValueChange={(v) => setWizardGuest({ ...wizardGuest, guest_document_type: v })}>
                      <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CC">CC</SelectItem>
                        <SelectItem value="CE">CE</SelectItem>
                        <SelectItem value="PP">PP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2"><Label>Número</Label><Input value={wizardGuest.guest_document_number} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_document_number: e.target.value })} /></div>
                </div>
              </div>
            </div>
          )}

          {wizardAction === 'confirm' && wizardStep === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center gap-3 mb-2"><BedDouble className="h-5 w-5 text-primary" /><span className="font-semibold">Asignar Habitación</span></div>
              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <p>Tipo: <strong>{wizardDialog?.room_type_name}</strong></p>
                <p>Fechas: <strong>{wizardDialog?.check_in}</strong> al <strong>{wizardDialog?.check_out}</strong></p>
              </div>
              <div>
                <Label>Seleccionar Habitación Disponible</Label>
                <Select value={wizardRoom} onValueChange={setWizardRoom}>
                  <SelectTrigger data-testid="wizard-room-select"><SelectValue placeholder="Seleccionar habitación" /></SelectTrigger>
                  <SelectContent>
                    {availableRooms.length === 0 ? (
                      <SelectItem value="none" disabled>Sin habitaciones disponibles</SelectItem>
                    ) : availableRooms.map(r => (
                      <SelectItem key={r.id} value={r.id}>
                        Hab. {r.number} - Piso {r.floor} (Cap. {r.capacity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {wizardAction === 'confirm' && wizardStep === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center gap-3 mb-2"><ClipboardCheck className="h-5 w-5 text-emerald-600" /><span className="font-semibold">Resumen de Confirmación</span></div>
              <div className="bg-emerald-50 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Huésped</span><span className="font-semibold">{wizardGuest.guest_name}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Documento</span><span>{wizardGuest.guest_document_type} {wizardGuest.guest_document_number}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tipo</span><span>{wizardDialog?.room_type_name}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Habitación</span><span className="font-semibold">{availableRooms.find(r => r.id === wizardRoom)?.number || 'Sin asignar'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Check-in</span><span>{wizardDialog?.check_in}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Check-out</span><span>{wizardDialog?.check_out}</span></div>
                <Separator />
                <div className="flex justify-between font-bold text-base"><span>Total</span><span className="text-primary">{formatCOP(wizardDialog?.total_price)}</span></div>
              </div>
            </div>
          )}

          {/* CHECKIN flow */}
          {wizardAction === 'checkin' && wizardStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center gap-3 mb-2"><User className="h-5 w-5 text-primary" /><span className="font-semibold">Verificar Datos del Huésped</span></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Nombre</Label><Input value={wizardGuest.guest_name} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_name: e.target.value })} /></div>
                <div><Label>Email</Label><Input value={wizardGuest.guest_email} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_email: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Teléfono</Label><Input value={wizardGuest.guest_phone} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_phone: e.target.value })} /></div>
                <div><Label>Documento</Label><Input value={wizardGuest.guest_document_number} onChange={(e) => setWizardGuest({ ...wizardGuest, guest_document_number: e.target.value })} /></div>
              </div>
            </div>
          )}

          {wizardAction === 'checkin' && wizardStep === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center gap-3 mb-2"><BedDouble className="h-5 w-5 text-primary" /><span className="font-semibold">Habitación Asignada</span></div>
              <div className="bg-blue-50 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Habitación</span><span className="font-bold text-xl">{wizardDialog?.room_number}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tipo</span><span>{wizardDialog?.room_type_name}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Check-in</span><span>{wizardDialog?.check_in}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Check-out</span><span>{wizardDialog?.check_out}</span></div>
              </div>
              {!wizardDialog?.room_id && (
                <div>
                  <Label>Asignar Habitación (no asignada aún)</Label>
                  <Select value={wizardRoom} onValueChange={setWizardRoom}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
                    <SelectContent>
                      {availableRooms.map(r => <SelectItem key={r.id} value={r.id}>Hab. {r.number} - Piso {r.floor}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          {wizardAction === 'checkin' && wizardStep === 3 && (
            <div className="space-y-4 animate-fade-in text-center">
              <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                <LogIn className="h-10 w-10 text-emerald-600" />
              </div>
              <h3 className="font-heading text-2xl font-bold">Listo para Check-in</h3>
              <p className="text-muted-foreground">
                <strong>{wizardGuest.guest_name}</strong> será registrado en la habitación <strong>{wizardDialog?.room_number || availableRooms.find(r => r.id === wizardRoom)?.number}</strong>
              </p>
            </div>
          )}

          {/* CHECKOUT flow */}
          {wizardAction === 'checkout' && wizardStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Huésped</span><span className="font-semibold">{wizardDialog?.guest_name}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Habitación</span><span className="font-bold">{wizardDialog?.room_number}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Estadía</span><span>{wizardDialog?.check_in} al {wizardDialog?.check_out}</span></div>
                <Separator />
                <div className="flex justify-between font-bold text-base"><span>Total Reserva</span><span>{formatCOP(wizardDialog?.total_price)}</span></div>
              </div>
              <p className="text-sm text-muted-foreground">La habitación será liberada y marcada como disponible.</p>
              <Link to={`/facturacion/${wizardDialog?.id}`} className="block">
                <Button variant="outline" className="w-full rounded-full gap-2" data-testid="go-to-invoice-btn">
                  <Receipt className="h-4 w-4" /> Ver Factura y Pagos antes de Check-out
                </Button>
              </Link>
            </div>
          )}

          {wizardAction === 'checkout' && wizardStep === 2 && (
            <div className="space-y-4 animate-fade-in text-center">
              <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
                <LogOut className="h-10 w-10 text-slate-600" />
              </div>
              <h3 className="font-heading text-2xl font-bold">Confirmar Check-out</h3>
              <p className="text-muted-foreground">Se registrará la salida de <strong>{wizardDialog?.guest_name}</strong></p>
            </div>
          )}

          {/* CANCEL flow */}
          {wizardAction === 'cancel' && (
            <div className="space-y-4 animate-fade-in text-center">
              <div className="h-20 w-20 rounded-full bg-red-100 flex items-center justify-center mx-auto">
                <XCircle className="h-10 w-10 text-red-600" />
              </div>
              <h3 className="font-heading text-2xl font-bold">Cancelar Reserva</h3>
              <p className="text-muted-foreground">¿Está seguro de cancelar la reserva de <strong>{wizardDialog?.guest_name}</strong>?</p>
              <p className="text-xs text-muted-foreground">La habitación asignada será liberada (si aplica).</p>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            {wizardStep > 1 && getMaxSteps() > 1 && (
              <Button variant="ghost" onClick={() => setWizardStep(s => s - 1)} className="rounded-full gap-1" data-testid="wizard-back-btn">
                <ArrowLeft className="h-4 w-4" /> Atrás
              </Button>
            )}
            <div className="flex-1" />
            <Button variant="outline" onClick={() => setWizardDialog(null)} className="rounded-full">Cancelar</Button>
            {wizardStep < getMaxSteps() ? (
              <Button onClick={() => setWizardStep(s => s + 1)} className="rounded-full gap-1" data-testid="wizard-next-btn">
                Siguiente <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleWizardComplete}
                className={`rounded-full ${wizardAction === 'cancel' ? 'bg-destructive hover:bg-destructive/90' : ''}`}
                data-testid="wizard-confirm-btn">
                {wizardAction === 'confirm' && 'Confirmar Reserva'}
                {wizardAction === 'checkin' && 'Registrar Check-in'}
                {wizardAction === 'checkout' && 'Registrar Check-out'}
                {wizardAction === 'cancel' && 'Sí, Cancelar'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
