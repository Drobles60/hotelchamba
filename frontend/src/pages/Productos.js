import { useState, useEffect } from 'react';
import api, { formatCOP } from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Edit2, Trash2, Package, Coffee, UtensilsCrossed, Shirt, Car } from 'lucide-react';
import { toast } from 'sonner';

const categories = [
  { value: 'minibar', label: 'Minibar', icon: Coffee },
  { value: 'restaurante', label: 'Restaurante', icon: UtensilsCrossed },
  { value: 'lavanderia', label: 'Lavandería', icon: Shirt },
  { value: 'room_service', label: 'Room Service', icon: Package },
  { value: 'otros', label: 'Otros', icon: Car },
];

export default function Productos() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'minibar', price: 0, description: '', is_active: true });

  const fetch = () => {
    setLoading(true);
    api.get('/products?active_only=false')
      .then(r => {
        console.log("Products received:", r.data);
        setProducts(r.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching products:", err);
        setLoading(false);
      });
  };
  useEffect(() => { fetch(); }, []);

  const openCreate = () => { setForm({ name: '', category: 'minibar', price: 0, description: '', is_active: true }); setDialog('create'); };
  const openEdit = (p) => { setForm({ name: p.name, category: p.category, price: p.price, description: p.description, is_active: p.is_active }); setDialog(p.id); };

  const handleSave = async () => {
    if (!form.name || !form.price) { toast.error('Complete nombre y precio'); return; }
    try {
      if (dialog === 'create') { await api.post('/products', form); toast.success('Producto creado'); }
      else { await api.put(`/products/${dialog}`, form); toast.success('Producto actualizado'); }
      setDialog(null); fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    try { await api.delete(`/products/${id}`); toast.success('Eliminado'); fetch(); } catch { toast.error('Error'); }
  };

  const grouped = {};
  products.forEach(p => {
    const cat = p.category || 'otros';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(p);
  });

  return (
    <div className="space-y-6" data-testid="productos-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Productos y Servicios</h1>
          <p className="text-muted-foreground">{products.length} productos en catálogo</p>
        </div>
        <Button onClick={openCreate} className="rounded-full px-6 shadow-indigo-200 shadow-lg hover:shadow-indigo-300 transition-all">
          <Plus className="h-4 w-4 mr-2" /> Nuevo Producto
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-8">
          {Object.keys(grouped).length === 0 && (
            <div className="text-center py-20 bg-muted/20 rounded-3xl border-2 border-dashed border-muted">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
              <p className="text-muted-foreground font-medium">No hay productos disponibles.</p>
            </div>
          )}

          {Object.keys(grouped).sort().map(catValue => {
            const catInfo = categories.find(c => c.value === catValue) || {
              value: catValue,
              label: catValue.charAt(0).toUpperCase() + catValue.slice(1),
              icon: Package
            };
            const items = grouped[catValue];
            const CatIcon = catInfo.icon;

            return (
              <div key={catValue} className="animate-fade-in group">
                <div className="flex items-center gap-3 mb-4 px-2">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                    <CatIcon className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <h2 className="font-heading text-lg font-bold">{catInfo.label}</h2>
                  <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{items.length}</span>
                </div>

                <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-muted/30 border-b border-border">
                          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Nombre</th>
                          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Descripción</th>
                          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Precio</th>
                          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Estado</th>
                          <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {items.map((p) => (
                          <tr key={p.id} className={`hover:bg-primary/5 transition-colors ${!p.is_active ? 'opacity-60 grayscale' : ''}`}>
                            <td className="px-6 py-4 font-bold text-sm">{p.name}</td>
                            <td className="px-6 py-4 text-xs text-muted-foreground max-w-xs "><div className="truncate">{p.description || '-'}</div></td>
                            <td className="px-6 py-4 font-black text-sm text-primary">{formatCOP(p.price)}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-tighter ${p.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${p.is_active ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
                                {p.is_active ? 'Activo' : 'Inactivo'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10 hover:text-primary rounded-lg" onClick={() => openEdit(p)}><Edit2 className="h-3.5 w-3.5" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive rounded-lg" onClick={() => handleDelete(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="rounded-3xl border-0 shadow-2xl">
          <DialogHeader><DialogTitle className="font-heading text-2xl font-bold">{dialog === 'create' ? 'Nuevo Producto' : 'Editar Producto'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label className="text-xs font-bold uppercase">Nombre del Producto</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border-2 focus:border-primary transition-all" /></div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase">Categoría</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="rounded-xl border-2"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl border-0 shadow-xl">{categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label className="text-xs font-bold uppercase">Precio (COP)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} className="rounded-xl border-2 focus:border-primary font-bold text-primary" /></div>
            <div className="space-y-2"><Label className="text-xs font-bold uppercase">Descripción Opcional</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-xl border-2" /></div>
            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
              <Label className="font-bold text-sm">Disponibilidad del producto</Label>
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialog(null)} className="rounded-full px-6">Cancelar</Button>
            <Button onClick={handleSave} className="rounded-full px-8 shadow-indigo-100 shadow-lg">Guardar Producto</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
