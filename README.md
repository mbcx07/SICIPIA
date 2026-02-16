# SICIP (MVP)

Sistema Integral de Captura de Información de Personal.

## Estado actual

- ✅ Base React + TypeScript + Vite
- ✅ Login inicial por matrícula + correo + rol (sin backend)
- ✅ Panel dinámico por perfil
- ✅ Módulo MVP: **Solicitudes de Pases** para trabajador
- ✅ Persistencia local en navegador (localStorage)
- 🔄 Siguiente fase: Firebase Auth + Firestore

## Correr en local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Próximo paso (Firebase)

Cuando quieras, conectamos Firebase con este orden:

1. Instalar SDK
   ```bash
   npm install firebase
   ```
2. Crear `.env` con:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Migrar servicio `src/services/pases.service.ts` a Firestore.
4. Reemplazar login provisional por Firebase Auth.
