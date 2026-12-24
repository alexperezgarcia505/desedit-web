# Integración del chatbot de Desedit

Se ha añadido un botón flotante de chat a las 21 páginas HTML. El widget está en `js/chatbot.js`.

## API configurada
`https://hpmini.tail50bf45.ts.net/chat`

El navegador realiza:
- Método: `POST`
- Content-Type: `application/json`
- Body:
```json
{
  "message": "Texto del usuario",
  "session_id": "identificador-de-sesion",
  "history": [
    {"role": "user", "content": "Hola"},
    {"role": "assistant", "content": "¡Hola!"}
  ]
}
```

La respuesta debe ser JSON con uno de estos campos de texto:
`answer`, `response`, `reply`, `message`, `output` o `content`.
También acepta formato OpenAI `choices[0].message.content`.

## Importante: configuración del backend
El navegador solo podrá llamar a la API si FastAPI permite CORS para el dominio real de tu web.
Ejemplo (ajusta el origen al dominio publicado de GitHub Pages o a tu dominio propio):

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://TU-USUARIO.github.io",
        "https://TU-DOMINIO-PROPIO"
    ],
    allow_credentials=False,
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"]
)
```

Asegúrate también de que `POST /chat` acepta `message` y devuelve un JSON con `answer` (o uno de los campos compatibles).
No expongas Ollama directamente. Funnel debe apuntar al backend FastAPI, no al puerto 11434.

## Prueba rápida
Desde un equipo externo, abre la web, pulsa «Habla con la IA» y envía un mensaje.
Si aparece un error CORS, corrige `allow_origins` en FastAPI. Si aparece HTTP 422, el esquema del endpoint no coincide con el JSON enviado y habrá que adaptar `js/chatbot.js` al modelo Pydantic real.


## Mejoras de interfaz y móvil
La versión revisada de `js/chatbot.js` mantiene el mismo contrato de API y añade:
- Tema claro/oscuro automático según `data-theme` del documento o, si no existe, la preferencia del sistema. Reacciona también a cambios de tema mientras la página está abierta.
- Colores independientes para fondo, mensajes, texto, bordes y controles para mantener contraste en ambos temas.
- Panel a pantalla completa en móvil, con áreas seguras (notch), altura dinámica mediante `visualViewport` y adaptación cuando aparece el teclado.
- Botones táctiles más grandes, entrada a 16 px para evitar zoom automático en iOS, mensajes con mejor lectura y sugerencias más claras.
- Mejoras de accesibilidad: diálogo etiquetado, estado de carga anunciado y foco visible.

La API, el identificador de sesión y el formato de historial se conservan. La interfaz se ha validado sintácticamente con Node.js; la conexión real requiere probar el endpoint desde el dominio publicado y verificar CORS.
