import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { formatCOP } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from './ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './ui/command';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { Textarea } from './ui/textarea';
import {
  BedDouble, User, CalendarDays, CheckCircle, Clock, Sparkles, Wrench,
  ShoppingCart, ClipboardList, Receipt, CreditCard, Plus, Trash2, Banknote,
  Wallet, DollarSign, Coffee, UtensilsCrossed, Shirt, Package, Car,
  UserPlus, FileText, Phone, Mail, IdCard, Globe, X, Save, LogIn, Users,
  Check, ChevronsUpDown
} from 'lucide-react';
import { toast } from 'sonner';

const statusConfig = {
  disponible: { color: 'bg-emerald-500', lightBg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Disponible', icon: CheckCircle },
  reservada: { color: 'bg-amber-500', lightBg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Reservada', icon: Clock },
  ocupada: { color: 'bg-red-500', lightBg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Ocupada', icon: User },
  limpieza: { color: 'bg-indigo-500', lightBg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', label: 'Limpieza', icon: Sparkles },
  mantenimiento: { color: 'bg-purple-500', lightBg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', label: 'Mantenimiento', icon: Wrench },
};

const catIcons = { minibar: Coffee, restaurante: UtensilsCrossed, lavanderia: Shirt, room_service: Package, otros: Car };

const hkStatusConfig = {
  pendiente: { label: 'Pendiente', color: 'bg-amber-100 text-amber-700' },
  en_proceso: { label: 'En Proceso', color: 'bg-blue-100 text-blue-700' },
  finalizado: { label: 'Finalizado', color: 'bg-emerald-100 text-emerald-700' },
};

// ===== TAB: CHECK-IN / FORMULARIO CLIENTE =====
function TabCheckin({ room, onRoomUpdate }) {
  const [loading, setLoading] = useState(false);
  const [roomTypes, setRoomTypes] = useState([]);
  const [form, setForm] = useState({
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    guest_document_type: 'CC',
    guest_document_number: '',
    check_in: new Date().toISOString().split('T')[0],
    check_out: '',
    notes: '',
    room_type_id: room.room_type_id || '',
    room_id: room.id,
    total_price: 0,
    guest_count: room.capacity || 1
  });

  useEffect(() => {
    api.get('/room-types').then(r => setRoomTypes(r.data)).catch(() => { });
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setForm(f => ({ ...f, check_out: tomorrow.toISOString().split('T')[0] }));
  }, [room.capacity]);

  useEffect(() => {
    if (room.current_reservation) {
      const res = room.current_reservation;
      setForm(f => ({
        ...f,
        guest_name: res.guest_name || '',
        guest_email: res.guest_email || '',
        guest_phone: res.guest_phone || '',
        guest_document_type: res.guest_document_type || 'CC',
        guest_document_number: res.guest_document_number || '',
        check_in: res.check_in || f.check_in,
        check_out: res.check_out || f.check_out,
      }));
    }
  }, [room]);

  const handleSubmit = async () => {
    if (!form.guest_name || !form.check_in || !form.check_out) {
      toast.error('Complete los campos obligatorios');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/reservations', {
        ...form,
        room_type_id: room.room_type_id,
        room_id: room.id
      });
      await api.put(`/reservations/${res.data.id}/status`, {
        status: 'en_curso',
        room_id: room.id,
        guest_count: form.guest_count
      });
      toast.success('Check-in realizado exitosamente');
      onRoomUpdate?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al realizar check-in');
    } finally {
      setLoading(false);
    }
  };

  const capacityExceeded = form.guest_count > room.capacity;

  const handleCheckInChange = (e) => {
    const newCheckIn = e.target.value;
    let updates = { check_in: newCheckIn };
    if (newCheckIn && form.check_out && new Date(newCheckIn) >= new Date(form.check_out)) {
      const nextDay = new Date(newCheckIn);
      nextDay.setDate(nextDay.getDate() + 1);
      updates.check_out = nextDay.toISOString().split('T')[0];
    }
    setForm(f => ({ ...f, ...updates }));
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const minCheckOutStr = form.check_in ? (() => {
    const d = new Date(form.check_in);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  })() : todayStr;

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-checkin">
      {hasReservation ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle className="h-5 w-5" />
            <span className="font-semibold">Huésped Registrado</span>
          </div>
          <p className="text-sm text-emerald-600 mt-1">Esta habitación ya tiene un huésped activo</p>
        </div>
      ) : (
        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4">
          <div className="flex items-center gap-2 text-blue-700">
            <UserPlus className="h-5 w-5" />
            <span className="font-semibold">Nuevo Check-in</span>
          </div>
          <p className="text-sm text-blue-600 mt-1">Complete los datos del huésped</p>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Label className="flex items-center gap-2"><User className="h-4 w-4" /> Nombre del Huésped *</Label>
          <Input
            value={form.guest_name}
            onChange={(e) => setForm({ ...form, guest_name: e.target.value })}
            placeholder="Nombre completo"
            disabled={hasReservation}
            data-testid="guest-name-input"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label className="flex items-center gap-2"><IdCard className="h-4 w-4" /> Tipo Doc.</Label>
            <Select value={form.guest_document_type} onValueChange={(v) => setForm({ ...form, guest_document_type: v })} disabled={hasReservation}>
              <SelectTrigger data-testid="doc-type-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CC">CC</SelectItem>
                <SelectItem value="CE">CE</SelectItem>
                <SelectItem value="PP">Pasaporte</SelectItem>
                <SelectItem value="NIT">NIT</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label>Número de Documento *</Label>
            <Input
              value={form.guest_document_number}
              onChange={(e) => setForm({ ...form, guest_document_number: e.target.value })}
              placeholder="123456789"
              disabled={hasReservation}
              data-testid="doc-number-input"
            />
          </div>
        </div>

        {!hasReservation && (
          <div>
            <Label className="flex items-center gap-2"><Users className="h-4 w-4" /> Cantidad de Personas *</Label>
            <Input
              type="number"
              min="1"
              value={form.guest_count}
              onChange={(e) => setForm({ ...form, guest_count: parseInt(e.target.value) || 1 })}
              className={`rounded-xl ${capacityExceeded ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
            />
            {capacityExceeded && (
              <p className="text-xs text-red-500 mt-1 font-medium">La cantidad de personas excede la capacidad máxima ({room.capacity})</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="flex items-center gap-2"><Phone className="h-4 w-4" /> Teléfono</Label>
            <Input
              value={form.guest_phone}
              onChange={(e) => setForm({ ...form, guest_phone: e.target.value })}
              placeholder="+57 300 123 4567"
              disabled={hasReservation}
              data-testid="guest-phone-input"
            />
          </div>
          <div>
            <Label className="flex items-center gap-2"><Mail className="h-4 w-4" /> Email</Label>
            <Input
              value={form.guest_email}
              onChange={(e) => setForm({ ...form, guest_email: e.target.value })}
              placeholder="correo@ejemplo.com"
              disabled={hasReservation}
              data-testid="guest-email-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Check-in *</Label>
            <Input
              type="date"
              min={todayStr}
              value={form.check_in}
              onChange={handleCheckInChange}
              disabled={hasReservation}
              data-testid="checkin-date-input"
            />
          </div>
          <div>
            <Label className="flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Check-out *</Label>
            <Input
              type="date"
              min={minCheckOutStr}
              value={form.check_out}
              onChange={(e) => setForm({ ...form, check_out: e.target.value })}
              disabled={hasReservation}
              data-testid="checkout-date-input"
            />
          </div>
        </div>

        <div>
          <Label className="flex items-center gap-2"><FileText className="h-4 w-4" /> Notas</Label>
          <Textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Observaciones adicionales..."
            rows={2}
            disabled={hasReservation}
            data-testid="notes-input"
          />
        </div>

        {!hasReservation && (
          <Button
            onClick={handleSubmit}
            className="w-full rounded-xl h-12 text-base shadow-sm"
            disabled={loading || capacityExceeded}
            data-testid="checkin-submit-btn"
          >
            <LogIn className="h-5 w-5 mr-2" />
            {loading ? 'Procesando...' : 'Realizar Check-in'}
          </Button>
        )}
      </div>
    </div>
  );
}

// ===== TAB: RESUMEN =====
function TabResumen({ room, onStatusChange }) {
  const sc = statusConfig[room.status] || statusConfig.disponible;
  const StatusIcon = sc.icon;
  const res = room.current_reservation;

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-resumen">
      <div className={`rounded-xl p-4 ${sc.lightBg} ${sc.border} border`}>
        <div className="flex items-center gap-3 mb-3">
          <div className={`h-12 w-12 rounded-full ${sc.color} flex items-center justify-center`}>
            <StatusIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className={`font-bold text-xl ${sc.text}`}>{sc.label}</p>
            <p className="text-sm text-muted-foreground">Hab. {room.number} · Piso {room.floor}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm mt-4">
          <div className="bg-muted/50 rounded-lg p-3">
            <span className="text-muted-foreground text-xs">Tipo</span>
            <p className="font-semibold">{room.room_type?.name || '—'}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <span className="text-muted-foreground text-xs">Capacidad</span>
            <p className="font-semibold">{room.capacity} personas</p>
          </div>
          {room.current_guests > 0 && (
            <div className="bg-primary/10 rounded-lg p-3 col-span-2">
              <span className="text-primary text-xs font-bold uppercase tracking-tighter">Ocupación Actual</span>
              <p className="font-bold text-lg flex items-center gap-2"><Users className="h-5 w-5" /> {room.current_guests} Personas</p>
            </div>
          )}
        </div>
      </div>

      {res && (
        <div className="rounded-xl border p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <User className="h-5 w-5 text-primary" />
            <span className="font-semibold">Huésped Actual</span>
          </div>
          <div className="bg-muted/30 rounded-lg p-3">
            <p className="font-bold text-lg">{res.guest_name}</p>
            {res.guest_phone && <p className="text-sm text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{res.guest_phone}</p>}
            {res.guest_email && <p className="text-sm text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{res.guest_email}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 bg-muted/30 rounded-lg p-2">
              <CalendarDays className="h-4 w-4 text-emerald-600" />
              <div>
                <span className="text-xs text-muted-foreground">Check-in</span>
                <p className="font-medium">{res.check_in}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-muted/30 rounded-lg p-2">
              <CalendarDays className="h-4 w-4 text-red-500" />
              <div>
                <span className="text-xs text-muted-foreground">Check-out</span>
                <p className="font-medium">{res.check_out}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Cambiar Estado</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.entries(statusConfig).map(([key, cfg]) => {
            const Icon = cfg.icon;
            const isActive = room.status === key;
            return (
              <Button key={key} variant={isActive ? 'default' : 'outline'} size="sm"
                className={`gap-2 rounded-xl text-xs h-11 ${isActive ? cfg.color + ' text-white border-0' : ''}`}
                onClick={() => onStatusChange(key)} disabled={isActive}
                data-testid={`status-btn-${key}`}>
                <Icon className="h-4 w-4" /> {cfg.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ===== TAB: CONSUMOS =====
function TabConsumos({ room }) {
  const [consumptions, setConsumptions] = useState([]);
  const [total, setTotal] = useState(0);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [openBox, setOpenBox] = useState(false);

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/rooms/${room.id}/consumptions`),
      api.get('/products?active_only=true'),
    ]).then(([cr, pr]) => {
      setConsumptions(cr.data.items); setTotal(cr.data.total);
      setProducts(pr.data); setLoading(false);
    }).catch(() => setLoading(false));
  }, [room.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!selectedProduct) { toast.error('Seleccione un producto'); return; }
    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;
    try {
      await api.post(`/rooms/${room.id}/consumptions`, {
        product_id: product.id, product_name: product.name,
        quantity: qty, unit_price: product.price,
      });
      toast.success(`${product.name} agregado`);
      setSelectedProduct(''); setQty(1); fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    try { await api.delete(`/rooms/${room.id}/consumptions/${id}`); toast.success('Eliminado'); fetchData(); }
    catch { toast.error('Error'); }
  };

  const grouped = products.reduce((acc, p) => {
    if (!acc[p.category]) acc[p.category] = [];
    acc[p.category].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-consumos">
      <div className="rounded-xl border p-4 space-y-3">
        <p className="font-semibold text-sm flex items-center gap-2"><Plus className="h-4 w-4" /> Agregar Consumo</p>
        <Popover open={openBox} onOpenChange={setOpenBox}>
          <PopoverTrigger asChild>
            <Button variant="outline" role="combobox" aria-expanded={openBox} className="w-full justify-between font-normal text-left h-auto py-2.5">
              {selectedProduct ? (
                <span>{products.find(p => p.id === selectedProduct)?.name}</span>
              ) : (
                <span className="text-muted-foreground">Buscar producto...</span>
              )}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
            <Command>
              <CommandInput placeholder="Escriba para buscar..." />
              <CommandList>
                <CommandEmpty>No se encontraron productos.</CommandEmpty>
                {Object.entries(grouped).map(([cat, prods]) => (
                  <CommandGroup key={cat} heading={cat.toUpperCase()}>
                    {prods.map(p => (
                      <CommandItem
                        key={p.id}
                        value={p.name}
                        onSelect={() => {
                          setSelectedProduct(p.id);
                          setOpenBox(false);
                        }}
                      >
                        <Check className={`mr-2 h-4 w-4 ${selectedProduct === p.id ? 'opacity-100' : 'opacity-0'}`} />
                        <span className="flex-1">{p.name}</span>
                        <span className="text-muted-foreground ml-2 text-xs">{formatCOP(p.price)}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <div className="flex gap-2">
          <div className="flex-1">
            <Label className="text-xs">Precio Base</Label>
            <div className="h-10 px-3 py-2 bg-muted/50 rounded-md border border-transparent text-sm flex items-center">
              <span className="text-muted-foreground">
                {selectedProduct ? formatCOP(products.find(p => p.id === selectedProduct)?.price || 0) : '$0'}
              </span>
            </div>
          </div>
          <div className="w-24">
            <Label className="text-xs">Cant.</Label>
            <Input type="number" min="1" value={qty} onChange={(e) => setQty(parseInt(e.target.value) || 1)} data-testid="consumption-qty" />
          </div>
          <div className="flex-1 flex items-end">
            <Button onClick={handleAdd} className="w-full rounded-xl" data-testid="add-consumption-btn">
              <ShoppingCart className="h-4 w-4 mr-2" /> Agregar
            </Button>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="font-semibold text-sm">Consumos Registrados</p>
          <Badge variant="outline" className="text-primary font-bold text-sm px-3 py-1">{formatCOP(total)}</Badge>
        </div>
        {loading ? (
          <div className="flex justify-center py-6"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>
        ) : consumptions.length === 0 ? (
          <div className="text-center py-8 bg-muted/20 rounded-xl">
            <ShoppingCart className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">Sin consumos registrados</p>
          </div>
        ) : (
          <div className="space-y-2">
            {consumptions.map(c => {
              const CatIcon = catIcons[c.category] || Package;
              return (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 group" data-testid={`consumption-${c.id}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <CatIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{c.product_name}</p>
                      <p className="text-xs text-muted-foreground">{c.quantity} x {formatCOP(c.unit_price)} · {new Date(c.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{formatCOP(c.total)}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 text-destructive"
                      onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== TAB: HOUSEKEEPING =====
function TabHousekeeping({ room }) {
  const [hk, setHk] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(() => {
    api.get(`/rooms/${room.id}/housekeeping`).then(r => { setHk(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [room.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const changeStatus = async (status) => {
    try {
      await api.patch(`/rooms/${room.id}/housekeeping`, { status });
      toast.success(`Estado actualizado a: ${hkStatusConfig[status]?.label}`);
      fetchData();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>;

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-housekeeping">
      <div className="rounded-xl border p-4">
        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Estado de Limpieza</p>
        <Badge className={`${hkStatusConfig[hk?.status]?.color || ''} border-0 text-base px-5 py-2.5`}>
          {hkStatusConfig[hk?.status]?.label || hk?.status}
        </Badge>
        {hk?.updated_by && <p className="text-xs text-muted-foreground mt-3">Última actualización: {hk.updated_by}</p>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {Object.entries(hkStatusConfig).map(([key, cfg]) => (
          <Button key={key} variant={hk?.status === key ? 'default' : 'outline'}
            className={`rounded-xl text-sm h-14 ${hk?.status === key ? '' : ''}`}
            onClick={() => changeStatus(key)} disabled={hk?.status === key}
            data-testid={`hk-status-${key}`}>
            {cfg.label}
          </Button>
        ))}
      </div>

      <div>
        <p className="font-semibold text-sm mb-3">Historial de Limpieza</p>
        {(!hk?.history || hk.history.length === 0) ? (
          <div className="text-center py-6 bg-muted/20 rounded-xl">
            <ClipboardList className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">Sin historial</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {[...hk.history].reverse().map((h, i) => (
              <div key={i} className="flex items-start gap-3 text-sm p-3 rounded-lg bg-muted/30">
                <div className={`h-3 w-3 rounded-full mt-1 ${hkStatusConfig[h.status]?.color?.split(' ')[0] || 'bg-muted'}`} />
                <div>
                  <p><span className="font-medium">{h.changed_by_name}</span> → <Badge variant="outline" className="text-xs ml-1">{hkStatusConfig[h.status]?.label}</Badge></p>
                  <p className="text-xs text-muted-foreground">{new Date(h.changed_at).toLocaleString('es-CO')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== TAB: FACTURA =====
function TabFactura({ room }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const resId = room.current_reservation?.id;
    if (!resId) { setLoading(false); return; }
    api.get(`/invoices/${resId}`).then(r => { setInvoice(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [room]);

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>;
  if (!room.current_reservation) return (
    <div className="text-center py-10 bg-muted/20 rounded-xl">
      <Receipt className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
      <p className="text-muted-foreground">No hay reserva activa para facturar</p>
    </div>
  );
  if (!invoice) return <p className="text-center text-sm text-muted-foreground py-8">Error cargando factura</p>;

  const invoiceStatus = { pendiente: 'bg-amber-100 text-amber-700', parcial: 'bg-blue-100 text-blue-700', pagado: 'bg-emerald-100 text-emerald-700' };

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-factura">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Factura #{invoice.id?.slice(0, 8).toUpperCase()}</p>
        <Badge className={`${invoiceStatus[invoice.status] || ''} border-0`}>{invoice.status?.charAt(0).toUpperCase() + invoice.status?.slice(1)}</Badge>
      </div>

      <div className="space-y-1 bg-muted/20 rounded-xl p-3">
        {invoice.line_items?.map((item, i) => (
          <div key={i} className="flex justify-between text-sm py-2 px-2 rounded hover:bg-muted/50">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground text-xs bg-muted px-2 py-0.5 rounded">{item.quantity}x</span>
              <span className="truncate">{item.description}</span>
            </div>
            <span className="font-medium shrink-0 ml-2">{formatCOP(item.total)}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">Alojamiento</span><span>{formatCOP(invoice.room_subtotal)}</span></div>
        {(invoice.consumptions_subtotal || 0) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Consumos</span><span>{formatCOP(invoice.consumptions_subtotal)}</span></div>}
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCOP(invoice.subtotal)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">IVA ({invoice.tax_rate}%)</span><span>{formatCOP(invoice.tax_amount)}</span></div>
        {invoice.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Descuento</span><span>-{formatCOP(invoice.discount)}</span></div>}
        <Separator />
        <div className="flex justify-between font-bold text-lg"><span>Total</span><span className="text-primary">{formatCOP(invoice.total)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Pagado</span><span className="text-emerald-600 font-semibold">{formatCOP(invoice.paid)}</span></div>
        <div className="flex justify-between font-bold"><span>Saldo</span><span className={invoice.balance > 0 ? 'text-destructive' : 'text-emerald-600'}>{formatCOP(invoice.balance)}</span></div>
      </div>

      <Button className="w-full rounded-xl" onClick={() => navigate(`/facturacion/${room.current_reservation.id}`)} data-testid="go-full-invoice-btn">
        <Receipt className="h-4 w-4 mr-2" /> Ver Factura Completa
      </Button>
    </div>
  );
}

// ===== TAB: PAGO =====
function TabPago({ room, onRoomUpdate }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('');
  const [amount, setAmount] = useState(0);
  const [paying, setPaying] = useState(false);

  const fetchInv = useCallback(() => {
    const resId = room.current_reservation?.id;
    if (!resId) { setLoading(false); return; }
    api.get(`/invoices/${resId}`).then(r => { setInvoice(r.data); setAmount(r.data.balance); setLoading(false); })
      .catch(() => setLoading(false));
  }, [room]);

  useEffect(() => { fetchInv(); }, [fetchInv]);

  const handlePay = async () => {
    if (!method) { toast.error('Debe seleccionar un método de pago'); return; }
    if (!amount || amount <= 0) { toast.error('Ingrese un monto'); return; }
    setPaying(true);
    try {
      await api.post('/invoices/payments', { invoice_id: invoice.id, method, amount, notes: '' });
      toast.success('Pago registrado exitosamente');
      fetchInv();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
    finally { setPaying(false); }
  };

  const handleCheckout = async () => {
    if (invoice && invoice.balance > 0) {
      toast.error('Hay saldo pendiente. Complete el pago antes del check-out.');
      return;
    }
    try {
      await api.put(`/reservations/${room.current_reservation.id}/status`, { status: 'finalizada' });
      toast.success('Check-out realizado. La habitación está disponible.');
      onRoomUpdate?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Error al realizar check-out');
    }
  };

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" /></div>;
  if (!room.current_reservation) return (
    <div className="text-center py-10 bg-muted/20 rounded-xl">
      <CreditCard className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
      <p className="text-muted-foreground">No hay reserva activa</p>
    </div>
  );
  if (!invoice) return <p className="text-center text-sm text-muted-foreground py-8">Sin factura</p>;

  const isPaid = invoice.status === 'pagado';

  return (
    <div className="space-y-5 animate-fade-in" data-testid="tab-pago">
      <div className={`rounded-xl p-5 text-center ${isPaid ? 'bg-emerald-50 border border-emerald-200' : 'bg-muted/30'}`}>
        <p className="text-xs text-muted-foreground uppercase mb-1">Saldo Pendiente</p>
        <p className={`text-4xl font-bold ${isPaid ? 'text-emerald-600' : invoice.balance > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
          {formatCOP(invoice.balance)}
        </p>
        <div className="h-2.5 rounded-full bg-muted overflow-hidden mt-4">
          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${invoice.total > 0 ? Math.min((invoice.paid / invoice.total) * 100, 100) : 0}%` }} />
        </div>
        <p className="text-xs text-muted-foreground mt-2">{formatCOP(invoice.paid)} de {formatCOP(invoice.total)}</p>
      </div>

      {!isPaid && invoice.balance > 0 && (
        <>
          <div>
            <Label className="text-xs uppercase tracking-wider">Método de Pago *</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className={!method ? "text-muted-foreground mt-2" : "mt-2"} data-testid="payment-method-select">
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

          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setAmount(invoice.balance)} data-testid="pay-full-btn">Total</Button>
            <Button variant="outline" className="rounded-xl" onClick={() => setAmount(Math.round(invoice.balance * 0.5))}>50%</Button>
            <Button variant="outline" className="rounded-xl" onClick={() => setAmount(Math.round(invoice.balance * 0.25))}>25%</Button>
          </div>

          <div>
            <Label>Monto (COP)</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="text-center text-2xl font-bold h-16" data-testid="pay-amount-input" />
          </div>

          <Button className="w-full rounded-xl h-14 text-lg" onClick={handlePay} disabled={paying} data-testid="confirm-pay-btn">
            <DollarSign className="h-5 w-5 mr-2" /> {paying ? 'Procesando...' : `Pagar ${formatCOP(amount)}`}
          </Button>
        </>
      )}

      {isPaid && (
        <>
          <div className="text-center py-4">
            <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
            <p className="font-heading text-xl font-bold text-emerald-600">Pago Completo</p>
          </div>
          <Button className="w-full rounded-xl h-14 text-lg bg-blue-600 hover:bg-blue-700" onClick={handleCheckout} data-testid="checkout-btn">
            <LogIn className="h-5 w-5 mr-2 rotate-180" /> Realizar Check-out
          </Button>
        </>
      )}
    </div>
  );
}

// ===== MAIN MODAL =====
export function RoomModal({ room, open, onClose, onRoomUpdate }) {
  const [activeTab, setActiveTab] = useState('checkin');
  const [guestDialog, setGuestDialog] = useState(false);
  const [pendingStatus, setPendingStatus] = useState('');
  const [guestCount, setGuestCount] = useState(1);

  useEffect(() => {
    if (open && room) {
      if (room.status === 'disponible' && !room.current_reservation) {
        setActiveTab('checkin');
      } else {
        setActiveTab('resumen');
      }
    }
  }, [open, room]);

  if (!room) return null;

  const sc = statusConfig[room.status] || statusConfig.disponible;

  const handleStatusChange = async (newStatus, guests = null) => {
    if (newStatus === 'ocupada' && guests === null) {
      setPendingStatus(newStatus);
      setGuestCount(room.capacity || 1);
      setGuestDialog(true);
      return;
    }

    try {
      await api.put(`/rooms/${room.id}/status`, {
        status: newStatus,
        guest_count: guests
      });
      toast.success(`Estado cambiado a ${statusConfig[newStatus]?.label}`);
      setGuestDialog(false);
      onRoomUpdate?.();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const tabs = [
    { value: 'checkin', label: 'Check-in', icon: UserPlus },
    { value: 'resumen', label: 'Resumen', icon: BedDouble },
    { value: 'consumos', label: 'Consumos', icon: ShoppingCart },
    { value: 'servicio', label: 'Limpieza', icon: Sparkles },
    { value: 'factura', label: 'Factura', icon: Receipt },
    { value: 'pago', label: 'Pago', icon: CreditCard },
  ];

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-4xl w-[95vw] h-[90vh] p-0 overflow-hidden flex flex-col" data-testid="room-modal">
          <div className={`${sc.color} text-white p-5 shrink-0`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <span className="text-3xl font-bold">{room.number}</span>
                </div>
                <div>
                  <h2 className="font-heading text-2xl font-bold">Habitación {room.number}</h2>
                  <p className="text-sm opacity-90">{room.room_type?.name || 'Sin tipo'} · Piso {room.floor} · {room.capacity} personas</p>
                </div>
              </div>
              <Badge className="bg-white/20 text-white border-0 text-sm px-3 py-1.5">
                {sc.label}
              </Badge>
            </div>
            {room.current_guest && (
              <div className="mt-4 flex items-center gap-2 bg-white/15 rounded-xl p-3 text-sm">
                <User className="h-5 w-5" />
                <span className="font-medium">{room.current_guest}</span>
              </div>
            )}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="w-full justify-start rounded-none border-b bg-background h-auto p-0 overflow-x-auto shrink-0">
              {tabs.map(tab => (
                <TabsTrigger key={tab.value} value={tab.value}
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent gap-2 px-5 py-4 text-sm"
                  data-testid={`modal-tab-${tab.value}`}>
                  <tab.icon className="h-4 w-4" /> {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <ScrollArea className="flex-1">
              <div className="p-6">
                <TabsContent value="checkin" className="mt-0"><TabCheckin room={room} onRoomUpdate={onRoomUpdate} /></TabsContent>
                <TabsContent value="resumen" className="mt-0"><TabResumen room={room} onStatusChange={handleStatusChange} /></TabsContent>
                <TabsContent value="consumos" className="mt-0"><TabConsumos room={room} /></TabsContent>
                <TabsContent value="servicio" className="mt-0"><TabHousekeeping room={room} /></TabsContent>
                <TabsContent value="factura" className="mt-0"><TabFactura room={room} /></TabsContent>
                <TabsContent value="pago" className="mt-0"><TabPago room={room} onRoomUpdate={onRoomUpdate} /></TabsContent>
              </div>
            </ScrollArea>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={guestDialog} onOpenChange={setGuestDialog}>
        <DialogContent className="rounded-3xl z-[100]">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Registrar Ingreso
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>Cantidad de Personas</Label>
              <Input
                type="number"
                min="1"
                max={room.capacity * 2}
                value={guestCount}
                onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
                className="text-lg font-bold text-center h-12 rounded-2xl border-2 focus:border-primary"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGuestDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={() => handleStatusChange(pendingStatus, guestCount)} className="rounded-full px-8">Confirmar Ingreso</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
