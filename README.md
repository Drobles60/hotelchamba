# Casa Alma - Hotel Management App

Sistema integral de gestión hotelera para "Casa Alma", diseñado para controlar reservas, disponibilidad de habitaciones, consumos, facturación y reportes financieros.

## 🚀 Tecnologías Utilizadas

### Frontend
- **React.js**: Biblioteca principal para construir la interfaz de usuario.
- **Tailwind CSS**: Framework de utilidades CSS para diseño rápido y responsivo.
- **shadcn/ui**: Componentes de UI accesibles y personalizables (Radix UI).
- **Lucide React**: Biblioteca de iconos consistentes y ligeros.
- **Recharts**: Para visualización de datos y reportes gráficos.
- **React Router**: Enrutamiento de la aplicación (SPA).
- **Sonner**: Notificaciones tipo toast modernas.

### Backend
- **Python 3.10+**: Lenguaje base del servidor.
- **FastAPI**: Framework web asíncrono y ultra rápido para APIs.
- **Uvicorn**: Servidor ASGI para ejecutar la aplicación web.
- **Motor**: Driver de MongoDB asíncrono para interactuar con la base de datos de forma no bloqueante.
- **Pydantic**: Validación de datos y gestión de configuración mediante anotaciones de tipos de Python.

### Base de Datos
- **MongoDB**: Base de datos NoSQL, flexible y orientada a documentos (utilizada localmente o a través de Atlas).

---

## 📂 Estructura del Proyecto

El proyecto está dividido en dos partes principales, el Cliente (Frontend) y el Servidor (Backend), que se ejecutan de manera independiente.

```text
hotelchamba/
├── backend/                  # Servidor API (FastAPI)
│   ├── auth.py               # Lógica de autenticación y roles de usuario.
│   ├── database.py           # Conexión asíncrona a MongoDB (Motor).
│   ├── models.py             # Definición de modelos de datos (Pydantic).
│   ├── seed.py               # Script para poblar la DB con datos iniciales.
│   ├── server.py             # Archivo principal que arranca FastAPI y registra las rutas.
│   └── routes/               # Endpoints organizados por módulos.
│       ├── _auth.py          # Autenticación.
│       ├── audit_routes.py   # Registro de auditorías.
│       ├── consumptions.py   # Gestión de consumos de habitaciones.
│       ├── housekeeping.py   # Estados de limpieza.
│       ├── invoices.py       # Facturación y creación de PDFs.
│       ├── products.py       # Catálogo de productos.
│       ├── report_routes.py  # Reportes financieros.
│       └── ...
│
└── frontend/                 # Aplicación Web (React)
    ├── package.json          # Dependencias del frontend.
    ├── public/               # Archivos estáticos.
    └── src/
        ├── App.js            # Punto de entrada y configuración de rutas.
        ├── index.css         # Estilos globales y variables de tema.
        ├── components/       # Componentes reutilizables.
        │   ├── AdminLayout.js# Estructura del panel de administración (Sidebar).
        │   ├── RoomModal.js  # Modal principal para interactuar con una habitación (Check-in, Consumos, Pagos, Checkout).
        │   └── ui/           # Colección de componentes de Shadcn (Botones, Inputs, etc).
        ├── contexts/         # Contextos globales (AuthContext).
        ├── lib/              # Utilidades compartidas (Cliente API Axios).
        └── pages/            # Vistas principales de la aplicación.
            ├── Dashboard.js  # Vista general de ocupación.
            ├── Habitaciones.js# Tablero de control de habitaciones.
            ├── Facturacion.js# Vista de checkout y registro de pagos.
            ├── Reportes.js   # Dashboard de análisis financiero.
            └── ...
```

---

## 🛠️ Requisitos Previos (Pre-requisitos)

Para ejecutar este proyecto en tu entorno local, asegúrate de tener instalado:

1. **Node.js** (v16 o superior) y **npm** o **yarn**.
2. **Python** (v3.10 o superior).
3. **MongoDB** en ejecución localmente (por ejemplo, MongoDB Compass ligado a `mongodb://localhost:27017`) o la URL de tu clúster en MongoDB Atlas.
4. **Git** (opcional, para gestionar ramas y repositorios).

---

## 🏃 Instrucciones para Correr el Proyecto

### 1. Iniciar el Backend (API FastAPI)

Abre una terminal, sitúate en la raíz del proyecto y navega hacia la carpeta `backend/`:

```bash
cd backend
```

Si no tienes un entorno virtual para Python, es altamente recomendable crear uno:

```bash
# Crear entorno
python -m venv venv

# Activar en Windows
venv\Scripts\activate
# (En Mac/Linux usa: source venv/bin/activate)
```

Instala las dependencias necesarias:

```bash
pip install -r requirements.txt
```

Si necesitas inicializar la base de datos con información por defecto (Cuentas admins, habitaciones base), ejecuta el script sembrador:

```bash
python seed.py
```

Finalmente, levanta el servidor usando Uvicorn:

```bash
python -m uvicorn server:app --reload --port 8000
```
*El servidor estará disponible en `http://localhost:8000`. Puedes ver la documentación interactiva de la API en `http://localhost:8000/docs`.*

### 2. Iniciar el Frontend (React)

Abre otra ventana/pestaña en tu terminal y dirígete a la carpeta `frontend/`:

```bash
cd frontend
```

Instala todas las dependencias del proyecto:

```bash
npm install
# O si usas yarn: yarn install
```

Inicia el servidor de desarrollo local:

```bash
npm start
# O si usas yarn: yarn start
```
*La aplicación se abrirá automáticamente en tu navegador en `http://localhost:3000`.*

### Credenciales de Acceso

Si corriste el comando `python seed.py`, podrás acceder con las siguientes cuentas:

- **Recepcionista**: 
  - Correo: `recepcion@casaalma.com` 
  - Contraseña: `recepcion123`
- **Administrador**: 
  - Correo: `admin@casaalma.com` 
  - Contraseña: `admin123`
