/**
 * Start the C# BrisPacketEngine for packet generation.
 * Usage: node scripts/startPacketEngine.js
 *
 * The engine can also be auto-started during export via packetEngineClient.startEngine().
 * Use this script to start it separately (e.g., for long-running sessions).
 */

import axios from 'axios';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const engineDir = path.join(__dirname, '..', 'BrisPacketEngine');
const exePath = path.join(engineDir, 'bin', 'Debug', 'net8.0', 'BrisPacketEngine.exe');
const baseUrl = process.env.DOTNET_ENGINE_URL || 'http://localhost:5155';

async function checkHealth() {
  try {
    const res = await axios.get(`${baseUrl}/api/packet/health`, { timeout: 3000 });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function main() {
  console.log('Checking if C# BrisPacketEngine is already running...');
  if (await checkHealth()) {
    console.log('✅ Engine already running at', baseUrl);
    return;
  }

  console.log('Engine not running. Starting via dotnet run...');
  try {
    spawn('dotnet', ['run', '--no-build'], {
      cwd: engineDir, stdio: 'inherit',
    });
  } catch {
    // Fallback to compiled exe
    if (fs.existsSync(exePath)) {
      console.log('dotnet run failed, trying compiled exe:', exePath);
      spawn(exePath, [], { stdio: 'inherit' });
    } else {
      console.error('❌ Neither dotnet CLI nor compiled exe found.');
      console.log('To build: cd BrisPacketEngine && dotnet build -c Debug');
      process.exit(1);
    }
  }

  // Wait for engine to be ready
  console.log('Waiting for engine to start...');
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (await checkHealth()) {
      console.log('✅ BrisPacketEngine started successfully!');
      console.log('Health endpoint:', `${baseUrl}/api/packet/health`);
      return;
    }
    await new Promise(r => setTimeout(r, 1000));
    process.stdout.write('.');
  }

  console.log('\n⚠️ Engine did not respond within 30s. Check for errors above.');
  process.exit(1);
}

main().catch(err => {
  console.error('Failed to start engine:', err);
  process.exit(1);
});