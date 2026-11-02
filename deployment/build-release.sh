#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ -z $(git status --porcelain) ]] || { echo "Commit the reviewed source and remove untracked build inputs first." >&2; exit 1; }
revision=$(git rev-parse HEAD)
destination=${1:-/tmp/juegamuchachon-release-$revision}
mkdir -p "$destination"
destination=$(realpath "$destination")
[[ $destination != "$PWD"/* ]] || { echo "Keep exported artifacts outside the build context." >&2; exit 1; }
image="juegamuchachon/staging:$revision"
builder=juegamuchachon-staging
if ! docker buildx inspect "$builder" >/dev/null 2>&1; then
  docker buildx create --name "$builder" --driver docker-container \
    --driver-opt image=moby/buildkit:buildx-stable-1@sha256:cec9f139f45e93c5c69c60f8b07cfad9f43f4ef6b6a6cd917527fea5ff2e3dea \
    --driver-opt memory=2g --driver-opt cpu-quota=200000 \
    --buildkitd-config deployment/buildkitd.toml >/dev/null
fi
trap 'docker buildx stop "$builder" >/dev/null 2>&1 || true' EXIT

docker buildx build --builder "$builder" --platform linux/amd64 --provenance=false --load \
  --build-arg "SOURCE_REVISION=$revision" --tag "$image" \
  --metadata-file "$destination/buildkit.json" .
docker image save "$image" | gzip -1 > "$destination/image.tar.gz.candidate"
mv "$destination/image.tar.gz.candidate" "$destination/image.tar.gz"
docker image inspect --format '{{json .}}' "$image" > "$destination/image-inspect.json"
python3 - "$destination" "$revision" "$image" <<'PY'
import hashlib,json,sys,tarfile
from pathlib import Path
sys.dont_write_bytecode=True
from deployment.staging.compatibility import migration_schema
directory=Path(sys.argv[1])
metadata=json.loads((directory/'buildkit.json').read_text())
image=json.loads((directory/'image-inspect.json').read_text())
archive_hash=hashlib.sha256()
with (directory/'image.tar.gz').open('rb') as archive:
 for block in iter(lambda:archive.read(1024*1024),b''): archive_hash.update(block)
sha=archive_hash.hexdigest()
migrations=migration_schema(Path.cwd(),sys.argv[2])
schema_sha=hashlib.sha256(json.dumps(migrations,sort_keys=True,separators=(',',':')).encode()).hexdigest()
with tarfile.open(directory/'image.tar.gz') as archive:
 entries=json.load(archive.extractfile('manifest.json'))
 config_bytes=archive.extractfile(entries[0]['Config']).read()
 config_digest='sha256:'+hashlib.sha256(config_bytes).hexdigest()
 descriptor=metadata.get('containerimage.descriptor',{})
 image_manifest=json.load(archive.extractfile('blobs/sha256/'+descriptor['digest'].split(':',1)[1]))
 if image_manifest['config']['digest']!=config_digest:
  raise SystemExit('Exported image configuration digest mismatch.')
manifest={
 'artifact_format':1, 'release_scope':'staging',
 'source_revision':sys.argv[2], 'image_reference':sys.argv[3],
 'docker_image_id':image['Id'],
 'docker_descriptor':image.get('Descriptor'),
 'buildkit_export_digest':metadata.get('containerimage.digest'),
 'buildkit_export_descriptor':metadata.get('containerimage.descriptor'),
 'image_config_digest':config_digest,
 'image_config_media_type':image_manifest['config']['mediaType'],
 'docker_reported_repo_digests':image.get('RepoDigests',[]),
 'archive_sha256':sha,
 'archive_bytes':(directory/'image.tar.gz').stat().st_size,
 'schema_migrations':migrations, 'schema_sha256':schema_sha,
}
(directory/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
(directory/'image-inspect.json').unlink()
print(json.dumps(manifest,indent=2))
PY
