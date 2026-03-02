import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Label } from '../components/ui/label';
import { ArrowLeft, BedDouble, Layers, Save, Star, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Input } from '../components/ui/input';

const statusStyles = {
  disponible: 'bg-emerald-100 text-emerald-700',
  reservada: 'bg-blue-100 text-blue-700',
  ocupada: 'bg-primary/15 text-primary',
  limpieza: 'bg-amber-100 text-amber-700',
  mantenimiento: 'bg-red-100 text-red-700',
};

export default function HabitacionDetalle() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [room, setRoom] = useState(null);
  const [allAmenities, setAllAmenities] = useState([]);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [guestDialog, setGuestDialog] = useState(false);
  const [pendingStatus, setPendingStatus] = useState('');
  const [guestCount, setGuestCount] = useState(1);

  useEffect(() => {
    Promise.all([
      api.get(`/rooms/${id}`),
      api.get('/amenities'),
    ]).then(([roomRes, amenRes]) => {
      setRoom(roomRes.data);
      setAllAmenities(amenRes.data);
      setSelectedAmenities(roomRes.data.amenities?.map(a => a.id) || []);
      setStatus(roomRes.data.status);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const toggleAmenity = (amenityId) => {
    setSelectedAmenities(prev =>
      prev.includes(amenityId) ? prev.filter(a => a !== amenityId) : [...prev, amenityId]
    );
  };

  const saveAmenities = async () => {
    try {
      await api.put(`/rooms/${id}/amenities`, { amenity_ids: selectedAmenities });
      toast.success('Amenities actualizados');
    } catch { toast.error('Error al guardar amenities'); }
  };

  const updateStatus = async (newStatus, guests = null) => {
    if (newStatus === 'ocupada' && guests === null) {
      setPendingStatus(newStatus);
      setGuestCount(room.capacity || 1);
      setGuestDialog(true);
      return;
    }

    try {
      await api.put(`/rooms/${id}/status`, {
        status: newStatus,
        guest_count: guests
      });
      setStatus(newStatus);
      setRoom(prev => ({ ...prev, current_guests: guests }));
      toast.success('Estado actualizado');
      setGuestDialog(false);
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!room) return <p className="text-center py-10 text-muted-foreground">Habitación no encontrada</p>;

  return (
    <div className="space-y-6" data-testid="room-detail-page">
      <div className="flex items-center gap-4">
        <Link to="/habitaciones"><Button variant="ghost" size="icon" className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button></Link>
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Habitación {room.number}</h1>
          <p className="text-muted-foreground">Piso {room.floor} · {room.room_type?.name || 'Sin tipo'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="font-heading text-lg flex items-center gap-2"><BedDouble className="h-5 w-5" /> Información</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Número</span><span className="font-semibold">{room.number}</span></div>
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Piso</span><span className="font-semibold">{room.floor}</span></div>
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Tipo</span><span className="font-semibold">{room.room_type?.name || '—'}</span></div>
            <div className="flex justify-between"><span className="text-sm text-muted-foreground">Capacidad</span><span className="font-semibold">{room.capacity} personas</span></div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Estado</span>
              <Badge className={`${statusStyles[status]} border-0`}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>
            </div>
            <div>
              <Label className="text-sm">Cambiar Estado</Label>
              <Select value={status} onValueChange={updateStatus}>
                <SelectTrigger data-testid="room-status-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="disponible">Disponible</SelectItem>
                  <SelectItem value="reservada">Reservada</SelectItem>
                  <SelectItem value="ocupada">Ocupada</SelectItem>
                  <SelectItem value="limpieza">Limpieza</SelectItem>
                  <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {room.amenities_from_type && (
              <p className="text-xs text-muted-foreground bg-muted p-2 rounded">Amenities heredados del tipo de habitación. Personalice asignando amenities específicos.</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-heading text-lg flex items-center gap-2"><Star className="h-5 w-5" /> Amenities / Inventario</CardTitle>
              {isAdmin && (
                <Button onClick={saveAmenities} size="sm" className="rounded-full" data-testid="save-amenities-btn">
                  <Save className="h-4 w-4 mr-2" /> Guardar
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {allAmenities.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">No hay amenities registrados. <Link to="/amenities" className="text-primary hover:underline">Crear amenities</Link></p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allAmenities.map((am) => (
                  <div key={am.id} className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${selectedAmenities.includes(am.id) ? 'border-primary/30 bg-primary/5' : 'border-border'}`}
                    data-testid={`amenity-check-${am.id}`}>
                    <Checkbox checked={selectedAmenities.includes(am.id)} onCheckedChange={() => toggleAmenity(am.id)}
                      disabled={!isAdmin} id={`am-${am.id}`} />
                    <label htmlFor={`am-${am.id}`} className="flex-1 cursor-pointer">
                      <p className="text-sm font-medium">{am.name}</p>
                      <p className="text-xs text-muted-foreground">{am.description}</p>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={guestDialog} onOpenChange={setGuestDialog}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Registrar Ingreso
            </DialogTitle>
            <DialogDescription>
              Indique cuántas personas ingresan a la habitación {room.number}.
            </DialogDescription>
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
              <p className="text-[10px] text-muted-foreground text-center">Capacidad sugerida: {room.capacity} personas</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGuestDialog(false)} className="rounded-full">Cancelar</Button>
            <Button onClick={() => updateStatus(pendingStatus, guestCount)} className="rounded-full px-8">Confirmar Ingreso</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
