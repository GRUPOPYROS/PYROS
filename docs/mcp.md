# Investigación del catálogo con MCP

Un docente quiere comprobar qué significan los 6,34 segundos de FLEX-005. El cliente de demostración arranca un servidor hijo por `stdio`, negocia la sesión con el SDK, descubre sus herramientas y llama a ambas. La respuesta contiene la lectura junto con el localizador para volver a la tabla. El mismo proceso comprueba la respuesta de error para un ID ausente.

```sh
npm run mcp:demo
```

| Operación | Entrada | Resultado |
|---|---|---|
| `listar_experimentos` | Objeto vacío | Identificadores, títulos y programas del catálogo |
| `consultar_experimento` | Por ejemplo `{"id":"FLEX-005"}` | Corrida del catálogo v2: mediciones con unidad original y normalizada, investigación, fuentes con localizador y límites |

El experimento FLEX-005 registra metanol, 760 mmHg, 21 % molar de oxígeno y 6,34 s de combustión en la tabla IX del apéndice A. La traza local completa está en [consulta-mcp.json](../evidencias/consulta-mcp.json). Las pruebas abren una sesión nueva por el protocolo.

**Conectar otro cliente MCP.** En su configuración de servidor stdio, usar el ejecutable `node` y un único argumento con la ruta absoluta a `src/mcp-server/server.mjs`. Instalar las dependencias previamente con `npm ci`. El cliente arranca el proceso y reserva stdout para los mensajes MCP. El servidor lee un fichero fijo relativo a su módulo y busca exclusivamente por ID. El transporte local funciona sin claves y sin exponer un puerto.

Implementación basada en el [SDK oficial de MCP para TypeScript, API v1](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.x). La versión exacta se conserva en el lockfile.
