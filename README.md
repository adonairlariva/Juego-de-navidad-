# Juego de Navidad · Prototipo 0.3 (Vercel + móvil)

**Corrección principal:** el cliente se conecta a `wss://TU-DOMINIO/api/ws` en HTTPS y a `ws://localhost:8080/api/ws` en local. La versión 0.1.1 usaba el puerto 8080 fijo y no podía conectar al endpoint WebSocket de Vercel, por eso Crear sala dejó de funcionar si se estaba probando en la URL de Vercel.

## Desplegar actualización
1. Reemplaza los archivos del repositorio GitHub por los de este ZIP (o crea un repo nuevo).
2. Vercel: redeploy del proyecto. Si el deployment está conectado a GitHub, el commit nuevo lo dispara automáticamente.
3. Abre el enlace de Vercel. Actualiza la página / limpia caché si el navegador conserva JS anterior.
4. Pulsa **Crear sala**. Debe entrar al juego y mostrar un código.
5. En un segundo dispositivo, abre la misma URL y elige **Unirse a sala**, ingresa el código.

## Local
`npm install` y luego `npm start`; abre `http://localhost:8080`. Para testear local usa dos pestañas.

## Cambios 0.3
- Conexión WebSocket por protocolo y dominio de la página (WSS en HTTPS) a `/api/ws`.
- Mensaje de error/timeout si el endpoint no responde.
- Colisiones validadas también en el servidor; límites de habitación.
- Colocación, mover y eliminar muebles sincronizado en el servidor.
- Mantiene controles touch, arrastrar muebles, y oculta el D-pad cuando el catálogo está abierto (también landscape).

## Limitaciones de prueba
- Estado de salas y objetos está en memoria de cada instancia; no es persistente ni garantizado entre instancias de Vercel.
- Las conexiones WebSocket pueden terminar por duración máxima de la Function; reconexión aún no está implementada.
- En despliegue, revisa que Fluid Compute esté habilitado. El WebSocket endpoint de Vercel es `/api/ws`.
- El juego es un prototipo; no usar como servicio público sin controles adicionales.
