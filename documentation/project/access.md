# Acceso a los paquetes

Lo que hace falta para instalar la biblioteca mientras sea privada. Es para quien trabaja en ella; la guía de instalación no lo cuenta.

## Los paquetes

Están en GitHub Packages. La primera vez hace falta un token de GitHub con el permiso `read:packages`. Va en el archivo `~/.npmrc` de su usuario:

```text
@peipers:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=SU_TOKEN
```

> El token es una contraseña. No lo ponga en el `.npmrc` del proyecto: acabaría en el repositorio.

## La biblioteca entera

Su repositorio también es privado: hace falta una clave SSH registrada en GitHub.

## Si falla

| Si pasa esto | Mire |
| --- | --- |
| Al instalar, error 401 o 403 | El token: que no haya caducado y que tenga `read:packages` |
| Al instalar, error 404 | La primera línea del `.npmrc`: sin ella npm busca en el registro público |
