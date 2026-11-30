#!/bin/sh
# Crea TU clave de subida a Google Play. Ejecútalo tú, una sola vez, y guarda copia del archivo y las contraseñas.
set -eu
cd "$(dirname "$0")"
[ -e upload.jks ] && { echo "upload.jks ya existe: no se sobrescribe."; exit 1; }
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
echo "Hecho. Copia keystore.properties.example a keystore.properties y pon las contraseñas."
