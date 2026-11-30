# Agenda Quest

Agenda y calendario para Windows con alma de RPG pixel: completá tareas, subí de nivel, conseguí oro, equipá a tu héroe y derrotá jefes.

## Cómo se actualiza

1. Se hace un cambio en el código y se sube a la rama `main`.
2. Si en `package.json` subió el número de `version` (por ejemplo `1.0.1` → `1.0.2`), GitHub Actions compila el instalador de Windows solo y lo publica en **Releases**.
3. La app instalada busca versiones nuevas al abrirse y cada 4 horas, la descarga sola y avisa con un botón “Reiniciar”.

Tus datos (misiones, nivel, oro) se guardan aparte en `%APPDATA%\Agenda Quest\save.json` y no se pierden al actualizar.

## Probar cambios sin compilar (opcional)

Con [Node.js](https://nodejs.org) instalado:

```
npm install
npm start
```

Se abre la app directamente desde el código. Después de editar un archivo de `src/`, apretá **Ctrl+R** en la ventana para recargar.

## Estructura

- `src/data.js`: jefes, objetos del mercado, recompensas y regiones (el lugar más fácil para balancear el juego)
- `src/sprites.js`: el pixel art (héroe, armas, monstruos) dibujado con mapas de caracteres
- `src/game.js`: el motor del juego (fondos, combate, efectos)
- `src/app.js`: calendario, agenda, recordatorios, alarmas, mercado y jefes
- `src/style.css`: el estilo de la interfaz
- `assets/`: el ícono en texto ( `npm install` lo reconstruye en `build/`)
- `main.js`: ventana, bandeja del sistema, notificaciones y actualizaciones
