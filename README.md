# pkt1-tech-interview-frontend

Frontend desarrollado en React 19, Vite, TypeScript y Tailwind CSS para gestionar visualmente los envíos de ShipmentTracker. La aplicación consume una API REST local y permite consultar, filtrar, crear y actualizar el estado de los envíos desde una interfaz simple y enfocada en operación.

## Características

- Listado de envíos en tabla.
- Filtro por estado.
- Creación de nuevos envíos.
- Actualización del estado de un envío existente.
- Manejo básico de errores de API.
- Interfaz construida con componentes reutilizables.
- Arquitectura sencilla basada en rutas, layout, servicios y componentes.

--

## Tecnologías utilizadas

- **React 19**
- **Vite**
- **TypeScript**
- **Tailwind CSS**
- **React Router**
- **Fetch nativo para consumo de la API**

--

## Requisitos previos

Asegúrate de tener instalado:

- **Node.js**
- **npm**

También necesitas que el backend de ShipmentTracker esté ejecutándose localmente, ya que este frontend consume la API en:
`https://localhost:7156/api/shipment`

--

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone <repositorio-url>
cd pkt1-tech-interview-frontend
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Ejecutar el proyecto en modo desarrollo

```bash
npm run dev
```

## Flujo funcional

La aplicación muestra una lista de envíos con información como guía, destinatario, estado y fecha de creación. Desde esa misma pantalla se puede:

Filtrar los registros por estado.
Abrir un modal para crear un nuevo envío.
Abrir un modal para editar el estado de un envío existente.
La lógica principal se concentra en el servicio de API y en el componente de listado, mientras que los modales están separados para mantener el código más limpio y fácil de mantener.

## Decisiones de diseño

El frontend se construyó con una estructura sencilla para priorizar claridad y mantenibilidad. Se separó la responsabilidad entre presentación, navegación y consumo de API para evitar mezclar lógica de negocio con el renderizado de la interfaz.

La app apuesta por una experiencia directa: una sola pantalla principal, filtros básicos y acciones rápidas sobre cada envío. Esto hace que el flujo sea fácil de entender y rápido de usar, especialmente para escenarios operativos.

## Carencias y oportunidades de mejora

Aunque la base del proyecto es funcional, todavía tiene varias áreas que pueden fortalecerse:

- La URL de la API está hardcodeada en el código fuente.
- No tengo paginación en el listado de envíos.
- No tengo búsqueda textual por guía o destinatario.
- No tengo un manejo avanzado de estados globales o caché.
- La aplicación depende de que el backend esté disponible localmente.
- La experiencia del usuario puede mejorar aún más con un mejor feedback visual.

Este frontend funciona más que nada como una interfaz operativa para el backend de ShipmentTracker, pero todavía puede evolucionar a una solución aún más completa con mejores patrones de estado, validación, paginación y configuración por entorno.

A este proyecto le dediqué 4 horas para tenerlo lo más apegado a los requerimientos de la prueba técnica.
