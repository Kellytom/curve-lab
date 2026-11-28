# The build image, not a server. Nothing here is deployed: it exists so the pipeline
# runs identically on this Mac, a Linux box and CI. See state/TOOLING-int.md.
FROM node:24-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 python3-venv python3-pip \
      imagemagick pngquant ffmpeg libheif-examples \
      sqlite3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /work
COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY . .

# sharp brings its own libvips, so the image does not depend on ImageMagick for resizing;
# ImageMagick stays for the odd conversion and for parity checks against the Mac.
# oxipng is not packaged on bookworm: pip has no wheel with a binary, so it is optional.

CMD ["node", "--test", "tests/js/"]
