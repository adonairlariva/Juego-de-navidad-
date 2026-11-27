# Juego de Navidad · Prototipo 0.2 (Vercel)

Esta versión adapta el prototipo 0.1 para que el cliente use el endpoint WebSocket del mismo dominio:
- Local: `ws://localhost:8080/api/ws`
- Vercel: `wss://tu-proyecto.vercel.app/api/ws`

## Despliegue en Vercel

1. Descomprime este ZIP.
2. Sube el proyecto a un repositorio GitHub (crear repo nuevo y subir todos estos archivos).
3. En Vercel, `Add New → Project` y conecta el repositorio.
4. Deja el framework como `Other` si Vercel pregunta. No necesita build command; el proyecto es estático más una Function en `api/ws.js`.
5. Deploy.
6. Abre la URL de Vercel desde dos dispositivos/navegadores y prueba Crear sala en uno y Unirse con el código en el otro.

**No subas este cliente a itch.io para esta prueba de WebSocket.** Prueba primero desde la URL de Vercel, ya que el cliente se conecta al mismo dominio donde está el backend. Cuando esté funcionando, podemos separar el frontend para itch.io y cambiar la URL del WebSocket a Vercel.

## Prueba local

Necesitas Node.js instalado:

```bash
npm install
npm start
```

Luego abre `http://localhost:8080` en dos pestañas o dispositivos en la misma red (para otro dispositivo, usa la IP local del PC y asegúrate de que el firewall permita el puerto 8080).

## Qué incluye

- Crear sala con código aleatorio
- Unirse a sala por código
- Hasta 2 jugadores
- Movimiento sincronizado
- Catálogo y colocación/rotación/eliminación de muebles
- Controles táctiles básicos

## Limitación importante de esta versión

Las salas y sus datos se guardan **en la memoria de la instancia**. Vercel puede conectar cada WebSocket a una instancia distinta, y no garantiza que ambos jugadores lleguen a la misma. Por eso, esta versión sirve como prueba de despliegue/endpoint, pero el multijugador puede no sincronizar en todos los intentos. Para hacerlo fiable, la siguiente etapa es añadir un almacén y pub/sub compartido (por ejemplo Redis) para estado y mensajes entre instancias, además de reconexión automática.

En Vercel, una conexión WebSocket puede cerrarse al alcanzar la duración máxima de la Function; el cliente de este prototipo aún no implementa reconexión automática.

## Controles

- WASD o flechas: mover
- Construir: abrir catálogo
- Elegir mueble y tocar/clicar el suelo: colocar
- ↻ Rotar: rota antes de colocar
- Eliminar: activa modo eliminar o elimina selección
- Móvil: cruceta táctil

Este es un prototipo, no una versión final ni un servicio público listo para producción.
