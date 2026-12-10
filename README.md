# Pensar con IA sin renunciar a pensar

**Ética y práctica pedagógica en la producción académica del estudiante universitario**

Conferencia web de Liz Karen Herrera Quintero, PhD., Profesora Titular de la Facultad de Ingeniería de la Universidad Nacional de Colombia, para la Cátedra Nacional de Ética en Investigación (Dirección Nacional de Investigación y Laboratorios, Vicerrectoría de Investigación). Fecha: 10 de diciembre de 2026.

Publicada en: `https://lkherreraq.github.io/etica-produccion-academica-2026/`

## Contenido

| Archivo | Descripción |
|---|---|
| `index.html` | Presentación: 40 diapositivas principales (5 perspectivas, apertura y cierre) y 5 anexos |
| `references.html` | Bibliografía interactiva con estado de verificación, buscador y filtros |
| `guion.md` | Guion oral completo, generado a partir de las notas de cada diapositiva |
| `recursos-visuales.md` | Inventario de imágenes, origen, licencia y autorizaciones pendientes |
| `assets/` | CSS, JavaScript, tipografías, imágenes y los videos locales de Nacho y de NEXO-IA |

## Uso

Abre `index.html` en un navegador moderno. El núcleo funciona sin conexión; solo los videos y enlaces externos la necesitan.

| Acción | Teclas o control |
|---|---|
| Avanzar o retroceder | ← →, Re Pág / Av Pág, barra espaciadora o deslizar en pantallas táctiles |
| Primera o última | Inicio / Fin |
| Pantalla completa | F |
| Notas de la conferencista | N |
| Índice de perspectivas | I |
| Modo presentadora (ventana con notas, reloj y siguiente diapositiva, sincronizada) | P, o añadir `?presentadora` a la URL |
| Ir a una diapositiva | `index.html#12` o `index.html#matriz` |
| Imprimir o guardar como PDF | botón **Imprimir** (una diapositiva por página, 16:9) |

En teléfonos en posición vertical la presentación cambia a un **modo de lectura** con desplazamiento continuo.

### Actividades

Las seis actividades, la guía de observación de Nacho en el aula (diapositiva 33) y la bitácora funcionan localmente:

1. ¿Para qué utilizaste IA?
2. Dos estudiantes
3. Matriz de agencia y responsabilidad
4. Sustituta frente a tutora
5. Laboratorio de futuros 2030
6. Autoevaluación

Las respuestas se guardan solo en el `localStorage` del navegador (prefijo `epa26:`) y pueden descargarse como `.txt`.

**No se envía ni se recopila ningún dato.** Los conteos y las respuestas que se ven en pantalla son los del equipo que proyecta, no resultados colectivos de la audiencia.

## Publicación en GitHub Pages

El repositorio **no se ha creado ni publicado**. Para hacerlo:

```bash
cd etica-produccion-academica-2026
git init && git add . && git commit -m "Conferencia Cátedra Nacional de Ética en Investigación 2026"
gh repo create lkherreraq/etica-produccion-academica-2026 --public --source=. --push
```

Luego, en GitHub: *Settings → Pages → Deploy from a branch → main / (root)*.

Antes de publicar:

- Confirma las **autorizaciones de imagen** de las personas identificables. Consulta `recursos-visuales.md`.
- La carpeta `fuentes/` (PowerPoint de octubre, plantilla, web anterior e imágenes no usadas) está excluida en `.gitignore` y **no debe publicarse**.
- Cuando la URL esté activa, añade el QR de la conferencia en la diapositiva de contacto.

## Tecnología

- HTML5 semántico, CSS y JavaScript sin dependencias ni compilación.
- Sin claves API, sin servicios privados, sin analítica ni cookies.
- Tipografías Source Serif 4 e Inter (SIL OFL 1.1), alojadas localmente. Ancízar no pudo usarse: la plantilla solo la incluye incrustada en formato EOT comprimido.
- Rutas relativas.

## Autoría y licencia

El contenido, el guion y los desarrollos conceptuales son de la autora. Los desarrollos del colectivo viejIAs son de autoría colectiva. Las fotografías son de Unimedios (Sede Bogotá), del Aula STEAM y de los equipos de la autora; sus créditos están en `recursos-visuales.md` y no deben reutilizarse sin autorización.
