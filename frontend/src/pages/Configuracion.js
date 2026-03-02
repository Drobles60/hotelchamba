import { useState, useEffect, useCallback } from 'react';
import api, { hexToHSL, applyThemeColors } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Settings, Save, Moon, Sun, Palette, Image, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';
import { Switch } from '../components/ui/switch';

const DEFAULT_PRIMARY = '#4F46E5';
const DEFAULT_SECONDARY = '#7C3AED';


export default function Configuracion() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    api.get('/settings').then(r => { setSettings(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { id, ...payload } = settings;
      const { data } = await api.put('/settings', payload);
      setSettings(data);

      applyThemeColors(data);
      toast.success('Configuración guardada');
    } catch (err) {
      console.error('Save error:', err);
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        toast.error(detail[0]?.msg || 'Error de validación');
      } else {
        toast.error(detail || 'Error al guardar');
      }
    } finally { setSaving(false); }
  };

  const handleColorChange = useCallback((field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
    // Live preview
    const hsl = hexToHSL(value);
    if (hsl) {
      const varName = field === 'primary_color' ? '--primary' : '--secondary';
      document.documentElement.style.setProperty(varName, hsl);
    }
  }, []);

  const resetColors = () => {
    setSettings(prev => ({ ...prev, primary_color: '', secondary_color: '' }));
    document.documentElement.style.removeProperty('--primary');
    document.documentElement.style.removeProperty('--secondary');
    toast.info('Colores restaurados a los valores por defecto');
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!settings) return null;

  return (
    <div className="space-y-6" data-testid="configuracion-page">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">Configuración</h1>
          <p className="text-muted-foreground">Configuración general del hotel</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="rounded-full" data-testid="save-settings-btn">
          <Save className="h-4 w-4 mr-2" /> {saving ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hotel Data */}
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg flex items-center gap-2"><Settings className="h-5 w-5" /> Datos del Hotel</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nombre del Hotel</Label>
              <Input value={settings.hotel_name} onChange={(e) => setSettings({ ...settings, hotel_name: e.target.value })} data-testid="hotel-name-input" />
            </div>
            <div>
              <Label>Moneda</Label>
              <Input value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} data-testid="currency-input" />
            </div>
            <div>
              <Label>Tasa de Impuesto (%)</Label>
              <Input type="number" step="0.1" value={settings.tax_rate} onChange={(e) => setSettings({ ...settings, tax_rate: parseFloat(e.target.value) || 0 })} data-testid="tax-rate-input" />
            </div>
            <div>
              <Label>Dirección</Label>
              <Input value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} placeholder="Ej: Calle 10 # 5-20" />
            </div>
          </CardContent>
        </Card>

        {/* Contact & Socials */}
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg">Contacto y Redes</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Teléfono</Label>
                <Input value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} placeholder="+57 300..." />
              </div>
              <div>
                <Label>Email de Contacto</Label>
                <Input value={settings.email || ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} placeholder="contacto@hotel.com" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <Label>Instagram (URL)</Label>
                <Input value={settings.instagram_url || ''} onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })} placeholder="https://instagram.com/..." />
              </div>
              <div>
                <Label>Facebook (URL)</Label>
                <Input value={settings.facebook_url || ''} onChange={(e) => setSettings({ ...settings, facebook_url: e.target.value })} placeholder="https://facebook.com/..." />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Schedules & Policies */}
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg">Horarios y Políticas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Hora de Check-in</Label>
                <Input type="time" value={settings.check_in_time} onChange={(e) => setSettings({ ...settings, check_in_time: e.target.value })} data-testid="checkin-time-input" />
              </div>
              <div>
                <Label>Hora de Check-out</Label>
                <Input type="time" value={settings.check_out_time} onChange={(e) => setSettings({ ...settings, check_out_time: e.target.value })} data-testid="checkout-time-input" />
              </div>
            </div>
            <div>
              <Label>Política de Cancelación</Label>
              <Input value={settings.cancellation_policy} onChange={(e) => setSettings({ ...settings, cancellation_policy: e.target.value })} data-testid="cancel-policy-input" />
            </div>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg flex items-center gap-2">Apariencia</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  <Label className="text-base">Modo Noche</Label>
                </div>
                <p className="text-sm text-muted-foreground">Cambia el tema a oscuro para ambientes con poca luz</p>
              </div>
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={(v) => setTheme(v ? 'dark' : 'light')}
                data-testid="dark-mode-switch"
              />
            </div>
          </CardContent>
        </Card>

        {/* Color Customization */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-heading text-lg flex items-center gap-2"><Palette className="h-5 w-5" /> Personalización de Colores</CardTitle>
              <Button variant="ghost" size="sm" onClick={resetColors} className="text-xs text-muted-foreground gap-1.5">
                <RotateCcw className="h-3 w-3" /> Restaurar
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-muted-foreground">Escoge los colores principales de la interfaz. Los cambios se previsualizan en tiempo real.</p>

            <div className="grid grid-cols-2 gap-4">
              {/* Primary Color */}
              <div className="space-y-2">
                <Label>Color Primario</Label>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="color"
                      value={settings.primary_color || DEFAULT_PRIMARY}
                      onChange={(e) => handleColorChange('primary_color', e.target.value)}
                      className="h-12 w-12 rounded-xl border-2 border-border cursor-pointer appearance-none bg-transparent [&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
                      data-testid="primary-color-input"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Input
                      value={settings.primary_color || DEFAULT_PRIMARY}
                      onChange={(e) => handleColorChange('primary_color', e.target.value)}
                      placeholder="#4F46E5"
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Botones, enlaces y acentos principales</p>
              </div>

              {/* Secondary Color */}
              <div className="space-y-2">
                <Label>Color Secundario</Label>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="color"
                      value={settings.secondary_color || DEFAULT_SECONDARY}
                      onChange={(e) => handleColorChange('secondary_color', e.target.value)}
                      className="h-12 w-12 rounded-xl border-2 border-border cursor-pointer appearance-none bg-transparent [&::-webkit-color-swatch-wrapper]:p-0.5 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
                      data-testid="secondary-color-input"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Input
                      value={settings.secondary_color || DEFAULT_SECONDARY}
                      onChange={(e) => handleColorChange('secondary_color', e.target.value)}
                      placeholder="#7C3AED"
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Acentos secundarios y gradientes</p>
              </div>
            </div>

            {/* Preview */}
            <div className="p-4 rounded-xl border border-border/50 bg-muted/10 space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Vista Previa</p>
              <div className="flex items-center gap-3 flex-wrap">
                <Button size="sm" className="rounded-full">Botón Primario</Button>
                <Button size="sm" variant="outline" className="rounded-full">Botón Outline</Button>
                <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground text-xs font-bold">A</span>
                </div>
                <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center">
                  <span className="text-secondary-foreground text-xs font-bold">B</span>
                </div>
                <div className="h-6 rounded-full bg-gradient-to-r from-primary to-secondary w-24" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Logo for Invoice */}
        <Card>
          <CardHeader><CardTitle className="font-heading text-lg flex items-center gap-2"><Image className="h-5 w-5" /> Logo para Factura</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Este logo aparecerá en el encabezado de las facturas PDF exportadas.</p>
            <div>
              <Label>URL del Logo</Label>
              <Input value={settings.logo_url || ''} onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })} placeholder="https://ejemplo.com/mi-logo.png" />
            </div>
            {settings.logo_url && (
              <div className="p-4 rounded-xl border border-border/50 bg-muted/10 flex flex-col items-center gap-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Vista Previa del Logo</p>
                <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
                  <img
                    src={settings.logo_url}
                    alt="Logo del hotel"
                    className="max-h-20 max-w-[200px] object-contain"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Recomendado: imagen PNG o SVG con fondo transparente, max 300x100px</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
