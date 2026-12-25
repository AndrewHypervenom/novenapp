# Novena de Aguinaldos App 🎄
Una aplicación web moderna para seguir la tradicional Novena de Aguinaldos. Esta aplicación está desarrollada con React y ofrece una experiencia interactiva y accesible para rezar la novena desde cualquier dispositivo.

------------


### 🌐 Demo en Vivo
Prueba la aplicación aquí: [Novena de Aguinaldos App](https://novenapp-andrewhypervenom.vercel.app/ "Novena de Aguinaldos App")

![Novena de Aguinaldos con pandereta](public/og.jpg)


------------


### ✨ Características

- 🪘 Pandereta para los gozos: suena al agitar el celular, al tocarla con el dedo o con la barra espaciadora
- 🕯️ Una vela por cada día: se enciende al terminar de rezar
- 📖 Contenido completo de la novena, en el orden en que se reza
- 🔄 Progreso guardado automáticamente
- 📶 Se puede instalar en el celular y funciona sin conexión
- 🌓 Dos temas: Noche y Alba
- 📏 Control de tamaño de texto para mejor accesibilidad
- 📱 Diseño adaptable a celular, tableta, computador y televisor

------------


### 🪘 La pandereta

Toca **Tocar la pandereta** una vez para darle permiso de sonar y de sentir el movimiento. Desde ahí:

- **Agitar el celular** hace sonar las sonajas, más fuerte entre más fuerte se agite.
- **Tocar el parche o el aro** con el dedo da dos sonidos distintos.
- **La barra espaciadora** la toca en un computador.

El sensor de movimiento solo funciona en páginas seguras (`https`). Para probar el agite hay que abrir la versión publicada; en `localhost` se prueba con el mouse o el teclado.

------------



### 🛠️ Tecnologías Utilizadas

- React
- Vite
- Tailwind CSS
- Three.js (pandereta 3D)
- Web Audio API (simula las sonajas en el momento, sin grabaciones)
- Framer Motion
- React Router DOM
- Radix UI
- Lucide React
- Vite PWA (instalación y uso sin conexión)

------------


### 📦 Instalación

1. Clona el repositorio:

```bash
git clone https://github.com/AndrewHypervenom/novenapp.git
```

2. Navega al directorio del proyecto:

```bash
cd novenapp
```

3. Instala las dependencias:

```bash
npm install
```

4. Inicia el servidor de desarrollo:

```bash
npm run dev
```

`Abre tu navegador en http://localhost:5173`

------------




### 📝 Scripts Disponibles

- `npm run dev` - Inicia el servidor de desarrollo
- `npm run build` - Construye la aplicación para producción
- `npm run preview` - Previsualiza la construcción de producción

------------




### 🎨 Personalización
#### Textos
Todos los textos están en `src/content/novena.js`: oraciones, días, gozos y estribillo. El orden en que se reza se cambia ahí mismo, en `novenaOrder`.

#### Pandereta
- `src/pandereta/jingles.js` para el sonido: las notas del metal (`METAL`), el parche (`THUMP`) y qué tan fuerte hay que agitar (`QUIET`)
- `src/pandereta/shakeDetector.js` para el movimiento de la imagen en cada sacudida
- `src/pandereta/paint.js` para la pintura del parche

Las notas del metal se midieron en las [panderetas grabadas por la Universidad de Iowa](https://theremin.music.uiowa.edu/MIStambourines.html).

#### Temas
El tema se puede personalizar modificando:

- `globals.css` para los colores de Noche y Alba y los estilos globales
- `tailwind.config.js` para las tipografías
- `ThemeContext.jsx` para la lógica del cambio de tema

#### Accesibilidad
El tamaño de fuente se puede ajustar usando:

- El botón Aa, arriba a la derecha en todas las pantallas
- `FontSizeContext.jsx` para la lógica de tamaño de texto

------------




Desarrollado con ❤️ por Andrés Felipe Fajardo Pachón

### 📞 Contacto 

GitHub: @AndrewHypervenom

Email: andrew.fajardo@hotmail.com
