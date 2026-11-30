#!/usr/bin/env bash
# Genera el bundle firmado para Google Play con un solo comando (Linux o GitHub Codespaces):
#   bash android/sacar-bundle.sh
# Instala lo que falte, crea tu clave la primera vez (nunca sobrescribe una) y compila.
set -euo pipefail
cd "$(dirname "$0")"

[ "$(uname -s)" = Linux ] || { echo "Este script es para Linux o GitHub Codespaces."; exit 1; }

# 1. Java 17 o 21
major() { "$1/bin/javac" -version 2>&1 | sed -n 's/^javac \([0-9]*\).*/\1/p'; }
find_jdk() {
  for d in "${JAVA_HOME:-}" /usr/lib/jvm/*17* /usr/lib/jvm/*21* /usr/local/sdkman/candidates/java/17* /usr/local/sdkman/candidates/java/21*; do
    [ -n "$d" ] && [ -x "$d/bin/javac" ] || continue
    case "$(major "$d")" in 17|21) echo "$d"; return 0;; esac
  done
  return 1
}
if ! JDK="$(find_jdk)"; then
  echo "==> Instalando Java 17"
  sudo apt-get update -qq && sudo apt-get install -y -qq openjdk-17-jdk-headless
  JDK="$(find_jdk)"
fi
export JAVA_HOME="$JDK" PATH="$JDK/bin:$PATH"

# 2. Herramientas de Android (descarga oficial de Google, con comprobación de integridad)
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
SDKM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
if [ ! -x "$SDKM" ]; then
  echo "==> Descargando las herramientas de Android"
  tmp="$(mktemp -d)"
  curl -fSL -o "$tmp/tools.zip" https://dl.google.com/android/repository/commandlinetools-linux-15859902_latest.zip
  echo "4e4c464f145a7512b57d088ac6c278c03c9eea610886b35a5e0804e74eedf583  $tmp/tools.zip" | sha256sum -c -
  unzip -q "$tmp/tools.zip" -d "$tmp"
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  mv "$tmp/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
  rm -rf -- "$tmp"
fi
echo "==> Licencias de Google: léelas y responde «y» si las aceptas"
"$SDKM" --licenses
"$SDKM" "platform-tools" "platforms;android-36" "build-tools;35.0.0"

# 3. Clave de firma
KS="$PWD/upload.jks"
export ANDROID_KEY_ALIAS="${ANDROID_KEY_ALIAS:-upload}"
if [ -f keystore.properties ]; then
  echo "==> Se usa keystore.properties"
else
  if [ ! -f "$KS" ]; then
    echo
    echo "No hay clave en android/upload.jks."
    echo "Si tienes la clave antigua de Google Play, pulsa Ctrl+C y cópiala aquí con ese nombre."
    echo "Si la has perdido, sigue: al final tendrás certificado.pem para pedir el cambio en Play Console."
    read -r -s -p "Contraseña para la clave NUEVA (mínimo 6 caracteres): " P1; echo
    read -r -s -p "Repítela: " P2; echo
    [ "$P1" = "$P2" ] && [ "${#P1}" -ge 6 ] || { echo "No coinciden o es demasiado corta."; exit 1; }
    export ANDROID_KEYSTORE_PASSWORD="$P1"
    keytool -genkeypair -keystore "$KS" -alias "$ANDROID_KEY_ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
      -dname "CN=Banco La Placeta" -storepass:env ANDROID_KEYSTORE_PASSWORD -keypass:env ANDROID_KEYSTORE_PASSWORD
    keytool -exportcert -rfc -keystore "$KS" -alias "$ANDROID_KEY_ALIAS" -storepass:env ANDROID_KEYSTORE_PASSWORD -file ../certificado.pem
  else
    read -r -s -p "Contraseña de la clave: " ANDROID_KEYSTORE_PASSWORD; echo
    export ANDROID_KEYSTORE_PASSWORD
  fi
  export ANDROID_KEYSTORE_FILE="$KS" ANDROID_KEY_PASSWORD="${ANDROID_KEY_PASSWORD:-$ANDROID_KEYSTORE_PASSWORD}"
fi

# 4. Compilar
echo "==> Compilando (la primera vez tarda varios minutos)"
./gradlew bundleRelease --no-daemon
cp app/build/outputs/bundle/release/app-release.aab ../BancoLaPlaceta.aab
echo
echo "LISTO: BancoLaPlaceta.aab (en la carpeta principal del proyecto)"
[ -f ../certificado.pem ] && echo "Clave nueva: sube certificado.pem a Play Console para pedir el cambio de clave de subida."
echo "Descarga también android/upload.jks, guárdalo junto a su contraseña y no lo subas al repositorio."
