import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Hotel, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Complete todos los campos'); return; }
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Bienvenido a Casa Alma');
      navigate('/habitaciones');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel - branding */}
      <div
        className="hidden lg:flex lg:w-1/2 xl:w-3/5 relative flex-col justify-between p-12"
        style={{
          background: 'linear-gradient(135deg, hsl(224 71% 4%) 0%, hsl(234 60% 18%) 50%, hsl(258 50% 22%) 100%)',
        }}
      >
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: 'radial-gradient(circle, hsl(234 89% 60%), transparent)' }} />
        <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full opacity-10 blur-3xl" style={{ background: 'radial-gradient(circle, hsl(258 90% 66%), transparent)' }} />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
            <Hotel className="h-5 w-5 text-white" strokeWidth={1.5} />
          </div>
          <div>
            <span className="font-heading font-bold text-white text-lg">Casa Alma</span>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mt-0.5">Hotel Management</p>
          </div>
        </div>

        {/* Center content */}
        <div className="relative space-y-6">
          <div className="space-y-2">
            <h1 className="font-heading text-4xl xl:text-5xl font-bold text-white leading-tight">
              Gestión hotelera<br />
              <span style={{ background: 'linear-gradient(135deg, hsl(234 89% 75%), hsl(258 90% 80%))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                inteligente
              </span>
            </h1>
            <p className="text-white/55 text-base leading-relaxed max-w-sm">
              Administra reservas, habitaciones, tarifas y facturación desde un solo lugar.
            </p>
          </div>

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2">
            {['Reservas en tiempo real', 'Facturación integrada', 'Tablero de habitaciones'].map(f => (
              <span key={f} className="text-xs font-medium px-3 py-1.5 rounded-full bg-white/10 text-white/70 border border-white/10">
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="relative text-xs text-white/30">© 2025 Casa Alma · Todos los derechos reservados</p>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-sm animate-fade-in-up" data-testid="login-card">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Hotel className="h-4 w-4 text-primary" strokeWidth={1.5} />
            </div>
            <span className="font-heading font-bold">Casa Alma</span>
          </div>

          <div className="mb-8">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">Iniciar sesión</h2>
            <p className="text-sm text-muted-foreground mt-1">Ingresa tus credenciales para continuar</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@casaalma.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl"
                data-testid="login-email-input"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 rounded-xl pr-11"
                  data-testid="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-11 rounded-xl font-medium gap-2"
              disabled={loading}
              data-testid="login-submit-btn"
              style={{ background: 'linear-gradient(135deg, hsl(234 89% 60%), hsl(258 90% 66%))' }}
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Ingresando...
                </>
              ) : (
                <>
                  Ingresar
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Sistema de gestión hotelera · Casa Alma
          </p>
        </div>
      </div>
    </div>
  );
}
