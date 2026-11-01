# Administración y Authenticator

La administración requiere una cuenta con correo confirmado, una promoción explícita del operador, un inicio de sesión normal reciente y Authenticator. La primera cuenta registrada no recibe permisos especiales. Solo puede existir una cuenta administradora; el índice de PostgreSQL aplica también a promociones simultáneas.

## Clave privada del entorno

Configure `MFA_ENCRYPTION_KEY` con 32 bytes aleatorios codificados en Base64, diferentes para cada entorno. Es independiente de `SECRET_KEY_BASE`. Para desarrollo local puede crear un archivo ignorado por Git sin mostrar la clave:

```sh
umask 077
printf 'export MFA_ENCRYPTION_KEY=' > .env.mfa
openssl rand -base64 32 >> .env.mfa
source .env.mfa
```

Conserve esa clave en el almacenamiento privado de secretos del entorno. Cambiarla sin conservar la anterior impide descifrar los autenticadores existentes. No la incluya en imágenes, repositorios, capturas o registros. En un release, la aplicación rechaza una clave ausente, inválida o de longitud diferente; desarrollo y pruebas pueden arrancar sin ella, pero la configuración de MFA falla de forma cerrada.

El texto cifrado utiliza AES-256-GCM con un nonce aleatorio de 12 bytes, etiqueta de 16 bytes y asociación al entorno y a la cuenta. El entorno se identifica mediante `config :juegamuchachon, :environment`; el despliegue lo establece separadamente para staging y producción.

## Habilitación explícita del propietario

Después de que la cuenta del propietario confirme su correo, el operador ejecuta localmente o en el entorno autorizado:

```sh
bin/mix-local admin.promote correo-del-propietario@example.com
```

La operación es idempotente para la misma cuenta y rechaza cuentas sin confirmar y la creación de un segundo administrador. No genera contraseñas, autenticadores o cuentas. La función `Juegamuchachon.Admin.promote_owner/1` permite la misma acción desde una consola de operador de un release; no existe un endpoint web para promover cuentas.

## Configuración y acceso

El propietario inicia sesión normalmente y abre `/admin`. La configuración inicial necesita autenticación normal de los últimos 20 minutos. `Preparar Authenticator` entrega una clave manual y un enlace `otpauth:` compatibles con aplicaciones Authenticator; la preparación caduca en cinco minutos y pertenece a ese inicio de sesión.

La confirmación correcta habilita el autenticador y muestra ocho códigos de recuperación una sola vez, en una respuesta privada sin almacenamiento en caché. Cada código contiene 128 bits aleatorios; solo se conservan sus hashes. Guárdelos antes de salir. T04 prepara este material; su consumo y la recuperación/reconfiguración pertenecen a T05 y todavía no están habilitados.

Cada inicio de sesión nuevo debe superar el desafío de Authenticator. Se acepta el período actual de 30 segundos o el inmediatamente anterior, y un período consumido no puede reutilizarse, tampoco el empleado al configurar el autenticador. Los intentos se limitan por cuenta e IP; estos contadores corresponden a una instancia y se reinician si su proceso se reinicia.

La aprobación de MFA vive en la sesión de base de datos, vinculada a la versión del autenticador, y caduca a los 20 minutos. Los accesos HTTP y los eventos/navegaciones LiveView vuelven a comprobar sesión, rol y versión. Recuperar el acceso por correo o cambiar la contraseña no elimina MFA ni autoriza reemplazar un autenticador ya activo.

No se mantiene un historial administrativo de actor/cambio/motivo. Estas tablas contienen únicamente el estado necesario para autenticar y autorizar.
