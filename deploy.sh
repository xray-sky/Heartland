#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND="$ROOT/backend"
DEPLOY="$ROOT/heartland-deploy"
OUTPUT="$ROOT/heartland-deploy.zip"

VERSION="$(awk -F'[<>]' '/<version>/ { print $3; exit }' "${BACKEND}/pom.xml")"
JAR_NAME="Heartland-${VERSION}.jar"

echo "=== Building Heartland ==="

cd "$BACKEND"
mvn clean package

echo "=== Preparing deployment directory ==="

mkdir -p "$DEPLOY/photos"
mkdir -p "$DEPLOY/.platform/nginx/conf.d"

cp "$BACKEND/target/$JAR_NAME" "$DEPLOY/$JAR_NAME"

printf 'web: java -jar %s\n' "$JAR_NAME" > "$DEPLOY/Procfile"

printf 'client_max_body_size 18M;\n' \
    > "$DEPLOY/.platform/nginx/conf.d/uploads.conf"

echo "=== Creating deployment ZIP ==="

rm -f "$OUTPUT"

cd "$DEPLOY"

zip -r "$OUTPUT" \
    "$JAR_NAME" \
    Procfile \
    photos/ \
    .platform/

echo "=== Verifying deployment ZIP ==="

unzip -t "$OUTPUT"

for file in \
    "$JAR_NAME" \
    Procfile \
    .platform/nginx/conf.d/uploads.conf
do
    if ! unzip -Z1 "$OUTPUT" | grep -Fxq "$file"; then
        echo "ERROR: Missing $file from deployment ZIP"
        exit 1
    fi
done

echo ""
echo "Deployment package created successfully:"
echo "$OUTPUT"1
