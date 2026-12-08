# Despliegue de PYROS v2

Esta guía es para el equipo. El agente **no** crea cuentas, no contrata servidores y no despliega. Los costes y el servidor recomendado están en [costes](costes.md). Para la operación diaria, ver [operación](operacion.md).

> **Estado:**
> - `docker compose config` valida el archivo de servicios.
> - El servidor arrancó con el entorno de producción fuera de Docker.
> - `docker build` y `docker compose up` siguen **PENDIENTES de verificar**: el demonio de Docker no estaba en marcha, y bajar imágenes requiere autorización ([evidencia](../evidencias/docker-v2-comprobacion.txt)).

## Requisitos externos (los hace el equipo)

1. **Cliente OAuth web de Google.** Sigue los pasos de [cuentas con Google](#cuentas-con-google-en-local) y registra también el origen HTTPS de producción cuando lo tengas. Sin un ID, PYROS funciona sin cuentas ([ADR 0010](adr/0010-cuentas-google-roles.md)).
2. **Servidor virtual** de 4 vCPU y 8 GB con Docker y el plugin Compose. Recomendado: Hetzner CX33 o, si no está disponible, CAX21.
3. **Dominio** con un registro A, y AAAA si hay IPv6, que apunte al servidor.

## Cuentas con Google en local

1. Selecciona el proyecto del equipo en [Google Cloud Console](https://console.cloud.google.com/) y abre **Google Auth Platform**. Completa **Marca/Audiencia** si el proyecto todavía no tiene pantalla de consentimiento. Si está en modo de prueba, agrega la cuenta de prueba en **Audiencia**.
2. En **Clientes**, pulsa **Crear cliente** y elige **Aplicación web**. En **Orígenes autorizados de JavaScript**, añade `http://localhost` y `http://localhost:8787`, sin barra final ni ruta. Este flujo abre una ventana de Google y recibe la credencial en JavaScript. Deja vacíos los URI de redirección.
3. Copia `.env.example` a `.env` y rellena `GOOGLE_CLIENT_ID` con el **ID de cliente** que termina en `.apps.googleusercontent.com`. Configura `PUBLIC_ORIGIN=http://localhost:8787` y conserva `STATIC_DIR=dist`. Mantén el archivo local. PYROS solo necesita el ID público del cliente.
4. Ejecuta `npm run build` y `npm run server`. Abre `http://localhost:8787/#cuenta` tal como está escrito. El host debe coincidir con el autorizado en Google y con `PUBLIC_ORIGIN`.
5. Con una cuenta de prueba, inicia sesión y confirma que tu nombre aparece en la cabecera. Acepta el aviso, guarda primero una comparación en el navegador y después usa **Cuaderno → Guardar en mi cuenta**. En Cuenta recupera el par, expórtalo en JSON, comprueba sus registros A/B y borra la cuenta de prueba. La comparación local sigue disponible. Si el almacén está en memoria, su contenido remoto dura hasta reiniciar el proceso.

Consulta la [guía oficial de Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) para configurar el cliente.

## Demo estática en GitHub Pages

En el repositorio del equipo, abre **Settings → Pages** y selecciona **GitHub Actions** como origen de publicación. El [workflow de la demo](../.github/workflows/pages.yml) compila y publica `dist/` cuando se integra código a `main`. También se puede ejecutar desde **Actions → Demo pública** en esa rama. La URL esperada es [grupopyros.github.io/PYROS](https://grupopyros.github.io/PYROS/). La primera ejecución indica la URL confirmada.

La demo incluye el recorrido `#pitch`, los datos del comparador y Análisis SI, Pyro con citas locales, las dos cámaras, el laboratorio 3D y el cuaderno del navegador. Cuenta y las consultas de AI Scientist con memoria remota requieren el servicio HTTP y muestran el aviso de modo estático. El build usa la ruta base de Pages para los recursos y las fuentes locales. Vite ignora el archivo de entorno y las variables de aplicación al compilar el navegador. El workflow publica solo `dist/`.

Para reproducir el prefijo localmente, ejecuta `npm run build -- --base=/PYROS/` y `npm run preview -- --base=/PYROS/`, y abre [la vista previa](http://127.0.0.1:4173/PYROS/#pitch). Para volver a probar el servidor HTTP local, recompila con `npm run build`.

Consulta la [guía de despliegue estático de Vite](https://vite.dev/guide/static-deploy.html#github-pages).

## Pasos

1. **Preparar el servidor.**
   - Usuario sin privilegios con acceso por clave SSH.
   - Cortafuegos que solo abra 22, 80 y 443.
   - Actualizaciones automáticas de seguridad.
2. **Clonar** el repositorio en la rama o etiqueta que se vaya a publicar.
3. **Configurar el entorno.** Copia el archivo de ejemplo de variables (`.env.example`) a uno propio junto a `docker-compose.yml` y rellena:
   - `PUBLIC_ORIGIN`: el origen público exacto, por ejemplo `https://pyros.example.org`. Se usa para CSRF y `Origin`.
   - `POSTGRES_PASSWORD` y `QUOTA_SALT`: valores largos y aleatorios en hexadecimal, por ejemplo `openssl rand -hex 32`. La contraseña va dentro de `DATABASE_URL`, así que no debe llevar caracteres reservados de URL (`/`, `+`, `=`, `@`, `:`), que sí produce Base64.
   - `GOOGLE_CLIENT_ID` y `ADMIN_EMAILS`, si se activan las cuentas.

   Nunca lo subas al repositorio ni lo pegues en un chat o un PR.
4. **Fijar las imágenes.** `docker pull` de las tres imágenes y sustituye cada etiqueta por `etiqueta@sha256:…` en `Dockerfile` y `docker-compose.yml`. Las etiquetas se verificaron en Docker Hub el 2026-12-03.
5. **Arrancar:** `docker compose up -d --build`. Compose se detiene con un mensaje claro si falta `PUBLIC_ORIGIN`, `QUOTA_SALT` o `POSTGRES_PASSWORD`.
6. **Descargar el modelo** una vez: `docker compose exec ollama ollama pull llama3.2:3b`.
   - Sin modelo, la IA responde en modo evidencia.
   - Para dejarla así a propósito: `LLM_PROVIDER=none`.
7. **Proxy inverso con TLS** delante de `127.0.0.1:8787`. Puede ser Caddy o nginx con Let's Encrypt.
   - Debe reenviar `Host` y `Origin` sin cambios.
   - Debe añadir la IP del visitante al final de `X-Forwarded-For`: Caddy lo hace por defecto; en nginx, `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. Compose fija `TRUST_PROXY=true`, así que la cuota anónima y el límite de tasa se cuentan por visitante y no por la IP del proxy.
   - Debe servir solo HTTPS. Las cookies de sesión son `HttpOnly` y `SameSite=Strict`.
8. **Comprobar:**
   - `curl -s https://<dominio>/api/health` muestra el almacén PostgreSQL y el estado de la IA.
   - En el navegador, abre la app, cambia de tema, abre el laboratorio 3D y pregunta «¿Cuánto duró FLEX-005?».
   - Si hay cuentas, inicia sesión, acepta el consentimiento, guarda un elemento, exporta y borra la cuenta.

## Seguridad del despliegue

- **Solo la API publica puerto**, y en loopback (`127.0.0.1:8787`). PostgreSQL y Ollama solo están en la red interna `interna`.
- **La API corre endurecida:**
  - con `read_only`;
  - sin capacidades (`cap_drop: ALL`);
  - con `no-new-privileges`;
  - como usuario `node`.
- **Producción exige `QUOTA_SALT`**, y el servicio no arranca sin ella. La IP solo se guarda como hash diario con sal.
- **CSP:** se aplica la de `src/server/app.ts`, que solo permite scripts propios y Google Identity Services.

## Actualizar o volver atrás

1. Haz un `pg_dump` antes de actualizar ([operación](operacion.md#copias-de-seguridad)).
2. `git pull` de la nueva versión y luego `docker compose up -d --build api`.
3. Para volver atrás, haz checkout de la versión anterior y repite el `up`. El esquema se crea con `CREATE TABLE IF NOT EXISTS`. Si una versión futura cambia tablas, deberá traer su migración.
