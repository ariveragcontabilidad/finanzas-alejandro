# Finanzas de Alejandro

App web instalable (PWA) para registrar ingresos y gastos, controlar tarjetas y préstamos, pagos fijos y cobros a clientes. Etapas 1, 2 y 3 del [diseño](https://claude.ai/artifact/2YpFnsgiDDis9p1vEpcpeX).

- Datos guardados en el celular (IndexedDB, con Dexie). La sincronización con Supabase llega en una etapa siguiente.
- Arranca con las tarjetas, préstamos, pagos fijos y clientes del esquema de octubre 2026 (`src/seed.js`).
- El corte de cada tarjeta se toma 7 días antes de su fecha de pago.

## Comandos

```
npm install
npm run dev      # desarrollo
npm test         # pruebas de los cálculos (src/calc.js)
npm run build    # genera dist/ para publicar
```

`dist/` funciona en cualquier hosting estático (GitHub Pages, Vercel). Para instalarla en Android: abrir el enlace en Chrome → menú → "Agregar a pantalla principal".
