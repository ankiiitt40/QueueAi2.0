#!/usr/bin/env bash
# --- QUEUEAI CLOUD BUILD SCRIPT ---

# 1. Install dependencies
npm install

# 2. Install Playwright Browsers & OS Dependencies
# This is critical for Render/Railway non-docker deployments
npx playwright install --with-deps chromium

# 3. Create necessary persistent directories
mkdir -p sessions logs temp_images

echo "🚀 Build Complete. Ready for deployment."
